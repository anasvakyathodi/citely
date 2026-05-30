import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../primitives/Icon'
import { CitelyWordmark } from '../primitives/Brand'
import { DEFAULT_SETTINGS, type UserSettings } from '../lib/types'
import {
  formatChromeRow,
  useModelStatusController,
  type ModelStatusSnapshot,
} from '../lib/model-status'
import { BRAND_LINKS } from '../lib/brand'

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: 'engine', label: 'AI engine', icon: 'cpu' },
  { id: 'appearance', label: 'Appearance', icon: 'sparkle' },
  { id: 'audit', label: 'Audit behaviour', icon: 'lightning' },
  { id: 'weights', label: 'Scoring weights', icon: 'gauge' },
  { id: 'privacy', label: 'Privacy', icon: 'shield' },
  { id: 'about', label: 'About', icon: 'sparkle' },
]

export function Settings() {
  const [active, setActive] = useState('engine')
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS)
  const { snapshot: status, triggerDownload } = useModelStatusController()
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({})

  useEffect(() => {
    chrome.storage?.local?.get?.('settings', (data) => {
      if (data?.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
    })
  }, [])

  const goToSection = (id: string) => {
    setActive(id)
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const registerSection = (id: string) => (node: HTMLDivElement | null) => {
    sectionRefs.current[id] = node
  }

  const update = (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    chrome.storage?.local?.set?.({ settings: next })
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg)',
        color: 'var(--text)',
        fontFamily: "'Geist', 'Inter', sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          height: 56,
          borderBottom: '1px solid var(--line)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          gap: 16,
        }}
      >
        <CitelyWordmark size={16} />
        <span style={{ color: 'var(--muted)', fontSize: 13 }}>/ Settings</span>
        <div style={{ flex: 1 }} />
        <span className="chip">
          <Icon name="check" size={11} color="oklch(0.78 0.16 155)" /> Synced locally
        </span>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '240px 1fr' }}>
        <div style={{ borderRight: '1px solid var(--line)', padding: '20px 12px', background: 'var(--bg)' }}>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => goToSection(s.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                border: 'none',
                background: active === s.id ? 'var(--surface)' : 'transparent',
                color: active === s.id ? 'var(--text)' : 'var(--muted-2)',
                fontSize: 13,
                fontWeight: active === s.id ? 500 : 400,
                cursor: 'pointer',
                textAlign: 'left',
                marginBottom: 2,
              }}
            >
              <Icon name={s.icon} size={14} />
              {s.label}
            </button>
          ))}
        </div>

        <div style={{ padding: '36px 48px', maxWidth: 720 }}>
          <div ref={registerSection('engine')}>
            <SectionHeading kicker="AI Engine">How Citely runs your audits</SectionHeading>
          </div>
          <p style={{ marginTop: 8, fontSize: 13, color: 'var(--muted-2)', lineHeight: 1.6 }}>
            Citely's free tier runs entirely on-device using Chrome's built-in Gemini Nano. Switch to
            Bring-Your-Own-Key if you're on older Chrome or want a more capable model.
          </p>

          <div style={{ marginTop: 24, display: 'grid', gap: 12 }}>
            <LocalEngineCard
              selected={settings.engine === 'local'}
              onClick={() => update({ engine: 'local' })}
              status={status}
              onTriggerDownload={triggerDownload}
            />
            <BYOKEngineCard
              selected={settings.engine === 'byok'}
              settings={settings}
              onSelect={() => update({ engine: 'byok' })}
              onPersist={(byok) => update({ engine: 'byok', byok })}
              onClearKey={() => update({ engine: 'local', byok: undefined })}
            />
          </div>

          <div ref={registerSection('appearance')}>
            <SectionHeading kicker="Appearance" mt={36}>
              Theme
            </SectionHeading>
          </div>
          <p style={{ marginTop: 0, fontSize: 13, color: 'var(--muted-2)', lineHeight: 1.6, marginBottom: 14 }}>
            The sidebar is dark by design — it's a developer tool. The welcome page, full report, and settings can
            follow your system theme.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
            {(
              [
                { id: 'system', label: 'System', detail: 'Match OS' },
                { id: 'light', label: 'Light', detail: 'Always light' },
                { id: 'dark', label: 'Dark', detail: 'Always dark' },
              ] as const
            ).map((opt) => {
              const selected = settings.theme === opt.id
              return (
                <div
                  key={opt.id}
                  onClick={() => update({ theme: opt.id })}
                  style={{
                    border: '1px solid ' + (selected ? 'oklch(0.88 0.185 95 / 0.5)' : 'var(--line)'),
                    background: selected
                      ? 'linear-gradient(180deg, oklch(0.88 0.185 95 / 0.05) 0%, var(--bg-2) 100%)'
                      : 'var(--bg-2)',
                    borderRadius: 12,
                    padding: 14,
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      height: 64,
                      background:
                        opt.id === 'light'
                          ? 'oklch(0.97 0.005 95)'
                          : opt.id === 'dark'
                            ? 'oklch(0.155 0.012 250)'
                            : 'linear-gradient(135deg, oklch(0.97 0.005 95) 0%, oklch(0.97 0.005 95) 50%, oklch(0.155 0.012 250) 50%, oklch(0.155 0.012 250) 100%)',
                      border: '1px solid var(--line)',
                      borderRadius: 8,
                      marginBottom: 12,
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 12,
                        width: 20,
                        height: 20,
                        borderRadius: 999,
                        border: '2px solid oklch(0.88 0.185 95)',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 10,
                        left: 12,
                        right: 12,
                        height: 4,
                        borderRadius: 999,
                        background: 'oklch(0.88 0.185 95)',
                        opacity: 0.6,
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 999,
                        border: '2px solid ' + (selected ? 'var(--accent)' : 'var(--line-2)'),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selected && (
                        <div style={{ width: 7, height: 7, borderRadius: 999, background: 'var(--accent)' }} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{opt.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{opt.detail}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>
            Sidebar always uses its own dark theme — the DevTools convention the technical audience expects.
          </div>

          <div ref={registerSection('audit')}>
            <SectionHeading kicker="Audit behaviour" mt={36}>
              Audit behaviour
            </SectionHeading>
          </div>
          <ToggleRow
            label="Auto-audit pages on load"
            detail="Silently score every page you visit. Uses CPU and storage."
            on={settings.autoAuditOnLoad}
            onToggle={() => update({ autoAuditOnLoad: !settings.autoAuditOnLoad })}
          />
          <ToggleRow
            label="Show score badge on the toolbar icon"
            detail="A small color-coded badge appears once a page is audited."
            on={settings.showToolbarScoreBadge}
            onToggle={() => update({ showToolbarScoreBadge: !settings.showToolbarScoreBadge })}
          />
          <ToggleRow
            label="Run heavy scoring twice and average"
            detail="Improves consistency on Gemini Nano. Adds ~2 seconds."
            on={settings.doublePassScoring}
            onToggle={() => update({ doublePassScoring: !settings.doublePassScoring })}
          />

          <div ref={registerSection('weights')}>
            <SectionHeading kicker="Scoring weights" mt={36}>
              Scoring weights
            </SectionHeading>
          </div>
          <p style={{ marginTop: 0, fontSize: 13, color: 'var(--muted-2)', lineHeight: 1.6, marginBottom: 14 }}>
            Adjust how each sub-score contributes to the final 0–100. Total must equal 100%.
          </p>

          <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 12, padding: 18 }}>
            {(
              [
                { id: 'ssr', label: 'Server-side visibility' },
                { id: 'schema', label: 'Structured data quality' },
                { id: 'answer', label: 'Answer-first structure' },
                { id: 'density', label: 'Information density' },
                { id: 'citation', label: 'Citation likelihood' },
              ] as const
            ).map((w, i) => {
              const v = settings.weights[w.id]
              return (
                <div
                  key={w.label}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '180px 1fr 50px',
                    gap: 14,
                    alignItems: 'center',
                    padding: '10px 0',
                    borderTop: i === 0 ? 'none' : '1px solid var(--line)',
                  }}
                >
                  <div style={{ fontSize: 13 }}>{w.label}</div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={v}
                    onChange={(e) =>
                      update({ weights: { ...settings.weights, [w.id]: Number(e.target.value) } })
                    }
                    style={{ width: '100%', accentColor: 'oklch(0.88 0.185 95)' }}
                  />
                  <div className="tabular" style={{ fontSize: 13, fontWeight: 600, textAlign: 'right' }}>
                    {v}%
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button className="btn" onClick={() => update({ weights: DEFAULT_SETTINGS.weights })}>
              Reset to defaults
            </button>
            <div style={{ flex: 1 }} />
            <span style={{ alignSelf: 'center', fontSize: 12, color: 'var(--muted)' }}>
              Total{' '}
              <span
                className="tabular"
                style={{
                  color:
                    Object.values(settings.weights).reduce((a, b) => a + b, 0) === 100
                      ? 'var(--text)'
                      : 'oklch(0.85 0.16 25)',
                }}
              >
                {Object.values(settings.weights).reduce((a, b) => a + b, 0)}%
              </span>
            </span>
          </div>

          <div
            ref={registerSection('privacy')}
            style={{
              marginTop: 40,
              padding: 16,
              background: 'var(--bg-2)',
              border: '1px solid var(--line)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <Icon name="shield" size={18} color="var(--accent)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500 }}>Your URLs never leave your browser</div>
              <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 2 }}>
                Free-tier audits run on-device. Only premium citation tracking sends the target keyword and URL to
                our servers.
              </div>
            </div>
            <a
              href={BRAND_LINKS.privacy}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}
            >
              Privacy notes →
            </a>
          </div>

          <div ref={registerSection('about')}>
            <SectionHeading kicker="About" mt={36}>
              About Citely
            </SectionHeading>
          </div>
          <div
            style={{
              marginTop: 14,
              padding: 18,
              background: 'var(--bg-2)',
              border: '1px solid var(--line)',
              borderRadius: 12,
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 16,
            }}
          >
            <MetaCell k="Version" v="1.0.0" />
            <MetaCell k="License" v="MIT" />
            <MetaCell k="Built by" v="Anas Vakyathodi" />
            <div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Links</div>
              <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                <a
                  href={BRAND_LINKS.homepage}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}
                >
                  Developer site →
                </a>
              </div>
            </div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 10, lineHeight: 1.5 }}>
            Citely is an independent project. Not affiliated with Google, OpenAI, Anthropic, or Perplexity.
          </div>
        </div>
      </div>
    </div>
  )
}

interface SectionHeadingProps {
  kicker: string
  children: ReactNode
  mt?: number
}

function SectionHeading({ kicker, children, mt }: SectionHeadingProps) {
  return (
    <div style={{ marginTop: mt }}>
      <div
        style={{
          marginBottom: 6,
          fontSize: 11,
          color: 'var(--muted)',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          fontWeight: 600,
        }}
      >
        {kicker}
      </div>
      <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600, letterSpacing: '-0.02em' }}>{children}</h2>
    </div>
  )
}

