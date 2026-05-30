import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { scoreColor, SUBSCORE_META, type SubScoreId } from './score'

interface SubScoreRowProps {
  icon: IconName
  label: string
  value: number
  weight: number
  locked?: boolean
  expanded?: boolean
  children?: ReactNode
  onClick?: () => void
  i?: number
  areaId?: SubScoreId
}

export function SubScoreRow({
  icon,
  label,
  value,
  weight,
  locked,
  expanded,
  children,
  onClick,
  i = 0,
  areaId,
}: SubScoreRowProps) {
  const meta = areaId ? SUBSCORE_META[areaId] : undefined
  const color = locked ? 'oklch(0.4 0.01 250)' : scoreColor(value)
  const iconBg = meta && !locked ? meta.color.replace(')', ' / 0.14)') : locked ? 'var(--surface)' : 'var(--surface-2)'
  const iconColor = meta && !locked ? meta.color : locked ? 'var(--muted)' : 'var(--muted-2)'
  const iconBorder = meta && !locked ? `1px solid ${meta.color.replace(')', ' / 0.25)')}` : 'none'

  return (
    <div
      style={{
        borderTop: '1px solid var(--line)',
        padding: '14px 18px',
        transition: 'background 120ms',
        background: expanded ? 'var(--bg-2)' : 'transparent',
      }}
    >
      <div
        onClick={onClick}
        style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: onClick ? 'pointer' : 'default' }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: iconColor,
            flexShrink: 0,
            border: iconBorder,
          }}
        >
          <Icon name={icon} size={16} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{label}</span>
            <span className="tabular" style={{ fontSize: 11, color: 'var(--muted)' }}>
              {weight}%
            </span>
            <div style={{ flex: 1 }} />
            {locked ? (
              <span className="chip" style={{ padding: '2px 6px', fontSize: 10 }}>
                <Icon name="lock" size={10} /> Premium
              </span>
            ) : (
              <span
                className="tabular"
                style={{ fontSize: 14, fontWeight: 600, color, fontVariantNumeric: 'tabular-nums' }}
              >
                {value}
              </span>
            )}
            <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color="var(--muted)" />
          </div>
          <div className="bar-track">
            {locked ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  background: `repeating-linear-gradient(45deg,
                    oklch(0.30 0.012 250) 0,
                    oklch(0.30 0.012 250) 4px,
                    oklch(0.22 0.012 250) 4px,
                    oklch(0.22 0.012 250) 8px
                  )`,
                }}
              />
            ) : (
              <div
                className="bar-fill ct-bar"
                style={{
                  width: `${value}%`,
                  background: color,
                  boxShadow: value > 0 ? `0 0 12px ${color}` : 'none',
                  animationDelay: `${600 + i * 80}ms`,
                }}
              />
            )}
          </div>
        </div>
      </div>
      {expanded && <div style={{ paddingTop: 14, paddingLeft: 44 }}>{children}</div>}
    </div>
  )
}

interface AreaTagProps {
  areaId: SubScoreId
}

export function AreaTag({ areaId }: AreaTagProps) {
  const m = SUBSCORE_META[areaId]
  if (!m) return null
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: m.color }}>
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: 999,
          background: m.color,
          boxShadow: `0 0 6px ${m.color}`,
        }}
      />
      {m.label}
    </span>
  )
}

interface SectionLabelProps {
  children: ReactNode
  right?: ReactNode
}

export function SectionLabel({ children, right }: SectionLabelProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        padding: '14px 18px 8px 18px',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'var(--muted)',
      }}
    >
      <span>{children}</span>
      {right}
    </div>
  )
}
