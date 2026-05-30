import type { AuditResult, FixItem, SubScore, SubScoreDetail, UserSettings } from '../lib/types'
import { getAIClient, type AIClient } from './ai-providers'

export interface PageSnapshot {
  url: string
  title: string
  /** Plain text extracted from the server's raw HTML (no JS executed). */
  rawText: string
  /** Plain text from the live rendered DOM. */
  renderedText: string
  /** Raw HTML markup before JS executed — used for the SSR diff snippet. */
  rawHtmlSnippet: string
  /** Inner HTML snippet from the live page used in the SSR diff. */
  renderedHtmlSnippet: string
  schemas: { '@type'?: string | string[] }[]
  headings: { level: number; text: string; followingText: string }[]
  bodyText: string
  wordCount: number
  language: string
}

const RECOMMENDED_SCHEMAS: { name: string; note?: string }[] = [
  { name: 'Article', note: 'Recommended' },
  { name: 'FAQPage', note: 'High impact' },
  { name: 'BreadcrumbList' },
  { name: 'Organization' },
]

const FLUFF_REGEX =
  /\b(industry[- ]leading|innovative|best[- ]in[- ]class|cutting[- ]edge|seamless|world[- ]class|robust|powerful|next[- ]gen)\b/i

/**
 * Run a full audit against the active tab. The expensive AI sub-scores use
 * Chrome's Prompt API (`window.LanguageModel`) when available and gracefully
 * fall back to deterministic heuristics elsewhere.
 */
export async function runAudit(tabId: number, settings: UserSettings): Promise<AuditResult> {
  const start = performance.now()
  const snapshot = await capturePageSnapshot(tabId)
  const ai = await getAIClient(settings)

  const ssrValue = scoreSSR(snapshot)
  const schemaValue = scoreSchemas(snapshot)
  const answerEvaluation = await refineAnswerFirstWithAI(evaluateAnswerFirst(snapshot), snapshot, ai)
  const densityEvaluation = await refineDensityWithAI(evaluateDensity(snapshot), snapshot, ai)

  ai.destroy()

  const subscores: SubScore[] = [
    { id: 'ssr', value: ssrValue, weight: settings.weights.ssr, detail: buildSSRDetail(snapshot) },
    { id: 'schema', value: schemaValue, weight: settings.weights.schema, detail: buildSchemaDetail(snapshot) },
    { id: 'answer', value: answerEvaluation.score, weight: settings.weights.answer, detail: { kind: 'answer', headings: answerEvaluation.headings } },
    { id: 'density', value: densityEvaluation.score, weight: settings.weights.density, detail: { kind: 'density', ratio: densityEvaluation.ratio, flagged: densityEvaluation.flagged } },
    { id: 'citation', value: 0, weight: settings.weights.citation, locked: true, detail: { kind: 'citation', locked: true } },
  ]

  const visibleScores = subscores.filter((s) => !s.locked)
  const totalWeight = visibleScores.reduce((acc, s) => acc + s.weight, 0)
  const weightedSum = visibleScores.reduce((acc, s) => acc + s.weight * s.value, 0)
  const composite = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0

  const fixes = synthesizeFixes(subscores, snapshot)

  return {
    stage: 'complete',
    composite,
    subscores,
    fixes,
    meta: {
      url: cleanUrl(snapshot.url),
      title: snapshot.title,
      targetKeyword: detectTargetKeyword(snapshot),
      language: snapshot.language || 'en',
      wordCount: snapshot.wordCount,
      schemasFound: snapshot.schemas.length,
      durationMs: Math.round(performance.now() - start),
      engine: ai.available
        ? settings.engine === 'byok'
          ? 'byok'
          : 'gemini-nano'
        : 'partial',
      capturedAt: Date.now(),
    },
  }
}

/** Send the top heading excerpts through the AI and adjust per-heading verdicts. */
async function refineAnswerFirstWithAI(
  base: AnswerEvaluation,
  snapshot: PageSnapshot,
  ai: AIClient,
): Promise<AnswerEvaluation> {
  if (!ai.available || base.headings.length === 0) return base
  const payload = base.headings.slice(0, 6).map((h, i) => ({
    i,
    heading: h.h,
    first_120_words: snapshot.headings[i]?.followingText?.slice(0, 600) ?? '',
  }))
  const prompt =
    'For each item, classify the answer-first quality as "pass" (concise declarative answer in the first 30 words), ' +
    '"warn" (answer present but buried behind filler), or "fail" (no declarative answer in the first 30 words). ' +
    'Return JSON: {"verdicts":[{"i":0,"status":"pass|warn|fail","note":"one short sentence"}]} for: ' +
    JSON.stringify(payload)
  const result = await ai.promptForJson<{
    verdicts?: { i: number; status: 'pass' | 'warn' | 'fail'; note?: string }[]
  }>(prompt)
  if (!result?.verdicts?.length) return base
  const updated = base.headings.map((h, i) => {
    const v = result.verdicts!.find((x) => x.i === i)
    if (!v) return h
    return { ...h, status: v.status, note: v.note ?? h.note }
  })
  const passes = updated.filter((h) => h.status === 'pass').length
  const warns = updated.filter((h) => h.status === 'warn').length
  const score = Math.round(((passes + warns * 0.5) / updated.length) * 100)
  return { score, headings: updated }
}