function LocalEngineCard({
  selected,
  onClick,
  status,
  onTriggerDownload,
}: {
  selected: boolean
  onClick: () => void
  status: ModelStatusSnapshot
  onTriggerDownload: () => Promise<void>
}) {
  const statusLabel = (() => {
    switch (status.availability) {
      case 'available':
        return 'Ready · ~1.7 GB downloaded'
      case 'downloading':
        return `Downloading · ${Math.round((status.downloadProgress ?? 0) * 100)}%`
      case 'downloadable':
        return 'Ready to download (~1.7 GB)'
      case 'unsupported':
        return 'This device can\'t run Gemini Nano'
      default:
        return 'Not available on this browser'
    }
  })()
  const canDownload = status.availability === 'downloadable'
  const isDownloading = status.availability === 'downloading'
  return (
    <CardShell selected={selected} onClick={onClick}>
      <Radio selected={selected} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>Chrome Built-in · Gemini Nano</div>
        <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 2 }}>
          Recommended — runs locally, never sends data.
        </div>
        <div
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid var(--line)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 14,
          }}
        >
          <MetaCell k="Status" v={statusLabel} />
          <MetaCell k="Browser" v={formatChromeRow(status.chrome)} />
          <MetaCell k="Privacy" v="No data leaves browser" />
        </div>
        {(canDownload || isDownloading) && (
          <div
            style={{
              marginTop: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="btn"
              disabled={isDownloading}
              onClick={() => {
                void onTriggerDownload()
              }}
              style={{ fontSize: 12 }}
            >
              <Icon name="download" size={12} />
              {isDownloading ? 'Downloading…' : 'Download Gemini Nano (~1.7 GB)'}
            </button>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
              One-time, opt-in. Downloads from Google to Chrome — never to Citely.
            </span>
          </div>
        )}
        {status.error && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'oklch(0.75 0.18 25)' }}>
            Download failed: {status.error}
          </div>
        )}
      </div>
      {selected && <span className="chip chip-accent">Active</span>}
    </CardShell>
  )
}

