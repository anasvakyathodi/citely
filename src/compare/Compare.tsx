import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../primitives/Icon'
import { CitelyWordmark } from '../primitives/Brand'
import { ScoreRing } from '../primitives/ScoreRing'
import { scoreColor, SUBSCORE_META, type SubScoreId } from '../primitives/score'
import { readHistory, subscribeHistory } from '../lib/history'
import type { AuditResult, FixItem, SubScore } from '../lib/types'

interface PairOption {
  audit: AuditResult
  label: string
}

const SUB_ORDER: SubScoreId[] = ['ssr', 'schema', 'answer', 'density', 'citation']

export function Compare() {
  const [history, setHistory] = useState<AuditResult[]>([])
  const [primaryUrl, setPrimaryUrl] = useState<string>('')
  const [competitorUrl, setCompetitorUrl] = useState<string>('')

  useEffect(() => {
    let cancelled = false
    readHistory().then((list) => {
      if (cancelled) return
      setHistory(list)
      setPrimaryUrl(list[0]?.meta.url ?? '')
      setCompetitorUrl(list[1]?.meta.url ?? '')
    })
    const unsub = subscribeHistory((list) => !cancelled && setHistory(list))
    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  const options = useMemo<PairOption[]>(
    () => history.map((a) => ({ audit: a, label: a.meta.url })),
    [history],
  )

  const primary = options.find((o) => o.audit.meta.url === primaryUrl)?.audit
  const competitor = options.find((o) => o.audit.meta.url === competitorUrl)?.audit

  if (history.length < 2) {
    return <EmptyCompare history={history} />
  }
  if (!primary || !competitor || primary.meta.url === competitor.meta.url) {
    return (
      <Shell
        history={history}
        primaryUrl={primaryUrl}
        competitorUrl={competitorUrl}
        onPrimaryChange={setPrimaryUrl}
        onCompetitorChange={setCompetitorUrl}
      >
        <div style={{ padding: 48, fontSize: 14, color: 'var(--muted-2)' }}>
          Pick two different audits to compare them.
        </div>
      </Shell>
    )
  }

  const winner = competitor.composite > primary.composite ? competitor : primary
  const loser = winner === competitor ? primary : competitor

  return (
    <Shell
      history={history}
      primaryUrl={primaryUrl}
      competitorUrl={competitorUrl}
      onPrimaryChange={setPrimaryUrl}
      onCompetitorChange={setCompetitorUrl}
    >
      <VerdictHeader winner={winner} loser={loser} primary={primary} competitor={competitor} />

      <div style={{ padding: '28px 32px 32px', display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 24 }}>
        <DeltasCard primary={primary} competitor={competitor} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <WhatToCopyCard primary={primary} competitor={competitor} />
          <ProjectionCard primary={primary} competitor={competitor} />
        </div>
      </div>
    </Shell>
  )
}

interface ShellProps {
  history: AuditResult[]
  primaryUrl: string
  competitorUrl: string
  onPrimaryChange: (url: string) => void
  onCompetitorChange: (url: string) => void
  children: React.ReactNode
}

function Shell({ history, primaryUrl, competitorUrl, onPrimaryChange, onCompetitorChange, children }: ShellProps) {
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
      <header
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
        <span className="chip">
          <Icon name="compare" size={11} /> Comparison
        </span>
        <PickerSelect
          label="Your page"
          value={primaryUrl}
          options={history}
          onChange={onPrimaryChange}
        />
        <Icon name="arrow-right" size={13} color="var(--muted)" />
        <PickerSelect
          label="Competitor"
          value={competitorUrl}
          options={history}
          onChange={onCompetitorChange}
        />
        <div style={{ flex: 1 }} />
        <button
          className="btn btn-ghost"
          onClick={() => (window.location.href = chrome.runtime.getURL('src/report/index.html'))}
        >
          <Icon name="external" size={13} /> Back to report
        </button>
      </header>
      {children}
    </div>
  )
}

function PickerSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: AuditResult[]
  onChange: (url: string) => void
}) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted-2)' }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mono"
        style={{
          background: 'var(--surface)',
          color: 'var(--text)',
          border: '1px solid var(--line)',
          borderRadius: 6,
          padding: '4px 8px',
          fontSize: 12,
          maxWidth: 260,
        }}
      >
        {options.map((o) => (
          <option key={o.meta.url + o.meta.capturedAt} value={o.meta.url}>
            {o.meta.url}
          </option>
        ))}
      </select>
    </label>
  )
}

