import { describe, expect, it } from 'vitest'
import { countAuditsInLastWeek, formatRelativeTime } from './history'
import type { AuditResult } from './types'

const NOW = Date.parse('2026-05-21T12:00:00Z')

const audit = (capturedAt: number): AuditResult => ({
  stage: 'complete',
  composite: 50,
  subscores: [],
  fixes: [],
  meta: {
    url: 'example.com',
    language: 'en',
    wordCount: 0,
    schemasFound: 0,
    durationMs: 0,
    engine: 'gemini-nano',
    capturedAt,
  },
})

describe('formatRelativeTime', () => {
  it('renders seconds for very recent timestamps', () => {
    expect(formatRelativeTime(NOW - 12_000, NOW)).toBe('12s ago')
  })
  it('renders minutes', () => {
    expect(formatRelativeTime(NOW - 5 * 60_000, NOW)).toBe('5m ago')
  })
  it('renders hours', () => {
    expect(formatRelativeTime(NOW - 3 * 60 * 60_000, NOW)).toBe('3h ago')
  })
  it('renders "Yesterday" for a single-day gap', () => {
    expect(formatRelativeTime(NOW - 24 * 60 * 60_000, NOW)).toBe('Yesterday')
  })
  it('renders days for under a week', () => {
    expect(formatRelativeTime(NOW - 3 * 24 * 60 * 60_000, NOW)).toBe('3d ago')
  })
  it('falls back to a calendar date past one week', () => {
    const value = formatRelativeTime(NOW - 21 * 24 * 60 * 60_000, NOW)
    expect(value).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/)
  })
})

describe('countAuditsInLastWeek', () => {
  it('counts only audits inside the trailing 7 days', () => {
    const list = [
      audit(NOW - 1_000), // today
      audit(NOW - 6 * 24 * 60 * 60_000), // 6 days ago
      audit(NOW - 7 * 24 * 60 * 60_000 - 1), // just over a week
      audit(NOW - 30 * 24 * 60 * 60_000), // a month ago
    ]
    expect(countAuditsInLastWeek(list, NOW)).toBe(2)
  })

  it('returns 0 on an empty history', () => {
    expect(countAuditsInLastWeek([], NOW)).toBe(0)
  })
})