function BYOKEngineCard({
  selected,
  settings,
  onSelect,
  onPersist,
  onClearKey,
}: {
  selected: boolean
  settings: UserSettings
  onSelect: () => void
  onPersist: (byok: UserSettings['byok']) => void
  onClearKey: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [provider, setProvider] = useState<'openai' | 'anthropic' | 'google'>(settings.byok?.provider ?? 'openai')
  const [apiKey, setApiKey] = useState(settings.byok?.apiKey ?? '')

  const save = () => {
    if (!apiKey.trim()) return
    onPersist({ provider, apiKey: apiKey.trim() })
    setEditing(false)
  }

  const display = settings.byok
    ? maskKey(settings.byok.apiKey)
    : 'No API key saved yet'

  return (
    <CardShell selected={selected} onClick={onSelect}>
      <Radio selected={selected} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>BYOK — OpenAI, Anthropic, Google</div>
        <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 2 }}>
          Paste an API key to use a frontier model instead.
        </div>

        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {(['openai', 'anthropic', 'google'] as const).map((p) => {
            const activeProvider = settings.byok?.provider ?? (editing ? provider : null)
            const isActive = activeProvider === p
            return (
              <div
                key={p}
                onClick={(e) => {
                  e.stopPropagation()
                  setProvider(p)
                  setEditing(true)
                }}
                style={{
                  padding: '10px 12px',
                  background: 'var(--bg)',
                  border: `1px solid ${isActive ? 'oklch(0.88 0.185 95 / 0.5)' : 'var(--line)'}`,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  color: 'var(--muted-2)',
                  cursor: 'pointer',
                }}
              >
                <span style={{ textTransform: 'capitalize' }}>{p}</span>
                <span style={{ fontSize: 10, color: isActive ? 'oklch(0.78 0.16 155)' : 'var(--muted)' }}>
                  {isActive ? '● Active' : 'Not set'}
                </span>
              </div>
            )
          })}
        </div>

        {editing ? (
          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              background: 'var(--bg)',
              border: '1px solid var(--line)',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Icon name="lock" size={13} color="var(--muted)" />
            <input
              autoFocus
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={`Paste your ${provider} API key…`}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text)',
                fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                fontSize: 12,
              }}
            />
            <button className="btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={save}>
              Save
            </button>
            <button
              className="btn btn-ghost"
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              background: 'var(--bg)',
              border: '1px solid var(--line)',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: 'JetBrains Mono',
              fontSize: 12,
              color: 'var(--muted-2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Icon name="lock" size={13} color="var(--muted)" />
            {display}
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
              <button
                className="btn btn-ghost"
                style={{ padding: '2px 6px', fontSize: 11 }}
                onClick={() => setEditing(true)}
              >
                {settings.byok ? 'Edit' : 'Add key'}
              </button>
              {settings.byok && (
                <button
                  className="btn btn-ghost"
                  style={{ padding: '2px 6px', fontSize: 11 }}
                  onClick={onClearKey}
                >
                  Remove
                </button>
              )}
            </span>
          </div>
        )}
      </div>
      {selected && <span className="chip chip-accent">Active</span>}
    </CardShell>
  )
}

