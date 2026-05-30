import { useState } from 'react'
import { Icon } from '../primitives/Icon'
import { UpgradeModal } from '../upgrade/UpgradeModal'

interface CitationTeaserProps {
  keyword: string
}

export function CitationTeaser({ keyword }: CitationTeaserProps) {
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  return (
    <div
      style={{
        position: 'relative',
        background: 'linear-gradient(180deg, var(--surface) 0%, oklch(0.18 0.013 250) 100%)',
        border: '1px solid var(--line)',
        borderRadius: 12,
        padding: 14,
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: '0.05em' }}>
          For <span className="mono" style={{ color: 'var(--accent)' }}>"{keyword}"</span>
        </span>
        <span
          style={{
            marginLeft: 'auto',
            padding: '3px 8px',
            background: 'var(--accent-glow)',
            color: 'var(--accent)',
            fontSize: 10,
            fontWeight: 600,
            borderRadius: 999,
            border: '1px solid oklch(0.88 0.185 95 / 0.3)',
          }}
        >
          PREMIUM
        </span>
      </div>

      <div
        style={{
          background: 'var(--bg-2)',
          border: '1px solid oklch(0.78 0.16 155 / 0.3)',
          borderRadius: 10,
          padding: '10px 12px',
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            background: 'oklch(0.78 0.16 155 / 0.18)',
            color: 'oklch(0.78 0.16 155)',
            fontSize: 10,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          #3
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 500 }}>You're cited on Perplexity</div>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: 'var(--muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            opendelta.io/blog/product-led-growth
          </div>
        </div>
        <span
          style={{
            padding: '2px 6px',
            fontSize: 10,
            background: 'oklch(0.78 0.16 155 / 0.15)',
            color: 'oklch(0.78 0.16 155)',
            borderRadius: 4,
            fontWeight: 600,
          }}
        >
          +12 mentions
        </span>
      </div>

      {[
        { engine: 'Gemini', hint: '3 competitors above you' },
        { engine: 'ChatGPT', hint: 'Not yet appearing — major gap' },
      ].map((e, i) => (
        <div
          key={e.engine}
          style={{
            background: `repeating-linear-gradient(45deg,
              var(--bg-2) 0,
              var(--bg-2) 6px,
              oklch(0.20 0.012 250) 6px,
              oklch(0.20 0.012 250) 12px
            )`,
            border: '1px solid var(--line)',
            borderRadius: 10,
            padding: '10px 12px',
            marginBottom: i === 0 ? 8 : 12,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              background: 'var(--surface)',
              color: 'var(--muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--line)',
            }}
          >
            <Icon name="lock" size={11} />
          </span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted-2)' }}>{e.engine}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{e.hint}</div>
          </div>
        </div>
      ))}

      <button
        className="btn btn-primary"
        onClick={() => setUpgradeOpen(true)}
        style={{ width: '100%' }}
      >
        <Icon name="sparkle" size={13} /> Join the citation tracking waitlist
      </button>
      <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', marginTop: 8 }}>
        Free Citely audits stay free, forever
      </div>
      {upgradeOpen && <UpgradeModal source="citation-teaser" onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}
