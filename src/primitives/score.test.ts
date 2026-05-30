import { describe, expect, it } from 'vitest'
import { scoreColor, scoreLabel, SUBSCORE_META } from './score'

describe('scoreLabel', () => {
  it('returns "Strong visibility" for 70 and above', () => {
    expect(scoreLabel(70)).toBe('Strong visibility')
    expect(scoreLabel(85)).toBe('Strong visibility')
    expect(scoreLabel(100)).toBe('Strong visibility')
  })

  it('returns "Needs work" for 40-69 inclusive', () => {
    expect(scoreLabel(40)).toBe('Needs work')
    expect(scoreLabel(55)).toBe('Needs work')
    expect(scoreLabel(69)).toBe('Needs work')
  })

  it('returns "Poor visibility" below 40', () => {
    expect(scoreLabel(0)).toBe('Poor visibility')
    expect(scoreLabel(25)).toBe('Poor visibility')
    expect(scoreLabel(39)).toBe('Poor visibility')
  })
})

describe('scoreColor', () => {
  it('uses green hue for strong scores', () => {
    expect(scoreColor(70)).toContain('155') // green hue
    expect(scoreColor(100)).toContain('155')
  })

  it('uses amber hue for middling scores', () => {
    expect(scoreColor(40)).toContain('75')
    expect(scoreColor(69)).toContain('75')
  })

  it('uses red hue for poor scores', () => {
    expect(scoreColor(0)).toContain('25')
    expect(scoreColor(39)).toContain('25')
  })

  it('uses the exact published threshold of 40 (not 39.x)', () => {
    expect(scoreColor(39)).not.toEqual(scoreColor(40))
    expect(scoreColor(69)).not.toEqual(scoreColor(70))
  })
})

describe('SUBSCORE_META', () => {
  it('defines all five sub-scores with required fields', () => {
    const ids = ['ssr', 'schema', 'answer', 'density', 'citation'] as const
    for (const id of ids) {
      const meta = SUBSCORE_META[id]
      expect(meta).toBeDefined()
      expect(meta.label.length).toBeGreaterThan(0)
      expect(meta.icon.length).toBeGreaterThan(0)
      expect(meta.color).toMatch(/^oklch/)
    }
  })

  it('assigns a distinct color per sub-score so fix tags can be traced visually', () => {
    const colors = Object.values(SUBSCORE_META).map((m) => m.color)
    expect(new Set(colors).size).toBe(colors.length)
  })
})