function CardShell({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <div
      onClick={onClick}
      style={{
        background: selected
          ? 'linear-gradient(180deg, oklch(0.88 0.185 95 / 0.05) 0%, var(--bg-2) 100%)'
          : 'var(--bg-2)',
        border: '1px solid ' + (selected ? 'oklch(0.88 0.185 95 / 0.4)' : 'var(--line)'),
        borderRadius: 12,
        padding: 18,
        cursor: 'pointer',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
      }}
    >
      {children}
    </div>
  )
}

function Radio({ selected }: { selected: boolean }) {
  return (
    <div
      style={{
        width: 18,
        height: 18,
        borderRadius: 999,
        border: '2px solid ' + (selected ? 'var(--accent)' : 'var(--line-2)'),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginTop: 2,
      }}
    >
      {selected && <div style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--accent)' }} />}
    </div>
  )
}

function MetaCell({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{k}</div>
      <div style={{ fontSize: 12, color: 'var(--text)', marginTop: 2 }}>{v}</div>
    </div>
  )
}

interface ToggleRowProps {
  label: string
  detail: string
  on: boolean
  onToggle?: () => void
}

function ToggleRow({ label, detail, on, onToggle }: ToggleRowProps) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '14px 0',
        borderTop: '1px solid var(--line)',
        cursor: 'pointer',
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 2 }}>{detail}</div>
      </div>
      <div
        style={{
          width: 40,
          height: 22,
          borderRadius: 999,
          background: on ? 'var(--accent)' : 'var(--surface-2)',
          position: 'relative',
          transition: 'background 120ms',
          border: '1px solid ' + (on ? 'oklch(0.88 0.185 95)' : 'var(--line-2)'),
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 2,
            left: on ? 20 : 2,
            width: 16,
            height: 16,
            borderRadius: 999,
            background: on ? 'oklch(0.18 0.05 90)' : 'var(--muted-2)',
            transition: 'left 140ms',
          }}
        />
      </div>
    </div>
  )
}

export function maskKey(key: string): string {
  if (!key) return ''
  const trimmed = key.trim()
  if (trimmed.length <= 8) return '••••••••'
  const head = trimmed.slice(0, 7)
  const tail = trimmed.slice(-4)
  return `${head}${'•'.repeat(Math.min(24, trimmed.length - 11))}${tail}`
}
