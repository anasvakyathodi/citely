import { describe, expect, it } from 'vitest'
import { formatChromeRow, normaliseAvailability, parseUserAgent } from './model-status'

const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36'
const EDGE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0'
const FIREFOX_UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0'

describe('parseUserAgent', () => {
  it('identifies vanilla Chrome on macOS', () => {
    const info = parseUserAgent(CHROME_UA)
    expect(info.vendor).toBe('chrome')
    expect(info.version).toBe(134)
    expect(info.platform).toBe('macOS')
  })

  it('distinguishes Edge from Chrome', () => {
    const info = parseUserAgent(EDGE_UA)
    expect(info.vendor).toBe('edge')
    expect(info.version).toBe(126)
    expect(info.platform).toBe('Windows')
  })

  it('marks unrelated browsers as other with no version', () => {
    const info = parseUserAgent(FIREFOX_UA)
    expect(info.vendor).toBe('other')
    expect(info.version).toBeNull()
    expect(info.platform).toBe('Linux')
  })
})

describe('formatChromeRow', () => {
  it('renders vendor + version + platform', () => {
    expect(formatChromeRow(parseUserAgent(CHROME_UA))).toBe('Chrome 134 · macOS')
  })

  it('falls back to platform-only when no version is present', () => {
    expect(formatChromeRow(parseUserAgent(FIREFOX_UA))).toBe('Linux')
  })
})

describe('normaliseAvailability', () => {
  it('maps the current Chrome enum values', () => {
    expect(normaliseAvailability('available')).toBe('available')
    expect(normaliseAvailability('downloadable')).toBe('downloadable')
    expect(normaliseAvailability('downloading')).toBe('downloading')
    expect(normaliseAvailability('unsupported')).toBe('unsupported')
  })

  it('preserves the legacy aliases', () => {
    expect(normaliseAvailability('readily')).toBe('available')
    expect(normaliseAvailability('after-download')).toBe('downloading')
    expect(normaliseAvailability('no')).toBe('unsupported')
  })

  it('treats anything else as unavailable', () => {
    expect(normaliseAvailability(undefined)).toBe('unavailable')
    expect(normaliseAvailability(null)).toBe('unavailable')
    expect(normaliseAvailability('mystery')).toBe('unavailable')
  })
})
