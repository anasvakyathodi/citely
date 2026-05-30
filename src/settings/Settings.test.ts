import { describe, expect, it } from 'vitest'
import { maskKey } from './Settings'

describe('maskKey', () => {
  it('returns empty when input is empty', () => {
    expect(maskKey('')).toBe('')
  })

  it('masks very short keys with bullets', () => {
    expect(maskKey('short')).toBe('••••••••')
  })

  it('shows the first 7 and last 4 characters with bullets between', () => {
    const result = maskKey('sk-proj-1234567890abcdef1234567890aF92')
    expect(result.startsWith('sk-proj')).toBe(true)
    expect(result.endsWith('aF92')).toBe(true)
    expect(result.includes('•')).toBe(true)
  })

  it('truncates the bullet run for very long keys', () => {
    const result = maskKey('sk-proj-' + 'a'.repeat(200) + 'aF92')
    const bulletCount = (result.match(/•/g) ?? []).length
    expect(bulletCount).toBeLessThanOrEqual(24)
  })
})
