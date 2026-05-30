import { describe, expect, it } from 'vitest'
import {
  buildSSRDetail,
  buildSchemaDetail,
  collectSchemaTypes,
  evaluateAnswerFirst,
  evaluateDensity,
  evaluateHeading,
  fetchRawHtmlBounded,
  sliceHtmlSnippet,
  type PageSnapshot,
} from './audit-engine'

const blank = (overrides: Partial<PageSnapshot> = {}): PageSnapshot => ({
  url: 'https://example.com/post',
  title: 'Post',
  rawText: '',
  renderedText: '',
  rawHtmlSnippet: '',
  renderedHtmlSnippet: '',
  schemas: [],
  headings: [],
  bodyText: '',
  wordCount: 0,
  language: 'en',
  ...overrides,
})

describe('sliceHtmlSnippet', () => {
  it('returns the body innerHTML when a body tag is present', () => {
    const html = '<html><head><title>x</title></head><body><h1>hi</h1></body></html>'
    expect(sliceHtmlSnippet(html)).toBe('<h1>hi</h1>')
  })
  it('falls back to the raw HTML when no body tag is present', () => {
    expect(sliceHtmlSnippet('<div>raw</div>')).toBe('<div>raw</div>')
  })
  it('caps the snippet at 4 KB', () => {
    const huge = '<body>' + 'a'.repeat(10_000) + '</body>'
    expect(sliceHtmlSnippet(huge).length).toBe(4_000)
  })
})

describe('collectSchemaTypes', () => {
  it('flattens single and array @type values', () => {
    const set = collectSchemaTypes([{ '@type': 'Article' }, { '@type': ['BlogPosting', 'NewsArticle'] }])
    expect(set.has('Article')).toBe(true)
    expect(set.has('BlogPosting')).toBe(true)
    expect(set.has('NewsArticle')).toBe(true)
  })
  it('ignores entries with no @type', () => {
    const set = collectSchemaTypes([{}, { '@type': undefined }])
    expect(set.size).toBe(0)
  })
})

describe('buildSchemaDetail', () => {
  it('lists detected schemas as valid and surfaces missing recommended ones', () => {
    const detail = buildSchemaDetail(blank({ schemas: [{ '@type': 'Article' }] }))
    if (detail.kind !== 'schema') throw new Error('expected schema detail')
    expect(detail.detected.find((d) => d.name === 'Article')?.status).toBe('valid')
    expect(detail.detected.find((d) => d.name === 'FAQPage')?.status).toBe('missing')
  })
})

describe('buildSSRDetail', () => {
  it('captures raw vs rendered char counts and a positive missing block count when content is hidden from crawlers', () => {
    const detail = buildSSRDetail(
      blank({
        rawText: 'short',
        renderedText: 'rendered content '.repeat(50),
        rawHtmlSnippet: '<p>short</p>',
        renderedHtmlSnippet: '<p>full rendered</p>',
      }),
    )
    if (detail.kind !== 'ssr') throw new Error('expected ssr detail')
    expect(detail.rawCharCount).toBe(5)
    expect(detail.renderedCharCount).toBeGreaterThan(detail.rawCharCount)
    expect(detail.missingBlocks).toBeGreaterThan(0)
  })

  it('emits zero missing blocks when raw and rendered match', () => {
    const detail = buildSSRDetail(
      blank({ rawText: 'a'.repeat(500), renderedText: 'a'.repeat(500), rawHtmlSnippet: '', renderedHtmlSnippet: '' }),
    )
    if (detail.kind !== 'ssr') throw new Error('expected ssr detail')
    expect(detail.missingBlocks).toBe(0)
  })
})

