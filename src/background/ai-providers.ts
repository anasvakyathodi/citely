import type { UserSettings } from '../lib/types'

/**
 * Adapters that wrap Chrome's built-in Prompt API and Bring-Your-Own-Key
 * providers behind a single `promptForJson` interface. Each call must return
 * a parsed JSON object matching the expected shape. Falls back to `null` on
 * any error so the engine can revert to its deterministic heuristics.
 */

export interface AIClient {
  /** True when the underlying API is reachable from this context. */
  available: boolean
  /** Prompt the model for a JSON object. Returns `null` on any error. */
  promptForJson<T = unknown>(prompt: string): Promise<T | null>
  /** Cleanup (e.g. close a Nano session). */
  destroy(): void
}

type LanguageOption = { type: 'text'; languages: string[] }

type LanguageModelGlobal = {
  availability?: (opts?: {
    expectedInputs?: LanguageOption[]
    expectedOutputs?: LanguageOption[]
  }) => Promise<unknown>
  create?: (opts?: {
    systemPrompt?: string
    temperature?: number
    topK?: number
    expectedInputs?: LanguageOption[]
    expectedOutputs?: LanguageOption[]
  }) => Promise<{
    prompt: (text: string) => Promise<string>
    destroy: () => void
  }>
}

const LANGUAGE_HINTS = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
}

function getLanguageModel(): LanguageModelGlobal | undefined {
  const g = globalThis as unknown as {
    LanguageModel?: LanguageModelGlobal
    ai?: { languageModel?: LanguageModelGlobal }
  }
  return g.LanguageModel ?? g.ai?.languageModel
}

/** Resolve the active client per the user's settings. */
export async function getAIClient(settings: UserSettings): Promise<AIClient> {
  if (settings.engine === 'byok' && settings.byok?.apiKey) {
    return makeBYOKClient(settings.byok.provider, settings.byok.apiKey)
  }
  const lm = getLanguageModel()
  if (!lm?.availability || !lm.create) return makeNullClient()
  try {
    const status = String(await lm.availability(LANGUAGE_HINTS))
    if (status !== 'available' && status !== 'readily') return makeNullClient()
    const session = await lm.create({
      ...LANGUAGE_HINTS,
      systemPrompt:
        'You are an SEO analyst. Reply with only minified JSON when asked for JSON, with no commentary or markdown fences.',
      temperature: 0.2,
    })
    return {
      available: true,
      async promptForJson<T = unknown>(prompt: string): Promise<T | null> {
        try {
          const raw = await session.prompt(prompt)
          return parseJsonSafe<T>(raw)
        } catch {
          return null
        }
      },
      destroy() {
        try {
          session.destroy()
        } catch {
          /* noop */
        }
      },
    }
  } catch {
    return makeNullClient()
  }
}

function makeNullClient(): AIClient {
  return {
    available: false,
    async promptForJson() {
      return null
    },
    destroy() {
      /* noop */
    },
  }
}

function makeBYOKClient(provider: 'openai' | 'anthropic' | 'google', apiKey: string): AIClient {
  return {
    available: true,
    async promptForJson<T = unknown>(prompt: string): Promise<T | null> {
      try {
        const text = await callProvider(provider, apiKey, prompt)
        return parseJsonSafe<T>(text)
      } catch {
        return null
      }
    },
    destroy() {
      /* stateless */
    },
  }
}

async function callProvider(provider: 'openai' | 'anthropic' | 'google', apiKey: string, prompt: string): Promise<string> {
  const system =
    'You are an SEO analyst. Reply with only minified JSON when asked for JSON, with no commentary or markdown fences.'
  if (provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
      }),
    })
    if (!response.ok) throw new Error(`OpenAI ${response.status}`)
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    return data.choices?.[0]?.message?.content ?? ''
  }
  if (provider === 'anthropic') {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        system,
        messages: [{ role: 'user', content: prompt }],
      }),
    })
    if (!response.ok) throw new Error(`Anthropic ${response.status}`)
    const data = (await response.json()) as { content?: { text?: string }[] }
    return data.content?.[0]?.text ?? ''
  }
  // Google Gemini Flash
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey,
    )}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2 },
      }),
    },
  )
  if (!response.ok) throw new Error(`Google ${response.status}`)
  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
}

/**
 * Pull a JSON object out of a model response. Tolerates ``` fences and
 * leading prose. Returns `null` if no parseable JSON object is found.
 */
export function parseJsonSafe<T = unknown>(raw: string): T | null {
  if (!raw) return null
  const cleaned = raw.replace(/```json|```/g, '').trim()
  const firstBrace = cleaned.indexOf('{')
  const firstBracket = cleaned.indexOf('[')
  let start = -1
  if (firstBrace === -1) start = firstBracket
  else if (firstBracket === -1) start = firstBrace
  else start = Math.min(firstBrace, firstBracket)
  if (start === -1) return null
  const lastBrace = cleaned.lastIndexOf('}')
  const lastBracket = cleaned.lastIndexOf(']')
  const end = Math.max(lastBrace, lastBracket)
  if (end < start) return null
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T
  } catch {
    return null
  }
}