function VerdictHeader({
  primary,
  competitor,
  winner,
  loser,
}: {
  primary: AuditResult
  competitor: AuditResult
  winner: AuditResult
  loser: AuditResult
}) {
  const delta = winner.composite - loser.composite
  const competitorWins = winner === competitor
  const winnerLabel = competitorWins ? hostnameOf(competitor) : hostnameOf(primary)
  const subScoreWins = SUB_ORDER.filter((id) => {
    const wScore = winner.subscores.find((s) => s.id === id)
    const lScore = loser.subscores.find((s) => s.id === id)
    if (!wScore || !lScore || wScore.locked || lScore.locked) return false
    return wScore.value > lScore.value
  }).length
  const totalCompared = SUB_ORDER.filter((id) => {
    const a = primary.subscores.find((s) => s.id === id)
    const b = competitor.subscores.find((s) => s.id === id)
    return a && b && !a.locked && !b.locked
  }).length
  return (
    <div
      style={{
        padding: '32px 32px 24px',
        background: 'linear-gradient(180deg, var(--bg) 0%, oklch(0.18 0.012 250) 100%)',
        borderBottom: '1px solid var(--line)',
      }}
    >
      <div
        style={{
          fontSize: 11,
          color: 'var(--muted)',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          marginBottom: 12,
        }}
      >
        Verdict · {primary.meta.targetKeyword ? `for "${primary.meta.targetKeyword}"` : 'side-by-side'}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', alignItems: 'center', gap: 28 }}>
        <CompareHero data={primary} label="Your page" side="left" winner={!competitorWins} />
        <div style={{ textAlign: 'center' }}>
          {delta === 0 ? (
            <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.15, marginBottom: 12 }}>
              Both pages tie at <span className="tabular">{primary.composite}</span>.
            </div>
          ) : (
            <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.15, marginBottom: 12 }}>
              AI is{' '}
              <span
                style={{
                  background: 'linear-gradient(180deg, transparent 60%, oklch(0.88 0.185 95 / 0.5) 60%)',
                  padding: '0 4px',
                }}
              >
                {Math.round((winner.composite / (winner.composite + loser.composite)) * 100)}% more likely
              </span>
              <br />
              to cite {winnerLabel}
            </div>
          )}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 16px',
              background: 'var(--bg-2)',
              border: '1px solid var(--line)',
              borderRadius: 999,
              fontSize: 12,
              color: 'var(--muted-2)',
            }}
          >
            <span>
              {winnerLabel} wins on{' '}
              <span className="tabular" style={{ color: 'var(--text)', fontWeight: 600 }}>
                {subScoreWins} of {totalCompared}
              </span>{' '}
              sub-scores
            </span>
            <span style={{ width: 1, height: 14, background: 'var(--line)' }} />
            <span className="tabular" style={{ color: scoreColor(winner.composite), fontWeight: 600 }}>
              {delta >= 0 ? '+' : ''}{delta} composite
            </span>
          </div>
        </div>
        <CompareHero data={competitor} label="Competitor" side="right" winner={competitorWins} />
      </div>
    </div>
  )
}

function CompareHero({
  data,
  label,
  side,
  winner,
}: {
  data: AuditResult
  label: string
  side: 'left' | 'right'
  winner?: boolean
}) {
  const accent = scoreColor(data.composite)
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: side === 'right' ? 'row-reverse' : 'row',
        alignItems: 'center',
        gap: 18,
        textAlign: side === 'right' ? 'right' : 'left',
      }}
    >
      <div style={{ position: 'relative' }}>
        <ScoreRing value={data.composite} size={104} thickness={10} showLabel={false} />
        {winner && (
          <div
            style={{
              position: 'absolute',
              bottom: -6,
              [side === 'right' ? 'left' : 'right']: -6,
              width: 26,
              height: 26,
              borderRadius: 999,
              background: 'oklch(0.78 0.16 155)',
              border: '3px solid var(--bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'oklch(0.12 0.05 155)',
            }}
          >
            <Icon name="check" size={13} strokeWidth={2.5} />
          </div>
        )}
      </div>
      <div>
        <div
          style={{
            fontSize: 11,
            color: 'var(--muted)',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            marginBottom: 4,
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: 18, fontWeight: 600, color: accent, letterSpacing: '-0.01em', marginBottom: 4 }}>
          {data.composite >= 70 ? 'Strong' : data.composite >= 40 ? 'Needs work' : 'Poor'} visibility
        </div>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: 'var(--muted-2)',
            maxWidth: 260,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {data.meta.url}
        </div>
      </div>
    </div>
  )
}

