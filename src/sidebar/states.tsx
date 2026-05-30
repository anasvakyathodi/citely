import { useState } from 'react'
import { Icon } from '../primitives/Icon'
import { ScoreRing } from '../primitives/ScoreRing'
import { SubScoreRow, SectionLabel } from '../primitives/SubScoreRow'
import { SUBSCORE_META, scoreColor } from '../primitives/score'
import { SidebarHeader, URLStrip, SidebarFooter } from './SidebarShell'
import { TopFixes } from './TopFixes'
import { SubScoreDetailPanel } from './SubScoreDetailPanel'
import { UpgradeModal } from '../upgrade/UpgradeModal'
import type { AuditResult, PipelineStep, SubScore } from '../lib/types'
import type { SubScoreId } from '../primitives/score'

interface ResultsProps {
  result: AuditResult
  onRerun?: () => void
  onClose?: () => void
  onOpenReport?: () => void
  onExport?: () => void
  onSettings?: () => void
  exportLabel?: string
  exportIcon?: 'download' | 'check'
}

export function SidebarResults({
  result,
  onRerun,
  onClose,
  onOpenReport,
  onExport,
  onSettings,
  exportLabel,
  exportIcon,
}: ResultsProps) {
  const [expanded, setExpanded] = useState<SubScoreId | null>(null)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const potentialGain = result.fixes.reduce((acc, f) => acc + f.impact, 0)

  const toggleExpanded = (id: SubScoreId) => setExpanded((prev) => (prev === id ? null : id))

  return (
    <div className="sidebar">
      <SidebarHeader onRerun={onRerun} onClose={onClose} />
      <URLStrip url={result.meta.url} timestamp={`audited ${formatAge(result.meta.capturedAt)}`} />
      <div className="scroll" style={{ flex: 1, paddingBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '8px 18px 18px' }}>
          <ScoreRing value={result.composite} size={108} thickness={10} showLabel={false} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                marginBottom: 4,
              }}
            >
              AI-Ready Score
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)', letterSpacing: '-0.01em' }}>
              {labelFor(result.composite)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 4, lineHeight: 1.5 }}>
              {potentialGain > 0
                ? `${result.fixes.length} fix${result.fixes.length === 1 ? '' : 'es'} below could push you to ${Math.min(100, result.composite + potentialGain)}.`
                : 'No major issues flagged for this page.'}
            </div>
          </div>
        </div>

        <SectionLabel
          right={
            <span
              style={{
                fontSize: 10,
                color: 'var(--muted)',
                textTransform: 'none',
                letterSpacing: 0,
                fontWeight: 400,
              }}
            >
              5 categories
            </span>
          }
        >
          Breakdown
        </SectionLabel>

        {result.subscores.map((s, i) => {
          const meta = SUBSCORE_META[s.id]
          const isExpanded = expanded === s.id
          return (
            <SubScoreRow
              key={s.id}
              i={i}
              areaId={s.id}
              icon={meta.icon}
              label={meta.label}
              value={s.value}
              weight={s.weight}
              locked={s.locked}
              expanded={isExpanded}
              onClick={() => {
                if (s.locked) {
                  setUpgradeOpen(true)
                  return
                }
                toggleExpanded(s.id)
              }}
            >
              {isExpanded && (
                <SubScoreDetailPanel subscore={s} targetKeyword={result.meta.targetKeyword} />
              )}
            </SubScoreRow>
          )
        })}

        {result.fixes.length > 0 && (
          <>
            <SectionLabel
              right={
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--accent)',
                    textTransform: 'none',
                    letterSpacing: 0,
                    fontWeight: 500,
                  }}
                >
                  +{potentialGain} potential
                </span>
              }
            >
              Top fixes · {result.fixes.length}
            </SectionLabel>
            <TopFixes items={result.fixes} onFocusArea={(id) => setExpanded(id)} />
          </>
        )}
      </div>
      <SidebarFooter
        onOpenReport={onOpenReport}
        onExport={onExport}
        onSettings={onSettings}
        exportLabel={exportLabel}
        exportIcon={exportIcon}
      />
      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}

interface AuditingProps {
  url: string
  pipeline?: PipelineStep[]
}

const DEFAULT_PIPELINE: PipelineStep[] = [
  { label: 'Fetching raw HTML', done: true },
  { label: 'Comparing to rendered DOM', done: true },
  { label: 'Parsing JSON-LD schemas', active: true },
  { label: 'Scoring with local Gemini Nano', pending: true },
  { label: 'Synthesizing top fixes', pending: true },
]

