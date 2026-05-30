import { Icon } from '../primitives/Icon'
import { CitelyWordmark } from '../primitives/Brand'

interface SidebarHeaderProps {
  mode?: 'local' | 'byok'
  onRerun?: () => void
  onClose?: () => void
}

export function SidebarHeader({ mode = 'local', onRerun, onClose }: SidebarHeaderProps) {
  return (
    <div
      style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--line)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <CitelyWordmark size={16} />
      <span
        className="chip"
        style={{ marginLeft: 4 }}
        data-tooltip={
          mode === 'local'
            ? "Audits run on your device using Chrome's built-in AI. Your URLs never leave your browser."
            : 'Using your own API key. Audits go through your provider.'
        }
        data-tooltip-placement="bottom"
        data-tooltip-align="left"
      >
        {mode === 'local' ? (
          <>
            <Icon name="cpu" size={11} color="var(--accent)" />
            <span style={{ color: 'var(--muted-2)' }}>Local AI</span>
          </>
        ) : (
          <>
            <Icon name="globe" size={11} /> BYOK
          </>
        )}
      </span>
      <div style={{ flex: 1 }} />
      <button className="btn btn-ghost" style={{ padding: 6 }} title="Rerun audit" onClick={onRerun}>
        <Icon name="refresh" size={15} />
      </button>
      <button className="btn btn-ghost" style={{ padding: 6 }} title="Close" onClick={onClose}>
        <Icon name="close" size={15} />
      </button>
    </div>
  )
}

interface URLStripProps {
  url: string
  timestamp?: string
  lang?: string
}

export function URLStrip({ url, timestamp = 'audited 12s ago', lang = 'EN' }: URLStripProps) {
  return (
    <div
      style={{
        padding: '12px 16px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <div
        className="mono"
        style={{
          fontSize: 12,
          color: 'var(--muted-2)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {url}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--muted)' }}>
        <Icon name="history" size={11} /> {timestamp}
        <span style={{ marginLeft: 'auto' }} className="chip">
          {lang}
        </span>
      </div>
    </div>
  )
}

interface SidebarFooterProps {
  onOpenReport?: () => void
  onExport?: () => void
  onSettings?: () => void
  /** Override the Export button label (e.g. "Copied!" after a successful copy). */
  exportLabel?: string
  /** Override the Export button icon. */
  exportIcon?: 'download' | 'check'
}

export function SidebarFooter({
  onOpenReport,
  onExport,
  onSettings,
  exportLabel = 'Export',
  exportIcon = 'download',
}: SidebarFooterProps) {
  return (
    <div
      style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--line)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        background: 'var(--bg)',
      }}
    >
      <button className="btn" onClick={onOpenReport}>
        <Icon name="external" size={13} /> Full report
      </button>
      <button className="btn" onClick={onExport}>
        <Icon name={exportIcon} size={13} /> {exportLabel}
      </button>
      <div style={{ flex: 1 }} />
      <button className="btn btn-ghost" style={{ padding: 6 }} title="Settings" onClick={onSettings}>
        <Icon name="cog" size={15} />
      </button>
    </div>
  )
}