/** Ask the AI to flag a couple more vague sentences the regex would have missed. */
async function refineDensityWithAI(
  base: DensityEvaluation,
  snapshot: PageSnapshot,
  ai: AIClient,
): Promise<DensityEvaluation> {
  if (!ai.available || snapshot.bodyText.length < 200) return base
  const sample = snapshot.bodyText.slice(0, 2_400)
  const prompt =
    'From the following page text, list up to 5 sentences that are promotional or vague (no numbers, no specifics, no definitions). ' +
    'Return JSON: {"vague":["sentence",…]}. Text: ' +
    JSON.stringify(sample)
  const result = await ai.promptForJson<{ vague?: string[] }>(prompt)
  if (!result?.vague?.length) return base
  const additional = result.vague.filter((s) => s && s.length > 12 && !base.flagged.includes(s)).slice(0, 5)
  if (additional.length === 0) return base
  return {
    ...base,
    flagged: [...base.flagged, ...additional].slice(0, 6),
  }
}

const RAW_HTML_FETCH_TIMEOUT_MS = 8_000
const RAW_HTML_MAX_BYTES = 2_000_000

async function capturePageSnapshot(tabId: number): Promise<PageSnapshot> {
  const [result] = await chrome.scripting.executeScript({
    target: { tabId },
    func: collectSnapshotInPage,
  })
  if (!result?.result) throw new Error('Failed to capture page snapshot')
  const captured = result.result as Omit<PageSnapshot, 'rawText' | 'rawHtmlSnippet'>

  let rawText = ''
  let rawHtmlSnippet = ''
  try {
    const raw = await fetchRawHtmlBounded(captured.url)
    if (raw) {
      rawText = extractTextFromHtml(raw)
      rawHtmlSnippet = sliceHtmlSnippet(raw)
    }
  } catch {
    rawText = ''
    rawHtmlSnippet = ''
  }

  return { ...captured, rawText, rawHtmlSnippet }
}

/**
 * Fetch the raw HTML for a URL with both a wall-clock timeout and a streamed
 * byte cap. Without these, a slow or huge page can hang the audit and pin SW
 * memory until Chrome terminates the worker.
 */
export async function fetchRawHtmlBounded(
  url: string,
  options: { timeoutMs?: number; maxBytes?: number; fetchImpl?: typeof fetch } = {},
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? RAW_HTML_FETCH_TIMEOUT_MS
  const maxBytes = options.maxBytes ?? RAW_HTML_MAX_BYTES
  const fetchImpl = options.fetchImpl ?? fetch

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, {
      credentials: 'omit',
      signal: controller.signal,
      redirect: 'follow',
    })
    if (!response.ok) return ''
    if (!response.body) return (await response.text()).slice(0, maxBytes)
    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8', { fatal: false })
    let text = ''
    let bytes = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      text += decoder.decode(value, { stream: true })
      if (bytes >= maxBytes) {
        await reader.cancel().catch(() => undefined)
        break
      }
    }
    text += decoder.decode()
    // Guarantee a hard upper bound on the returned string even if a server
    // delivers the body in a single oversized chunk that our loop can't slice.
    return text.length > maxBytes ? text.slice(0, maxBytes) : text
  } finally {
    clearTimeout(timer)
  }
}