export function SidebarAuditing({ url, pipeline = DEFAULT_PIPELINE }: AuditingProps) {
  return (
    <div className="sidebar">
      <SidebarHeader />
      <URLStrip url={url} timestamp="auditing now…" />
      <div className="scroll" style={{ flex: 1 }}>
        <div style={{ padding: '8px 18px 24px', display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ position: 'relative', width: 108, height: 108 }}>
            <svg width="108" height="108" viewBox="0 0 108 108" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="54" cy="54" r="49" stroke="var(--surface-2)" strokeWidth="10" fill="none" />
              <circle
                cx="54"
                cy="54"
                r="49"
                stroke="var(--accent)"
                strokeWidth="10"
                fill="none"
                strokeLinecap="round"
                strokeDasharray="80 308"
                style={{ animation: 'spin 1.4s linear infinite', transformOrigin: 'center' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--muted-2)',
                fontSize: 11,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}
            >
              Analyzing
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div className="skeleton" style={{ height: 14, width: '65%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 11, width: '92%', marginBottom: 6 }} />
            <div className="skeleton" style={{ height: 11, width: '78%' }} />
          </div>
        </div>

        <SectionLabel>Pipeline</SectionLabel>
        <div style={{ padding: '6px 18px 14px' }}>
          {pipeline.map((s, i) => (
            <div
              key={i}
              className="ct-fade-up"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '8px 0',
                animationDelay: `${200 + i * 120}ms`,
              }}
            >
              <div
                className={s.active ? 'ct-pipeline-dot' : ''}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: s.done
                    ? 'oklch(0.78 0.16 155 / 0.18)'
                    : s.active
                      ? 'var(--accent-glow)'
                      : 'var(--surface)',
                  color: s.done ? 'oklch(0.78 0.16 155)' : s.active ? 'var(--accent)' : 'var(--muted)',
                  border: `1px solid ${s.active ? 'oklch(0.88 0.185 95 / 0.5)' : 'var(--line)'}`,
                  flexShrink: 0,
                }}
              >
                {s.done ? (
                  <Icon name="check" size={11} />
                ) : s.active ? (
                  <div style={{ width: 6, height: 6, borderRadius: 999, background: 'currentColor' }} />
                ) : null}
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: s.active ? 500 : 400,
                  color: s.done ? 'var(--muted-2)' : s.active ? 'var(--text)' : 'var(--muted)',
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>

        <SectionLabel>Breakdown</SectionLabel>
        <div style={{ padding: '4px 18px 0' }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '14px 0',
                borderTop: i === 1 ? 'none' : '1px solid var(--line)',
              }}
            >
              <div className="skeleton" style={{ width: 32, height: 32, borderRadius: 8 }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ height: 11, width: '60%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 6, width: '100%' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <SidebarFooter />
    </div>
  )
}

// Backwards-compatible aliases — interactive expansion now lives inside SidebarResults.
export const SidebarExpanded = SidebarResults
export const SidebarPremiumLocked = SidebarResults

interface PartialProps {
  url: string
  composite: number
  downloadProgress: number
}

export function SidebarPartial({ url, composite, downloadProgress }: PartialProps) {
  return (
    <div className="sidebar">
      <SidebarHeader />
      <URLStrip url={url} timestamp="partial audit · 3s ago" />

      <div
        style={{
          margin: '4px 14px 14px',
          padding: '10px 12px',
          background:
            'linear-gradient(180deg, oklch(0.88 0.185 95 / 0.10) 0%, oklch(0.88 0.185 95 / 0.04) 100%)',
          border: '1px solid oklch(0.88 0.185 95 / 0.3)',
          borderRadius: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Icon name="download" size={13} color="var(--accent)" />
          <span style={{ fontSize: 12, fontWeight: 600 }}>Gemini Nano · downloading</span>
          <span className="tabular" style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted-2)' }}>
            {downloadProgress}% · {((1.7 * downloadProgress) / 100).toFixed(2)} GB / 1.7 GB
          </span>
        </div>
        <div style={{ height: 4, background: 'oklch(0.20 0.012 250)', borderRadius: 999, overflow: 'hidden' }}>
          <div
            className="ct-bar"
            style={{
              height: '100%',
              width: `${downloadProgress}%`,
              background: 'oklch(0.88 0.185 95)',
              transformOrigin: 'left',
            }}
          />
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted-2)', marginTop: 6, lineHeight: 1.5 }}>
          You can use Citely now. AI sub-scores will fill in when the model is ready.
        </div>
      </div>

      <div className="scroll" style={{ flex: 1, paddingBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '0 18px 14px' }}>
          <ScoreRing value={composite} size={108} thickness={10} showLabel={false} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                marginBottom: 4,
              }}
            >
              Partial AI-Ready Score
            </div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{labelFor(composite)}</div>
            <div style={{ fontSize: 11, color: 'var(--muted-2)', marginTop: 4, lineHeight: 1.5 }}>
              Includes <span style={{ color: 'var(--text)' }}>3 of 5</span> sub-scores. AI-powered checks
              unlock at 100%.
            </div>
          </div>
        </div>

        <SectionLabel>Breakdown</SectionLabel>
        <SubScoreRow i={0} areaId="ssr" icon="server" label="Server-side visibility" value={88} weight={25} />
        <SubScoreRow
          i={1}
          areaId="schema"
          icon="braces"
          label="Structured data quality"
          value={42}
          weight={25}
        />
        {[
          { id: 'answer', icon: 'list-check' as const, label: 'Answer-first structure', weight: 20 },
          { id: 'density', icon: 'gauge' as const, label: 'Information density', weight: 15 },
        ].map((r) => (
          <div key={r.id} style={{ borderTop: '1px solid var(--line)', padding: '14px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--muted)',
                  flexShrink: 0,
                  opacity: 0.6,
                }}
              >
                <Icon name={r.icon} size={16} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--muted-2)' }}>{r.label}</span>
                  <span className="tabular" style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {r.weight}%
                  </span>
                  <span
                    style={{
                      marginLeft: 'auto',
                      fontSize: 11,
                      color: 'var(--accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <span
                      className="ct-pipeline-dot"
                      style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--accent)' }}
                    />
                    waiting for model
                  </span>
                </div>
                <div className="ct-skel" style={{ height: 6, borderRadius: 999 }} />
              </div>
            </div>
          </div>
        ))}
        <SubScoreRow
          i={4}
          areaId="citation"
          icon="quote"
          label="Citation likelihood"
          value={0}
          weight={15}
          locked
        />
      </div>
      <SidebarFooter />
    </div>
  )
}

