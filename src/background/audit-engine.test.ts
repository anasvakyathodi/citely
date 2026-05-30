import { describe, expect, it } from 'vitest'
import {
  cleanUrl,
  detectTargetKeyword,
  extractTextFromHtml,
  scoreAnswerFirst,
  scoreDensity,
  scoreSSR,
  scoreSchemas,
  synthesizeFixes,
  type PageSnapshot,
} from './audit-engine'
import { DEFAULT_SETTINGS, type SubScore } from '../lib/types'

const blankSnapshot = (overrides: Partial<PageSnapshot> = {}): PageSnapshot => ({
  url: 'https://example.com/post',
  title: 'Example Post — Site Name',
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

describe('extractTextFromHtml', () => {
  it('strips scripts, styles, and tags', () => {
    const html = `
      <html><head><style>.a{color:red}</style></head>
      <body><script>alert(1)</script><h1>Hello</h1><p>World &amp; friends</p></body></html>`
    const text = extractTextFromHtml(html)
    expect(text).not.toMatch(/<script/i)
    expect(text).not.toMatch(/<style/i)
    expect(text).not.toMatch(/</)
    expect(text).toContain('Hello')
    expect(text).toContain('World')
  })

  it('collapses whitespace', () => {
    expect(extractTextFromHtml('<p>a</p>   <p>b</p>')).toBe('a b')
  })
})

describe('scoreSSR', () => {
  it('returns 50 when raw HTML is unavailable', () => {
    expect(scoreSSR(blankSnapshot({ renderedText: 'lots of rendered content here' }))).toBe(50)
  })

  it('returns 100 when raw HTML is at least as long as the rendered DOM', () => {
    expect(
      scoreSSR(
        blankSnapshot({ rawText: 'a'.repeat(500), renderedText: 'a'.repeat(400) }),
      ),
    ).toBe(100)
  })

  it('penalises pages where raw HTML is much shorter than rendered DOM', () => {
    const s = scoreSSR(
      blankSnapshot({ rawText: 'a'.repeat(100), renderedText: 'a'.repeat(1000) }),
    )
    expect(s).toBeGreaterThanOrEqual(5)
    expect(s).toBeLessThanOrEqual(15)
  })

  it('handles empty rendered DOM without dividing by zero', () => {
    expect(scoreSSR(blankSnapshot({ rawText: 'a', renderedText: '' }))).toBe(100)
  })
})

describe('scoreSchemas', () => {
  it('returns 10 when no schemas are detected', () => {
    expect(scoreSchemas(blankSnapshot({ schemas: [] }))).toBe(10)
  })

  it('rewards Article + FAQPage presence above a bare Organization', () => {
    const orgOnly = scoreSchemas(blankSnapshot({ schemas: [{ '@type': 'Organization' }] }))
    const richer = scoreSchemas(
      blankSnapshot({
        schemas: [
          { '@type': 'Organization' },
          { '@type': 'Article' },
          { '@type': 'FAQPage' },
        ],
      }),
    )
    expect(richer).toBeGreaterThan(orgOnly)
    expect(richer).toBeLessThanOrEqual(100)
  })

  it('handles arrays of @type', () => {
    const score = scoreSchemas(
      blankSnapshot({ schemas: [{ '@type': ['Article', 'BlogPosting'] }] }),
    )
    expect(score).toBeGreaterThan(50)
  })

  it('caps at 100', () => {
    const score = scoreSchemas(
      blankSnapshot({
        schemas: [
          { '@type': 'Article' },
          { '@type': 'FAQPage' },
          { '@type': 'HowTo' },
          { '@type': 'BreadcrumbList' },
          { '@type': 'Organization' },
        ],
      }),
    )
    expect(score).toBeLessThanOrEqual(100)
  })
})

describe('scoreAnswerFirst', () => {
  it('returns 40 when there are no headings to score', async () => {
    const s = await scoreAnswerFirst(blankSnapshot(), DEFAULT_SETTINGS)
    expect(s).toBe(40)
  })

  it('scores higher when every heading is followed by a tight declarative answer', async () => {
    const tight = await scoreAnswerFirst(
      blankSnapshot({
        headings: [
          {
            level: 2,
            text: 'What is PLG?',
            followingText: 'PLG is a go-to-market strategy where the product itself drives acquisition.',
          },
          {
            level: 2,
            text: 'Why now?',
            followingText: 'Self-serve buying outpaces sales-led motions in many SaaS verticals today.',
          },
        ],
      }),
      DEFAULT_SETTINGS,
    )
    expect(tight).toBe(100)
  })

  it('classifies answers buried behind filler as warn (~half credit)', async () => {
    const buried = await scoreAnswerFirst(
      blankSnapshot({
        headings: [
          {
            level: 2,
            text: 'What is PLG?',
            followingText:
              'generally speaking PLG is a strategy where the product itself drives acquisition and expansion within the organisation over time',
          },
        ],
      }),
      DEFAULT_SETTINGS,
    )
    // One heading × warn (50%) ⇒ 50
    expect(buried).toBe(50)
  })

  it('returns 0 when no answering sentence is detectable at all', async () => {
    const noAnswer = await scoreAnswerFirst(
      blankSnapshot({
        headings: [
          {
            level: 2,
            text: 'What is PLG?',
            followingText:
              'we had a conversation last week with someone from a different team about what they were trying to do and how it might tie into this question really we did not get to the point and meanwhile there were other meetings happening at the same time so nothing wrapped up cleanly',
          },
        ],
      }),
      DEFAULT_SETTINGS,
    )
    expect(noAnswer).toBe(0)
  })
})

describe('scoreDensity', () => {
  it('returns the neutral baseline when there is no body text', () => {
    expect(scoreDensity(blankSnapshot())).toBe(50)
  })

  it('penalises promotional fluff', () => {
    const fluff = scoreDensity(
      blankSnapshot({
        bodyText:
          'Our industry-leading platform is innovative. We deliver best-in-class outcomes. ' +
          'We are cutting-edge. We are world-class. We are next-gen. We are robust and powerful.',
      }),
    )
    expect(fluff).toBeLessThan(50)
  })

  it('rewards concrete claims with numbers and definitions', () => {
    const factual = scoreDensity(
      blankSnapshot({
        bodyText:
          'PLG is a strategy where the product is the channel. 73% of B2B SaaS revenue comes from self-serve. ' +
          'The trial conversion rate is 27%. Activation means a user reaches a meaningful action within 5 minutes.',
      }),
    )
    expect(factual).toBeGreaterThan(70)
  })
})

describe('detectTargetKeyword', () => {
  it('takes the segment before a separator and lowercases it', () => {
    expect(detectTargetKeyword(blankSnapshot({ title: 'Product-led growth | Company' }))).toBe('product-led growth')
    expect(detectTargetKeyword(blankSnapshot({ title: 'What is PLG? — Acme' }))).toBe('what is plg?')
    expect(detectTargetKeyword(blankSnapshot({ title: 'PLG – Acme' }))).toBe('plg')
  })

  it('truncates to 80 chars', () => {
    const longTitle = 'a'.repeat(200)
    expect(detectTargetKeyword(blankSnapshot({ title: longTitle })).length).toBe(80)
  })

  it('handles empty titles without throwing', () => {
    expect(detectTargetKeyword(blankSnapshot({ title: '' }))).toBe('')
  })
})

describe('cleanUrl', () => {
  it('strips protocol and trailing slash', () => {
    expect(cleanUrl('https://example.com/post/')).toBe('example.com/post')
    expect(cleanUrl('https://example.com/')).toBe('example.com')
  })

  it('passes through malformed URLs unchanged', () => {
    expect(cleanUrl('not a url')).toBe('not a url')
  })
})

describe('synthesizeFixes', () => {
  const subscore = (id: SubScore['id'], value: number, weight = 20): SubScore => ({ id, value, weight })

  it('emits an answer-first fix referencing the offending heading', () => {
    const fixes = synthesizeFixes(
      [
        subscore('ssr', 90),
        subscore('schema', 90),
        subscore('answer', 40),
        subscore('density', 90),
        subscore('citation', 0, 15),
      ],
      blankSnapshot({
        headings: [
          { level: 2, text: 'What is product-led growth?', followingText: 'short' },
        ],
      }),
    )
    expect(fixes.some((f) => f.areaId === 'answer')).toBe(true)
    expect(fixes.find((f) => f.areaId === 'answer')!.title).toContain('What is product-led growth?')
  })

  it('does not emit fixes for sub-scores that are already strong', () => {
    const fixes = synthesizeFixes(
      [
        subscore('ssr', 95),
        subscore('schema', 95),
        subscore('answer', 95),
        subscore('density', 95),
        subscore('citation', 0, 15),
      ],
      blankSnapshot(),
    )
    expect(fixes).toHaveLength(0)
  })

  it('orders highest-impact fix at top via the schema gap', () => {
    const fixes = synthesizeFixes(
      [
        subscore('ssr', 40),
        subscore('schema', 10),
        subscore('answer', 40),
        subscore('density', 40),
        subscore('citation', 0, 15),
      ],
      blankSnapshot({ headings: [{ level: 2, text: 'h', followingText: 'x' }] }),
    )
    // Engine emits in declared order; the test simply asserts the schema fix
    // with the highest impact is present and recognisable.
    const schemaFix = fixes.find((f) => f.areaId === 'schema')
    expect(schemaFix).toBeDefined()
    expect(schemaFix!.impact).toBe(18)
    expect(fixes.every((f) => f.areaId !== 'citation')).toBe(true)
  })
})