function DeltasCard({ primary, competitor }: { primary: AuditResult; competitor: AuditResult }) {
  return (
    <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 16, padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>Sub-score deltas</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 11, color: 'var(--muted-2)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: 'oklch(0.62 0.015 250)' }} />
            Your page
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--accent)' }} />
            Competitor
          </span>
        </div>
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', marginBottom: 18 }}>
        Both tracks overlaid on the same axis. Where the accent bar extends past yours is the gap to close.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {SUB_ORDER.map((id) => {
          const a = primary.subscores.find((s) => s.id === id)
          const b = competitor.subscores.find((s) => s.id === id)
          if (!a || !b) return null
          const av = a.value
          const bv = b.value
          const delta = bv - av
          const locked = a.locked || b.locked
          const meta = SUBSCORE_META[id]
          return (
            <div key={id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{meta.label}</span>
                <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                  {a.weight}%
                </span>
                <div style={{ flex: 1 }} />
                {locked ? (
                  <span className="chip" style={{ padding: '2px 6px', fontSize: 10 }}>
                    <Icon name="lock" size={10} /> Premium
                  </span>
                ) : (
                  <>
                    <span className="tabular" style={{ fontSize: 12, color: 'var(--muted)', minWidth: 28, textAlign: 'right' }}>
                      {av}
                    </span>
                    <Icon name="arrow-right" size={11} color="var(--muted)" />
                    <span
                      className="tabular"
                      style={{ fontSize: 13, fontWeight: 600, color: scoreColor(bv), minWidth: 28, textAlign: 'right' }}
                    >
                      {bv}
                    </span>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: delta >= 0 ? 'oklch(0.78 0.16 155 / 0.15)' : 'oklch(0.72 0.18 25 / 0.15)',
                        color: delta >= 0 ? 'oklch(0.78 0.16 155)' : 'oklch(0.78 0.18 25)',
                        minWidth: 40,
                        textAlign: 'center',
                      }}
                    >
                      {delta > 0 ? '+' : ''}
                      {delta}
                    </span>
                  </>
                )}
              </div>
              <div style={{ position: 'relative', height: 14, background: 'var(--surface)', borderRadius: 999, overflow: 'hidden' }}>
                {locked ? (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: `repeating-linear-gradient(45deg,
                        oklch(0.30 0.012 250) 0,
                        oklch(0.30 0.012 250) 4px,
                        oklch(0.22 0.012 250) 4px,
                        oklch(0.22 0.012 250) 8px)`,
                    }}
                  />
                ) : (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        height: '100%',
                        width: `${av}%`,
                        background: 'oklch(0.62 0.015 250)',
                        opacity: 0.55,
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        height: '100%',
                        width: `${bv}%`,
                        background: 'linear-gradient(90deg, oklch(0.88 0.185 95 / 0.3) 0%, oklch(0.88 0.185 95) 100%)',
                        borderRight: '2px solid oklch(0.88 0.185 95)',
                      }}
                    />
                    {delta > 0 && (
                      <div
                        style={{
                          position: 'absolute',
                          left: `${av}%`,
                          width: `${delta}%`,
                          top: 0,
                          height: '100%',
                          background:
                            'repeating-linear-gradient(45deg, transparent 0, transparent 3px, oklch(0.88 0.185 95 / 0.25) 3px, oklch(0.88 0.185 95 / 0.25) 6px)',
                        }}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WhatToCopyCard({ primary, competitor }: { primary: AuditResult; competitor: AuditResult }) {
  const merged = mergeFixesForGap(primary, competitor)
  const competitorHost = hostnameOf(competitor)
  return (
    <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 16, padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
        <Icon name="sparkle" size={15} color="var(--accent)" />
        <div style={{ fontSize: 15, fontWeight: 600 }}>What to copy from {competitorHost}</div>
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', marginBottom: 18, lineHeight: 1.6 }}>
        Sub-scores where the competitor outperforms you — ordered by how much they'd close the gap.
      </div>

      {merged.length === 0 ? (
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>You're matching or beating the competitor on every sub-score.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {merged.map((f, i) => {
            const c = SUBSCORE_META[f.areaId].color
            return (
              <div
                key={i}
                className="ct-lift"
                style={{
                  padding: '12px 14px',
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  borderLeft: `3px solid ${c}`,
                  borderRadius: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      fontFamily: 'JetBrains Mono',
                      color: 'var(--muted)',
                      width: 18,
                    }}
                  >
                    {(i + 1).toString().padStart(2, '0')}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 500, flex: 1 }}>{f.title}</span>
                  <span
                    className="chip"
                    style={{
                      background: 'var(--accent-glow)',
                      borderColor: 'oklch(0.88 0.185 95 / 0.3)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Icon name="arrow-up" size={10} /> +{f.impact}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted-2)', marginLeft: 28, lineHeight: 1.5 }}>
                  {f.detail}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ProjectionCard({ primary, competitor }: { primary: AuditResult; competitor: AuditResult }) {
  const merged = mergeFixesForGap(primary, competitor)
  const totalImpact = merged.reduce((acc, f) => acc + f.impact, 0)
  const projected = Math.min(100, primary.composite + totalImpact)
  if (merged.length === 0) {
    return (
      <div
        style={{
          background: 'linear-gradient(180deg, oklch(0.78 0.16 155 / 0.10) 0%, var(--bg-2) 60%)',
          border: '1px solid oklch(0.78 0.16 155 / 0.3)',
          borderRadius: 16,
          padding: 20,
        }}
      >
        <div style={{ fontSize: 13, color: 'var(--muted-2)' }}>
          You're already beating the competitor on every sub-score we can measure.
        </div>
      </div>
    )
  }
  return (
    <div
      style={{
        background: 'linear-gradient(180deg, var(--accent-glow) 0%, var(--bg-2) 60%)',
        border: '1px solid oklch(0.88 0.185 95 / 0.3)',
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div style={{ fontSize: 12, color: 'var(--muted-2)', marginBottom: 6 }}>
        If you ship all {merged.length} fixes
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span className="tabular" style={{ fontSize: 14, color: 'var(--muted-2)' }}>
          {primary.composite}
        </span>
        <Icon name="arrow-right" size={12} color="var(--muted)" />
        <span
          className="tabular"
          style={{
            fontSize: 36,
            fontWeight: 600,
            color: 'var(--accent)',
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          {projected}
        </span>
        <span style={{ fontSize: 12, color: 'var(--muted-2)' }}>projected</span>
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 6, lineHeight: 1.5 }}>
        Composite score after closing every sub-score gap with the competitor. Citation tracking shows real impact.
      </div>
    </div>
  )
}

function EmptyCompare({ history }: { history: AuditResult[] }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg)',
        color: 'var(--text)',
        fontFamily: "'Geist', 'Inter', sans-serif",
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 48,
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
          color: 'var(--accent)',
          marginBottom: 18,
        }}
      >
        <Icon name="compare" size={28} />
      </div>
      <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', marginBottom: 6 }}>
        Need two audits to compare
      </div>
      <div style={{ fontSize: 14, color: 'var(--muted-2)', maxWidth: 480, lineHeight: 1.5 }}>
        {history.length === 0
          ? 'Run an audit on your page, then on a competitor — they will appear here for side-by-side analysis.'
          : 'You have one audit so far. Open a competitor URL and audit it, then come back here.'}
      </div>
    </div>
  )
}

function hostnameOf(audit: AuditResult): string {
  const url = audit.meta.url
  return url.split('/')[0] || url
}

function mergeFixesForGap(primary: AuditResult, competitor: AuditResult): FixItem[] {
  const result: FixItem[] = []
  const primarySub: Record<SubScoreId, SubScore | undefined> = {} as Record<SubScoreId, SubScore | undefined>
  const compSub: Record<SubScoreId, SubScore | undefined> = {} as Record<SubScoreId, SubScore | undefined>
  for (const s of primary.subscores) primarySub[s.id] = s
  for (const s of competitor.subscores) compSub[s.id] = s
  for (const id of SUB_ORDER) {
    const a = primarySub[id]
    const b = compSub[id]
    if (!a || !b || a.locked || b.locked) continue
    const delta = b.value - a.value
    if (delta <= 0) continue
    const meta = SUBSCORE_META[id]
    const matching = primary.fixes.find((f) => f.areaId === id)
    result.push({
      areaId: id,
      impact: delta,
      title: matching?.title ?? `Catch up on ${meta.label.toLowerCase()}`,
      detail:
        matching?.detail ??
        `Competitor scores ${b.value} vs your ${a.value} on ${meta.label}.`,
    })
  }
  return result.sort((a, b) => b.impact - a.impact)
}