describe('evaluateHeading', () => {
  it('passes a tight declarative answer', () => {
    const v = evaluateHeading('What is PLG?', 'PLG is a go-to-market strategy where the product drives acquisition.')
    expect(v.status).toBe('pass')
    expect(v.words).toBeGreaterThan(0)
    expect(v.words).toBeLessThanOrEqual(30)
  })

  it('warns when the answer is buried behind filler', () => {
    const v = evaluateHeading('What is PLG?', 'Generally speaking, PLG is a model where users drive expansion.')
    expect(v.status).toBe('warn')
  })

  it('fails when there is no content under the heading', () => {
    const v = evaluateHeading('What is PLG?', '')
    expect(v.status).toBe('fail')
    expect(v.words).toBe(0)
  })

  it('fails on a run-on without an obvious sentence break', () => {
    const v = evaluateHeading(
      'What is PLG?',
      'we had a long conversation last quarter about a topic that loosely connects to this idea and what follows is a rambling explanation that never lands a clean answer in the first thirty words at all',
    )
    expect(v.status).toBe('fail')
  })
})

describe('evaluateAnswerFirst', () => {
  it('returns a 40 baseline when there are no headings', () => {
    expect(evaluateAnswerFirst(blank()).score).toBe(40)
  })

  it('combines pass/warn/fail per the documented half-weight rule', () => {
    const snap = blank({
      headings: [
        { level: 2, text: 'q1', followingText: 'PLG is a strategy where usage drives revenue.' }, // pass
        { level: 2, text: 'q2', followingText: 'Basically a model where users grow accounts over time.' }, // warn
        { level: 2, text: 'q3', followingText: 'we had a meandering chat that did not get to the point at all' }, // fail
      ],
    })
    const r = evaluateAnswerFirst(snap)
    // 1 pass + 1 warn (×0.5) + 1 fail = 1.5 / 3 = 50
    expect(r.score).toBe(50)
  })
})

describe('evaluateDensity', () => {
  it('captures flagged fluff sentences', () => {
    const r = evaluateDensity(
      blank({
        bodyText:
          'Our industry-leading platform is innovative. We deliver best-in-class outcomes. A user activates in 5 minutes.',
      }),
    )
    expect(r.flagged.length).toBeGreaterThanOrEqual(2)
    expect(r.score).toBeLessThan(100)
  })

  it('returns neutral baseline when there is no body text', () => {
    const r = evaluateDensity(blank())
    expect(r.score).toBe(50)
    expect(r.flagged).toEqual([])
  })
})

describe('fetchRawHtmlBounded', () => {
  function streamingResponse(chunks: string[]): Response {
    const encoder = new TextEncoder()
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const c of chunks) controller.enqueue(encoder.encode(c))
        controller.close()
      },
    })
    return new Response(stream, { status: 200 })
  }

  it('stops reading multi-chunk streams once the byte cap is hit', async () => {
    // 25 chunks × 100 KB. The cap should trip on chunk 11.
    const chunks = Array.from({ length: 25 }, () => 'a'.repeat(100_000))
    const fetchImpl = async () => streamingResponse(chunks)
    const text = await fetchRawHtmlBounded('https://example.com', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      maxBytes: 1_000_000,
    })
    expect(text.length).toBeGreaterThanOrEqual(1_000_000)
    expect(text.length).toBeLessThan(1_200_000)
  })

  it('hard-caps the returned string even when the body arrives in one oversized chunk', async () => {
    const fetchImpl = async () => streamingResponse(['a'.repeat(2_500_000)])
    const text = await fetchRawHtmlBounded('https://example.com', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      maxBytes: 1_000_000,
    })
    expect(text.length).toBe(1_000_000)
  })

  it('returns empty string on non-ok responses', async () => {
    const fetchImpl = async () => new Response('nope', { status: 500 })
    const text = await fetchRawHtmlBounded('https://example.com', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })
    expect(text).toBe('')
  })

  it('aborts when the timeout elapses', async () => {
    const slowFetch = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      })
    await expect(
      fetchRawHtmlBounded('https://example.com', {
        fetchImpl: slowFetch as unknown as typeof fetch,
        timeoutMs: 10,
      }),
    ).rejects.toThrow(/abort/i)
  })
})