function collectSnapshotInPage() {
  const url = window.location.href
  const title = document.title
  const renderedText = document.body?.innerText ?? ''
  const wordCount = renderedText.split(/\s+/).filter(Boolean).length
  const language = document.documentElement.lang || navigator.language || 'en'
  const renderedHtmlSnippet = (document.body?.innerHTML ?? '').slice(0, 4_000)

  const schemas: { '@type'?: string | string[] }[] = []
  document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => {
    try {
      const parsed = JSON.parse(node.textContent || 'null')
      if (parsed) schemas.push(parsed)
    } catch {
      /* ignore broken json */
    }
  })

  const headings = Array.from(document.querySelectorAll('h1, h2, h3')).map((h) => {
    const text = (h.textContent || '').trim()
    let following = ''
    let cursor: Element | null = h.nextElementSibling
    let collected = 0
    while (cursor && collected < 500) {
      if (/^(h1|h2|h3)$/i.test(cursor.tagName)) break
      const txt = (cursor.textContent || '').trim()
      if (txt) {
        following += (following ? ' ' : '') + txt
        collected += txt.length
      }
      cursor = cursor.nextElementSibling
    }
    return { level: Number(h.tagName.substring(1)), text, followingText: following.slice(0, 800) }
  })

  return {
    url,
    title,
    renderedText: renderedText.slice(0, 50_000),
    renderedHtmlSnippet,
    schemas,
    headings,
    bodyText: renderedText.slice(0, 20_000),
    wordCount,
    language,
  }
}

export function extractTextFromHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Pull a representative HTML snippet that focuses on the body content. */
export function sliceHtmlSnippet(html: string): string {
  const bodyMatch = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html)
  const body = bodyMatch ? bodyMatch[1]! : html
  return body.slice(0, 4_000)
}

export function scoreSSR(snapshot: PageSnapshot): number {
  if (!snapshot.rawText) return 50
  const rendered = snapshot.renderedText.replace(/\s+/g, ' ').trim()
  if (!rendered) return 100
  const renderedLen = rendered.length
  if (renderedLen === 0) return 100
  const ratio = Math.min(1, snapshot.rawText.length / renderedLen)
  return Math.round(ratio * 100)
}

export function buildSSRDetail(snapshot: PageSnapshot): SubScoreDetail {
  const rendered = snapshot.renderedText.replace(/\s+/g, ' ').trim()
  const rawCharCount = snapshot.rawText.length
  const renderedCharCount = rendered.length
  const missingBlocks =
    renderedCharCount > 0 ? Math.max(0, Math.round((renderedCharCount - rawCharCount) / 200)) : 0
  return {
    kind: 'ssr',
    rawHtmlSnippet: snapshot.rawHtmlSnippet.slice(0, 1_200),
    renderedSnippet: snapshot.renderedHtmlSnippet.slice(0, 1_200),
    missingBlocks,
    rawCharCount,
    renderedCharCount,
  }
}

export function scoreSchemas(snapshot: PageSnapshot): number {
  if (snapshot.schemas.length === 0) return 10
  let score = 30
  const types = collectSchemaTypes(snapshot.schemas)
  if (types.has('Article') || types.has('BlogPosting') || types.has('NewsArticle')) score += 25
  if (types.has('FAQPage')) score += 20
  if (types.has('HowTo')) score += 10
  if (types.has('BreadcrumbList')) score += 10
  if (types.has('Organization')) score += 5
  return Math.min(100, score)
}

export function collectSchemaTypes(schemas: PageSnapshot['schemas']): Set<string> {
  const out = new Set<string>()
  for (const s of schemas) {
    const t = s['@type']
    if (Array.isArray(t)) t.forEach((x) => out.add(String(x)))
    else if (t) out.add(String(t))
  }
  return out
}

export function buildSchemaDetail(snapshot: PageSnapshot): SubScoreDetail {
  const present = collectSchemaTypes(snapshot.schemas)
  const detected = [
    ...Array.from(present).map((name) => ({ name, status: 'valid' as const })),
    ...RECOMMENDED_SCHEMAS.filter((r) => !present.has(r.name)).map((r) => ({
      name: r.name,
      status: 'missing' as const,
      note: r.note,
    })),
  ]
  return { kind: 'schema', detected }
}

interface AnswerEvaluation {
  score: number
  headings: { h: string; status: 'pass' | 'warn' | 'fail'; words: number; excerpt: string; note: string }[]
}

export function evaluateAnswerFirst(snapshot: PageSnapshot): AnswerEvaluation {
  if (snapshot.headings.length === 0) {
    return { score: 40, headings: [] }
  }
  const evaluated = snapshot.headings.slice(0, 12).map((h) => evaluateHeading(h.text, h.followingText))
  const passes = evaluated.filter((h) => h.status === 'pass').length
  const warns = evaluated.filter((h) => h.status === 'warn').length
  const score = Math.round(((passes + warns * 0.5) / evaluated.length) * 100)
  return { score, headings: evaluated }
}