interface NotAuditableProps {
  url: string
  recents?: { url: string; score: number }[]
  onTrySample?: () => void
}

export function SidebarNotAuditable({ url, recents = [], onTrySample }: NotAuditableProps) {
  return (
    <div className="sidebar">
      <SidebarHeader />
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 40,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--muted)',
            marginBottom: 18,
          }}
        >
          <Icon name="shield" size={28} />
        </div>
        <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 8, letterSpacing: '-0.01em' }}>
          Not auditable
        </div>
        <div style={{ fontSize: 13, color: 'var(--muted-2)', lineHeight: 1.6, maxWidth: 280 }}>
          Citely can't run on{' '}
          <span className="mono" style={{ color: 'var(--accent)' }}>
            chrome://
          </span>
          ,{' '}
          <span className="mono" style={{ color: 'var(--accent)' }}>
            file://
          </span>
          , or extension pages. Open a regular website and try again. (<span className="mono">{url}</span>)
        </div>
        <button
          className="btn"
          style={{ marginTop: 22 }}
          onClick={
            onTrySample ??
            (() => chrome.tabs?.create?.({ url: 'https://en.wikipedia.org/wiki/Product-led_growth' }))
          }
        >
          <Icon name="external" size={13} /> Try a sample page
        </button>
        {recents.length > 0 && (
          <div
            style={{
              marginTop: 32,
              padding: 14,
              width: '100%',
              border: '1px solid var(--line)',
              borderRadius: 12,
              background: 'var(--bg-2)',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                fontSize: 11,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                marginBottom: 8,
              }}
            >
              Recent audits
            </div>
            {recents.map((a) => (
              <div
                key={a.url}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 0',
                  borderTop: '1px solid var(--line)',
                }}
              >
                <span
                  className="mono"
                  style={{
                    fontSize: 12,
                    color: 'var(--muted-2)',
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {a.url}
                </span>
                <span
                  className="tabular"
                  style={{ fontSize: 13, fontWeight: 600, color: scoreColor(a.score) }}
                >
                  {a.score}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <SidebarFooter />
    </div>
  )
}

function labelFor(score: number) {
  if (score >= 70) return 'Strong visibility'
  if (score >= 40) return 'Needs work'
  return 'Poor visibility'
}

function formatAge(timestamp: number) {
  const delta = Math.max(0, Date.now() - timestamp)
  const seconds = Math.round(delta / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  return `${hours}h ago`
}

// Silence "unused import" warnings for the type used in callbacks above.
export type { SubScore }
