interface CitelyMarkProps {
  size?: number
  glow?: boolean
}

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

export function CitelyMark({ size = 32, glow = true }: CitelyMarkProps) {
  const c = 'oklch(0.88 0.185 95)'
  const stroke = 'currentColor'
  const sw = size * 0.16
  const r = (size - sw) / 2 - 1
  const center = size / 2
  const start = polar(center, center, r, 50)
  const end = polar(center, center, r, 310)
  const dot = polar(center, center, r, 50)
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {glow && <circle cx={dot.x} cy={dot.y} r={sw * 1.1} fill={c} opacity="0.18" />}
      <path
        d={`M ${end.x} ${end.y} A ${r} ${r} 0 1 0 ${start.x} ${start.y}`}
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={dot.x} cy={dot.y} r={sw * 0.65} fill={c} />
    </svg>
  )
}

interface CitelyWordmarkProps {
  size?: number
  color?: string
}

export function CitelyWordmark({ size = 18, color = 'currentColor' }: CitelyWordmarkProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size * 0.42,
        color,
        fontWeight: 600,
        letterSpacing: '-0.02em',
        fontSize: size,
        lineHeight: 1,
        fontFamily: 'Geist, Inter, sans-serif',
      }}
    >
      <CitelyMark size={size * 1.15} />
      <span>Citely</span>
    </span>
  )
}