export function evaluateHeading(
  text: string,
  following: string,
): { h: string; status: 'pass' | 'warn' | 'fail'; words: number; excerpt: string; note: string } {
  const trimmed = following.trim()
  if (!trimmed) {
    return { h: text, status: 'fail', words: 0, excerpt: '', note: 'No content under this heading.' }
  }
  const tokens = trimmed.split(/\s+/)
  const first30 = tokens.slice(0, 30).join(' ')
  const firstSentenceMatch = trimmed.match(/^[^.?!]{4,140}[.?!]/)
  const firstSentence = firstSentenceMatch?.[0] ?? first30
  // Words until the end of the first sentence — a proxy for "how long to answer".
  const wordsToAnswer = firstSentence.split(/\s+/).filter(Boolean).length
  const excerpt = `"${trimmed.slice(0, 220)}${trimmed.length > 220 ? '…' : ''}"`
  const filler =
    /^(so|well|basically|generally speaking|to be honest|honestly|in general|broadly|long story short)\b/i

  if (filler.test(trimmed)) {
    return {
      h: text,
      status: 'warn',
      words: wordsToAnswer,
      excerpt,
      note: `Answer present but buried behind "${trimmed.split(/\s+/).slice(0, 2).join(' ')}".`,
    }
  }
  if (firstSentenceMatch && wordsToAnswer <= 30) {
    return {
      h: text,
      status: 'pass',
      words: wordsToAnswer,
      excerpt,
      note: `Tight declarative answer in ${wordsToAnswer} words.`,
    }
  }
  return {
    h: text,
    status: 'fail',
    words: tokens.length,
    excerpt,
    note: 'No answer in first 30 words. Lead with the definition.',
  }
}

interface DensityEvaluation {
  score: number
  ratio: number
  flagged: string[]
}

export function evaluateDensity(snapshot: PageSnapshot): DensityEvaluation {
  const sentences = snapshot.bodyText.split(/[.!?]+/).filter((s) => s.trim().length > 12)
  if (sentences.length === 0) return { score: 50, ratio: 0, flagged: [] }
  const flagged: string[] = []
  let factual = 0
  for (const raw of sentences) {
    const s = raw.trim()
    if (FLUFF_REGEX.test(s)) {
      if (flagged.length < 6) flagged.push(s)
      continue
    }
    if (/\d/.test(s) || / is | are | means /.test(s)) factual += 1
  }
  const ratio = factual / sentences.length
  return { score: Math.min(100, Math.round(ratio * 110)), ratio, flagged }
}

/**
 * Backwards-compatible wrapper retained for older callers and tests. New code
 * should prefer `evaluateAnswerFirst` so it can read the per-heading detail.
 */
export async function scoreAnswerFirst(snapshot: PageSnapshot, _settings: UserSettings): Promise<number> {
  return evaluateAnswerFirst(snapshot).score
}

export function scoreDensity(snapshot: PageSnapshot): number {
  return evaluateDensity(snapshot).score
}

export function detectTargetKeyword(snapshot: PageSnapshot): string {
  const candidate = snapshot.title.split(/\s+[|—–-]\s+/)[0]?.trim() ?? ''
  return candidate.toLowerCase().slice(0, 80)
}

export function synthesizeFixes(subscores: SubScore[], snapshot: PageSnapshot): FixItem[] {
  const fixes: FixItem[] = []
  const map = Object.fromEntries(subscores.map((s) => [s.id, s.value]))

  if ((map['answer'] ?? 100) < 70 && snapshot.headings.length > 0) {
    const offender = snapshot.headings.find((h) => h.followingText.split(/\s+/).length < 15)
    fixes.push({
      areaId: 'answer',
      impact: 12,
      title: offender ? `Move your answer next to "${offender.text}"` : 'Lead each heading with a declarative answer',
      detail: 'LLMs prefer the answer in the first 30 words after a heading. Front-load the definition.',
    })
  }
  if ((map['schema'] ?? 100) < 70) {
    fixes.push({
      areaId: 'schema',
      impact: 18,
      title: 'Add an Article + FAQPage JSON-LD schema',
      detail:
        'No structured data detected. Adding Article (with headline, author, datePublished) is the single biggest lever here.',
    })
  }
  if ((map['ssr'] ?? 100) < 70) {
    fixes.push({
      areaId: 'ssr',
      impact: 9,
      title: 'Server-render your hidden content',
      detail: 'AI crawlers see an empty div where rich content lives. Pre-render or move to plain markup.',
    })
  }
  if ((map['density'] ?? 100) < 70) {
    fixes.push({
      areaId: 'density',
      impact: 6,
      title: 'Replace promotional sentences with specifics',
      detail: 'Promotional fluff dilutes citability. Swap for sentences containing numbers or definitions.',
    })
  }
  return fixes
}

export function cleanUrl(url: string): string {
  try {
    const parsed = new URL(url)
    return (parsed.hostname + parsed.pathname).replace(/\/$/, '')
  } catch {
    return url
  }
}
