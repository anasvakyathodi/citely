import type { CSSProperties } from 'react'

export type IconName =
  | 'close'
  | 'refresh'
  | 'cog'
  | 'chevron-down'
  | 'chevron-right'
  | 'chevron-up'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-right'
  | 'plus'
  | 'check'
  | 'lock'
  | 'sparkle'
  | 'server'
  | 'braces'
  | 'list-check'
  | 'gauge'
  | 'quote'
  | 'download'
  | 'external'
  | 'shield'
  | 'help'
  | 'search'
  | 'globe'
  | 'cpu'
  | 'lightning'
  | 'warn'
  | 'info'
  | 'compare'
  | 'copy'
  | 'menu'
  | 'bookmark'
  | 'history'
  | 'flag'

interface IconProps {
  name: IconName
  size?: number
  color?: string
  strokeWidth?: number
  style?: CSSProperties
}

export function Icon({ name, size = 16, color = 'currentColor', strokeWidth = 1.6, style }: IconProps) {
  const s = { width: size, height: size, style }
  const p = {
    fill: 'none' as const,
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  switch (name) {
    case 'close':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M6 6l12 12M18 6l-12 12" /></svg>
    case 'refresh':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5" /></svg>
    case 'cog':
      return <svg {...s} viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="3" /><path {...p} d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
    case 'chevron-down':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M6 9l6 6 6-6" /></svg>
    case 'chevron-right':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M9 6l6 6-6 6" /></svg>
    case 'chevron-up':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M6 15l6-6 6 6" /></svg>
    case 'arrow-up':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 19V5M5 12l7-7 7 7" /></svg>
    case 'arrow-down':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 5v14M19 12l-7 7-7-7" /></svg>
    case 'arrow-right':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M5 12h14M13 6l6 6-6 6" /></svg>
    case 'plus':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 5v14M5 12h14" /></svg>
    case 'check':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M5 12l5 5L20 7" /></svg>
    case 'lock':
      return <svg {...s} viewBox="0 0 24 24"><rect {...p} x="4" y="11" width="16" height="10" rx="2" /><path {...p} d="M8 11V8a4 4 0 1 1 8 0v3" /></svg>
    case 'sparkle':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path {...p} d="M19 17l.7 1.8L21.5 19.5l-1.8.7L19 22l-.7-1.8L16.5 19.5l1.8-.7z" /></svg>
    case 'server':
      return <svg {...s} viewBox="0 0 24 24"><rect {...p} x="3" y="4" width="18" height="7" rx="1.5" /><rect {...p} x="3" y="13" width="18" height="7" rx="1.5" /><path {...p} d="M7 7.5h.01M7 16.5h.01" /></svg>
    case 'braces':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M8 4c-2 0-3 1-3 3v3c0 1.2-.7 2-2 2 1.3 0 2 .8 2 2v3c0 2 1 3 3 3M16 4c2 0 3 1 3 3v3c0 1.2.7 2 2 2-1.3 0-2 .8-2 2v3c0 2-1 3-3 3" /></svg>
    case 'list-check':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M4 6h11M4 12h11M4 18h7M16 17l2 2 4-4" /></svg>
    case 'gauge':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M4 18a8 8 0 1 1 16 0" /><path {...p} d="M12 14l4-4" /></svg>
    case 'quote':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M7 7H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v-7zM17 7h-2a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v-7z" /><path {...p} d="M7 14v1a3 3 0 0 1-3 3M17 14v1a3 3 0 0 1-3 3" /></svg>
    case 'download':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 4v12M6 14l6 6 6-6M4 20h16" /></svg>
    case 'external':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M14 4h6v6M10 14l10-10M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></svg>
    case 'shield':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path {...p} d="M9 12l2 2 4-4" /></svg>
    case 'help':
      return <svg {...s} viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="9" /><path {...p} d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 17.5h.01" /></svg>
    case 'search':
      return <svg {...s} viewBox="0 0 24 24"><circle {...p} cx="11" cy="11" r="7" /><path {...p} d="M21 21l-4.3-4.3" /></svg>
    case 'globe':
      return <svg {...s} viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="9" /><path {...p} d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
    case 'cpu':
      return <svg {...s} viewBox="0 0 24 24"><rect {...p} x="5" y="5" width="14" height="14" rx="2" /><rect {...p} x="9" y="9" width="6" height="6" rx="1" /><path {...p} d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" /></svg>
    case 'lightning':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
    case 'warn':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M12 3l10 18H2L12 3z" /><path {...p} d="M12 10v4M12 18h.01" /></svg>
    case 'info':
      return <svg {...s} viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="9" /><path {...p} d="M12 11v5M12 7.5h.01" /></svg>
    case 'compare':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M4 5h7v14H4zM13 5h7v14h-7z" /></svg>
    case 'copy':
      return <svg {...s} viewBox="0 0 24 24"><rect {...p} x="8" y="8" width="13" height="13" rx="2" /><path {...p} d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>
    case 'menu':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M4 6h16M4 12h16M4 18h16" /></svg>
    case 'bookmark':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M6 3h12v18l-6-4-6 4z" /></svg>
    case 'history':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path {...p} d="M3 3v5h5" /><path {...p} d="M12 8v5l3 2" /></svg>
    case 'flag':
      return <svg {...s} viewBox="0 0 24 24"><path {...p} d="M4 21V4M4 4h12l-2 4 2 4H4" /></svg>
    default:
      return null
  }
}
