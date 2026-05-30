import { useEffect, useState } from 'react'
import { scoreColor, scoreLabel } from './score'

function useCountUp(target: number, { duration = 1100, delay = 200 } = {}) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    let raf = 0
    let start: number | null = null
    const startT = performance.now() + delay
    const step = (t: number) => {
      if (t < startT) {
        raf = requestAnimationFrame(step)
        return
      }
      if (start == null) start = t
      const p = Math.min(1, (t - startT) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(Math.round(target * eased))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, delay])
  return val
}

interface ScoreRingProps {
  value?: number
  size?: number
  thickness?: number
  showLabel?: boolean
  animated?: boolean
}

export function ScoreRing({
  value = 72,
  size = 132,
  thickness = 11,
  showLabel = true,
  animated = true,
}: ScoreRingProps) {
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const offset = c * (1 - value / 100)
  const color = scoreColor(value)
  const animatedValue = useCountUp(value)
  const display = animated ? animatedValue : value
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={thickness} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className={animated ? 'ring-value' : ''}
          stroke={color}
          strokeWidth={thickness}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={
            animated
              ? ({ ['--ring-c' as string]: `${c}`, ['--ring-offset' as string]: `${offset}` } as React.CSSProperties)
              : undefined
          }
        />
      </svg>
      <div className="ring-num" style={{ fontSize: size * 0.34 }}>
        <span className="ring-num-value" style={{ color }}>
          {display}
        </span>
        {showLabel && <small>{scoreLabel(value)}</small>}
      </div>
    </div>
  )
}
