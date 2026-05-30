import { useState } from 'react'
import { Icon, type IconName } from '../primitives/Icon'
import { isValidEmail, submitWaitlist } from '../lib/waitlist'

interface UpgradeModalProps {
  onClose?: () => void
  /** Where the modal was opened from — surfaced as `source` in Formspree. */
  source?: 'upgrade-modal' | 'citation-teaser' | 'welcome' | string
}

const FEATURES: { icon: IconName; t: string; d: string }[] = [
  {
    icon: 'quote',
    t: 'Live citation tracking',
    d: 'Track your rank on Gemini, Perplexity, ChatGPT Search & AI Overviews — for any target keyword.',
  },
  {
    icon: 'history',
    t: 'Recurring weekly monitoring',
    d: 'Citely re-audits pinned pages every Monday and alerts you when scores drop by 10+ points.',
  },
  {
    icon: 'compare',
    t: 'Side-by-side comparison',
    d: "Stack your page against any competitor and see exactly what to copy from them.",
  },
  {
    icon: 'bookmark',
    t: 'Unlimited audit history',
    d: 'Free tier keeps 50 audits. Premium keeps every one forever — with full diff history per URL.',
  },
]

type Status = 'idle' | 'submitting' | 'success' | 'error'

export function UpgradeModal({ onClose, source = 'upgrade-modal' }: UpgradeModalProps) {
  const [email, setEmail] = useState('')
  const [role] = useState<string | undefined>(undefined)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault()
    if (status === 'submitting') return
    setStatus('submitting')
    setError(null)
    const result = await submitWaitlist({ email, role, source })
    if (result.ok) {
      setStatus('success')
    } else {
      setStatus('error')
      setError(result.error)
    }
  }

  const submitDisabled = status === 'submitting' || !isValidEmail(email)

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Geist', 'Inter', sans-serif",
        background: 'oklch(0.1 0.01 250 / 0.7)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
      }}
    >
      <div
        className="ct-bg-glow-1"
        style={{
          position: 'absolute',
          top: -160,
          right: -160,
          width: 600,
          height: 600,
          borderRadius: 999,
          background: 'oklch(0.88 0.185 95 / 0.10)',
          filter: 'blur(120px)',
          pointerEvents: 'none',
        }}
      />
      <div
        className="ct-bg-glow-2"
        style={{
          position: 'absolute',
          bottom: -180,
          left: -120,
          width: 500,
          height: 500,
          borderRadius: 999,
          background: 'oklch(0.76 0.12 340 / 0.10)',
          filter: 'blur(120px)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          width: 880,
          maxWidth: '92vw',
          background: 'var(--bg)',
          border: '1px solid var(--line)',
          borderRadius: 20,
          overflow: 'hidden',
          boxShadow: '0 30px 80px -20px oklch(0 0 0 / 0.7)',
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr',
        }}
      >
        <div style={{ padding: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                background: 'var(--accent-glow)',
                color: 'var(--accent)',
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.05em',
                borderRadius: 999,
                border: '1px solid oklch(0.88 0.185 95 / 0.3)',
              }}
            >
              <Icon name="sparkle" size={11} /> CITELY PREMIUM
            </div>
          </div>

          <div
            style={{
              fontSize: 32,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.025em',
              marginBottom: 10,
            }}
          >
            See what's{' '}
            <span
              style={{
                background: 'linear-gradient(180deg, transparent 60%, oklch(0.88 0.185 95 / 0.5) 60%)',
                padding: '0 4px',
              }}
            >
              actually cited.
            </span>
          </div>
          <div style={{ fontSize: 14, color: 'var(--muted-2)', lineHeight: 1.6, marginBottom: 24 }}>
            The free audit tells you why your page should be cited. Premium tells you whether it actually is.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="ct-fade-up"
                style={{ display: 'flex', gap: 14, animationDelay: `${200 + i * 80}ms` }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: 'var(--accent-glow)',
                    color: 'var(--accent)',
                    border: '1px solid oklch(0.88 0.185 95 / 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon name={f.icon} size={14} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{f.t}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55 }}>{f.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            background: 'linear-gradient(170deg, var(--bg-2) 0%, oklch(0.18 0.012 250) 100%)',
            padding: 36,
            borderLeft: '1px solid var(--line)',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
          }}
        >
          <button
            className="btn btn-ghost"
            onClick={onClose}
            style={{ position: 'absolute', top: 14, right: 14, padding: 6, borderRadius: 8 }}
          >
            <Icon name="close" size={14} />
          </button>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              background: 'oklch(0.78 0.16 155 / 0.14)',
              color: 'oklch(0.85 0.16 155)',
              fontSize: 11,
              fontWeight: 500,
              borderRadius: 999,
              border: '1px solid oklch(0.78 0.16 155 / 0.3)',
              alignSelf: 'flex-start',
              marginBottom: 18,
            }}
          >
            <span
              className="ct-pipeline-dot"
              style={{ width: 6, height: 6, borderRadius: 999, background: 'currentColor' }}
            />
            Early access · coming soon
          </div>

          <div style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.02em', marginBottom: 8 }}>
            {status === 'success' ? "You're on the list." : 'Be first when citation tracking ships.'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted-2)', lineHeight: 1.6, marginBottom: 22 }}>
            {status === 'success'
              ? "We'll email you the moment citation tracking is ready, plus an exclusive launch price for early signups."
              : "We're building Premium with a small group of design partners. Join the waitlist and we'll email you when it's ready — plus an exclusive launch price for early signups."}
          </div>

          {status !== 'success' ? (
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 10 }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 11,
                    color: 'var(--muted)',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    fontWeight: 600,
                    marginBottom: 6,
                  }}
                >
                  Work email
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: 'var(--bg)',
                    border: '1px solid ' + (status === 'error' ? 'oklch(0.72 0.18 25 / 0.6)' : 'var(--line-2)'),
                    borderRadius: 10,
                    padding: '2px 4px 2px 12px',
                  }}
                >
                  <Icon name="external" size={14} color="var(--muted)" />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (status === 'error') {
                        setStatus('idle')
                        setError(null)
                      }
                    }}
                    placeholder="you@company.com"
                    disabled={status === 'submitting'}
                    style={{
                      flex: 1,
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--text)',
                      fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                      fontSize: 13,
                      padding: '10px 0',
                    }}
                  />
                </div>
                {error && (
                  <div style={{ marginTop: 6, fontSize: 11, color: 'oklch(0.85 0.16 25)' }}>{error}</div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitDisabled}
                style={{
                  width: '100%',
                  padding: '13px 18px',
                  fontSize: 14,
                  fontWeight: 600,
                  marginBottom: 12,
                  opacity: submitDisabled ? 0.6 : 1,
                  cursor: submitDisabled ? 'not-allowed' : 'pointer',
                }}
              >
                {status === 'submitting' ? (
                  <>Submitting…</>
                ) : (
                  <>
                    <Icon name="arrow-right" size={14} /> Join the waitlist
                  </>
                )}
              </button>
            </form>
          ) : (
            <div
              style={{
                padding: '14px 16px',
                background: 'oklch(0.78 0.16 155 / 0.14)',
                border: '1px solid oklch(0.78 0.16 155 / 0.3)',
                borderRadius: 10,
                color: 'oklch(0.85 0.16 155)',
                fontSize: 13,
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 12,
              }}
            >
              <Icon name="check" size={14} />
              Thanks — we'll be in touch at <span className="mono">{email}</span>.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: 'var(--muted-2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="check" size={12} color="oklch(0.78 0.16 155)" />
              Free Citely audits stay free, forever
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="check" size={12} color="oklch(0.78 0.16 155)" />
              No card · no commitment · unsubscribe anytime
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="check" size={12} color="oklch(0.78 0.16 155)" />
              We'll only email about Premium
            </div>
          </div>

          <div style={{ flex: 1 }} />

          <div
            style={{
              padding: '12px 14px',
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginTop: 18,
            }}
          >
            <div style={{ display: 'flex' }}>
              {['oklch(0.72 0.13 25)', 'oklch(0.74 0.11 220)', 'oklch(0.76 0.12 340)'].map((c, i) => (
                <div
                  key={i}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: c,
                    border: '2px solid var(--bg-2)',
                    marginLeft: i === 0 ? 0 : -7,
                  }}
                />
              ))}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.4 }}>
              <span className="tabular" style={{ color: 'var(--text)', fontWeight: 600 }}>
                1,247
              </span>{' '}
              SEOs, marketers, and founders already on the list
            </div>
          </div>

          <button
            className="btn btn-ghost"
            onClick={onClose}
            style={{ marginTop: 14, alignSelf: 'center', fontSize: 12, color: 'var(--muted)' }}
          >
            {status === 'success' ? 'Close' : 'Maybe later'}
          </button>
        </div>
      </div>
    </div>
  )
}
