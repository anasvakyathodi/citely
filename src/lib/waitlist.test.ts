import { describe, expect, it, vi } from 'vitest'
import { isValidEmail, submitWaitlist, WAITLIST_ENDPOINT } from './waitlist'

type FetchMock = ReturnType<typeof vi.fn<typeof fetch>>

function makeFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>): FetchMock {
  return vi.fn<typeof fetch>(async (input, init) => handler(String(input), init)) as FetchMock
}

function bodyOf(mock: FetchMock, callIndex: number): Record<string, unknown> {
  const init = mock.mock.calls[callIndex]?.[1]
  if (!init || typeof init.body !== 'string') throw new Error('expected JSON body on fetch call')
  return JSON.parse(init.body) as Record<string, unknown>
}

describe('isValidEmail', () => {
  it('accepts well-formed addresses', () => {
    expect(isValidEmail('mira@opendelta.io')).toBe(true)
    expect(isValidEmail('a+tag@b.co')).toBe(true)
  })

  it('rejects missing parts and whitespace', () => {
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('nope')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
    expect(isValidEmail('a @b.co')).toBe(false)
  })
})

describe('submitWaitlist', () => {
  it('refuses to call the network when the email is invalid', async () => {
    const fetchMock = makeFetch(() => new Response('{}', { status: 200 }))
    const result = await submitWaitlist({ email: 'nope' }, fetchMock)
    expect(result.ok).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('POSTs JSON to the Formspree endpoint with the expected fields', async () => {
    const fetchMock = makeFetch(() => new Response('{}', { status: 200 }))
    const result = await submitWaitlist({ email: 'mira@opendelta.io', source: 'citation-teaser' }, fetchMock)
    expect(result.ok).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(WAITLIST_ENDPOINT)
    const body = bodyOf(fetchMock, 0)
    expect(body.email).toBe('mira@opendelta.io')
    expect(body.source).toBe('citation-teaser')
    expect(body.product).toBe('Citely Chrome Extension')
  })

  it('defaults the source to upgrade-modal when not provided', async () => {
    const fetchMock = makeFetch(() => new Response('{}', { status: 200 }))
    await submitWaitlist({ email: 'a@b.co' }, fetchMock)
    expect(bodyOf(fetchMock, 0).source).toBe('upgrade-modal')
  })

  it('surfaces Formspree validation messages on a 4xx response', async () => {
    const fetchMock = makeFetch(
      () => new Response(JSON.stringify({ errors: [{ message: 'EMAIL is invalid.' }] }), { status: 422 }),
    )
    const result = await submitWaitlist({ email: 'real@example.com' }, fetchMock)
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('unreachable')
    expect(result.error).toContain('EMAIL is invalid.')
  })

  it('falls back to a status-code message when no JSON body is returned', async () => {
    const fetchMock = makeFetch(() => new Response('boom', { status: 500 }))
    const result = await submitWaitlist({ email: 'a@b.co' }, fetchMock)
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('unreachable')
    expect(result.error).toContain('500')
  })

  it('reports a network-level error rather than throwing', async () => {
    const fetchMock = makeFetch(() => {
      throw new Error('offline')
    })
    const result = await submitWaitlist({ email: 'a@b.co' }, fetchMock)
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('unreachable')
    expect(result.error).toBe('offline')
  })

  it('trims the email before submitting', async () => {
    const fetchMock = makeFetch(() => new Response('{}', { status: 200 }))
    await submitWaitlist({ email: '  mira@opendelta.io  ' }, fetchMock)
    expect(bodyOf(fetchMock, 0).email).toBe('mira@opendelta.io')
  })
})
