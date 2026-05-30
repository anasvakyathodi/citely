import { Icon } from '../primitives/Icon'
import { ScoreRing } from '../primitives/ScoreRing'
import { SidebarHeader, URLStrip, SidebarFooter } from './SidebarShell'
import type { ModelStatusSnapshot } from '../lib/model-status'

interface SidebarIdleProps {
  url: string
  onRunAudit: () => void
  modelStatus: ModelStatusSnapshot
}

export function SidebarIdle({ url, onRunAudit, modelStatus }: SidebarIdleProps) {
  return (
    <div className="sidebar">
      <SidebarHeader />
      <URLStrip url={url || '—'} timestamp="no audit yet" />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
          textAlign: 'center',
        }}
      >
        <div style={{ position: 'relative', marginBottom: 22, opacity: 0.7 }}>
          <ScoreRing value={0} size={120} thickness={10} showLabel={false} animated={false} />
        </div>
        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 6 }}>
          Audit this page
        </div>
        <div
          style={{
            fontSize: 12,
            color: 'var(--muted-2)',
            lineHeight: 1.55,
            maxWidth: 280,
            marginBottom: 18,
          }}
        >
          Citely will read the rendered DOM, fetch raw HTML, parse JSON-LD, and score answer-first structure
          and information density — all on-device.
        </div>
        <button className="btn btn-primary" onClick={onRunAudit}>
          <Icon name="lightning" size={13} /> Run audit
        </button>
        {modelStatus.apiExposed && modelStatus.availability === 'downloading' && (
          <div
            style={{
              marginTop: 22,
              width: '100%',
              maxWidth: 280,
              padding: '10px 12px',
              background: 'var(--accent-glow)',
              border: '1px solid oklch(0.88 0.185 95 / 0.3)',
              borderRadius: 10,
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Icon name="download" size={13} color="var(--accent)" />
              <span style={{ fontSize: 12, fontWeight: 600 }}>Gemini Nano · downloading</span>
              <span className="tabular" style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted-2)' }}>
                {Math.round((modelStatus.downloadProgress ?? 0) * 100)}%
              </span>
            </div>
            <div style={{ height: 4, background: 'oklch(0.20 0.012 250)', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.round((modelStatus.downloadProgress ?? 0) * 100)}%`,
                  background: 'oklch(0.88 0.185 95)',
                }}
              />
            </div>
          </div>
        )}
        {!modelStatus.apiExposed && (
          <div style={{ marginTop: 22, fontSize: 11, color: 'var(--muted)' }}>
            Gemini Nano isn't exposed in this browser. Heuristic scoring + your BYOK key will be used.
          </div>
        )}
      </div>

      <SidebarFooter />
    </div>
  )
}
