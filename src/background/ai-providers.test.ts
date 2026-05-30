import { describe, expect, it } from 'vitest'
import { parseJsonSafe } from './ai-providers'

describe('parseJsonSafe', () => {
  it('parses a plain JSON object', () => {
    expect(parseJsonSafe('{"a":1,"b":"x"}')).toEqual({ a: 1, b: 'x' })
  })

  it('strips ```json fences', () => {
    expect(parseJsonSafe('```json\n{"ok":true}\n```')).toEqual({ ok: true })
  })

  it('extracts an object embedded in chatty prose', () => {
    expect(parseJsonSafe('Sure, here is the JSON: {"v": 42} let me know!')).toEqual({ v: 42 })
  })

  it('parses arrays at the top level', () => {
    expect(parseJsonSafe('[{"i":0,"status":"pass"}]')).toEqual([{ i: 0, status: 'pass' }])
  })

  it('returns null when no JSON is present', () => {
    expect(parseJsonSafe('hello world')).toBeNull()
    expect(parseJsonSafe('')).toBeNull()
  })

  it('returns null on broken JSON rather than throwing', () => {
    expect(parseJsonSafe('{"a":1, "b":}')).toBeNull()
  })
})
