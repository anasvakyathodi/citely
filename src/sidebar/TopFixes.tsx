import { Icon } from '../primitives/Icon'
import { AreaTag } from '../primitives/SubScoreRow'
import { scoreColor, type SubScoreId } from '../primitives/score'
import type { FixItem } from '../lib/types'

interface TopFixesProps {
  items: FixItem[]
  dense?: boolean
  /** Invoked when the user clicks "Details" — bubbles up so the parent can expand the matching sub-score row. */
  onFocusArea?: (areaId: SubScoreId) => void
}

export function TopFixes({ items, dense, onFocusArea }: TopFixesProps) {
  return (
    <div style={{ padding: '0 12px 16px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((fix, i) => (
          <div
            key={i}
            className="ct-fade-up ct-stagger ct-lift"
            style={
              {
                ['--i' as string]: i,
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                gap: 12,
                animationDelay: `${1100 + i * 90}ms`,
              } as React.CSSProperties
            }
          >
            <div
              style={{
                fontFamily: 'Geist, sans-serif',
                fontWeight: 600,
                fontSize: 11,
                color: scoreColor(50),
                background: 'oklch(0.82 0.155 75 / 0.12)',
                width: 24,
                height: 24,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {i + 1}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  lineHeight: 1.4,
                  color: 'var(--text)',
                  marginBottom: dense ? 0 : 4,
                }}
              >
                {fix.title}
              </div>
              {!dense && fix.detail && (
                <div style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55 }}>{fix.detail}</div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                <span
                  className="chip"
                  style={{
                    background: 'var(--accent-glow)',
                    borderColor: 'oklch(0.88 0.185 95 / 0.3)',
                    color: 'var(--accent)',
                  }}
                >
                  <Icon name="arrow-up" size={10} /> +{fix.impact}
                </span>
                <AreaTag areaId={fix.areaId} />
                {onFocusArea && (
                  <button
                    className="btn btn-ghost"
                    onClick={() => onFocusArea(fix.areaId)}
                    style={{ marginLeft: 'auto', padding: '2px 6px', fontSize: 11 }}
                  >
                    Show in breakdown <Icon name="chevron-right" size={11} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
