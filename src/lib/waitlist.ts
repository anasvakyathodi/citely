export const WAITLIST_ENDPOINT = 'https://formspree.io/f/mwvzlzjw'

export interface WaitlistPayload {
  email: string
  /** Optional self-selected role (e.g. "In-house SEO"). */
  role?: string
  /** Where in the product the user clicked Join. */
  source?: 'upgrade-modal' | 'citation-teaser' | 'welcome' | string
  /** Free-form note from the user. */
  note?: string
}

export type WaitlistResult = { ok: true } | { ok: false; error: string }

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Validate an email without throwing. */
export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim())
}

/**
 * POST a waitlist signup to Formspree. Returns a result object instead of
 * throwing so the UI can render typed error states.
 */
export async function submitWaitlist(
  payload: WaitlistPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<WaitlistResult> {
  if (!isValidEmail(payload.email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }
  try {
    const response = await fetchImpl(WAITLIST_ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: payload.email.trim(),
        role: payload.role,
        source: payload.source ?? 'upgrade-modal',
        note: payload.note,
        product: 'Citely Chrome Extension',
      }),
    })
    if (response.ok) return { ok: true }
    let message = `Submission failed (${response.status})`
    try {
      const data = (await response.json()) as { errors?: { message?: string }[]; error?: string }
      const errors = data?.errors?.map((e) => e?.message).filter(Boolean)
      if (errors && errors.length > 0) message = errors.join(', ')
      else if (data?.error) message = data.error
    } catch {
      /* response wasn't JSON */
    }
    return { ok: false, error: message }
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Network error' }
  }
}
