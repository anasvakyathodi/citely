import { useEffect, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../primitives/Icon'
import { CitelyWordmark } from '../primitives/Brand'
import { ScoreRing } from '../primitives/ScoreRing'
import { scoreColor, SUBSCORE_META, type SubScoreId } from '../primitives/score'
import { formatRelativeTime, readHistory, subscribeHistory } from '../lib/history'
import { UpgradeModal } from '../upgrade/UpgradeModal'
import type { AuditResult, SubScore } from '../lib/types'

export function Report() {
  const [audit, setAudit] = useState<AuditResult | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    readHistory().then((list) => {
      if (cancelled) return
      setAudit(list[0] ?? null)
      setLoaded(true)
    })
    const unsub = subscribeHistory((list) => {
      if (!cancelled) setAudit(list[0] ?? null)
    })
    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  if (!loaded) return null
  if (!audit) return <EmptyReport />

  const fixes = audit.fixes
  const handleRerun = () => {
    chrome.tabs?.query?.({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      if (typeof tabId === 'number') chrome.runtime.sendMessage({ type: 'audit:start', tabId })
    })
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
      <header
        style={{
          height: 56,
          borderBottom: '1px solid var(--line)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          gap: 16,
          background: 'var(--bg)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <CitelyWordmark size={16} />
        <span className="chip">
          <Icon name="cpu" size={11} color="var(--accent)" />{' '}
          <span style={{ color: 'var(--muted-2)' }}>
            {audit.meta.engine === 'byok' ? 'BYOK' : 'Local AI'}
          </span>
        </span>
        <div style={{ flex: 1 }} />
        <button
          className="btn btn-ghost"
          onClick={() => (window.location.href = chrome.runtime.getURL('src/compare/index.html'))}
        >
          <Icon name="compare" size={13} /> Compare to competitor
        </button>
        <button className="btn" onClick={() => window.print()}>
          <Icon name="download" size={13} /> Export PDF
        </button>
        <button className="btn" onClick={() => copyMarkdown(audit)}>
          <Icon name="copy" size={13} /> Copy Markdown
        </button>
        <button className="btn btn-primary" onClick={() => setUpgradeOpen(true)}>
          <Icon name="sparkle" size={13} /> Premium
        </button>
      </header>

      <div style={{ padding: '28px 32px 18px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Icon name="external" size={13} color="var(--muted)" />
          <span className="mono" style={{ fontSize: 12, color: 'var(--muted-2)' }}>
            {audit.meta.url}
          </span>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            · audited {formatRelativeTime(audit.meta.capturedAt)} · {audit.meta.language.toUpperCase()}
          </span>
          <span style={{ flex: 1 }} />
          <button className="btn btn-ghost" onClick={handleRerun} style={{ padding: '4px 8px', fontSize: 12 }}>
            <Icon name="refresh" size={12} /> Re-run
          </button>
        </div>
        {audit.meta.title && (
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.1, maxWidth: 760 }}>
            {audit.meta.title}
          </h1>
        )}
      </div>

      <div style={{ padding: '8px 32px 32px 32px', display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24 }}>
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 80, alignSelf: 'start' }}>
          <ScoreCard audit={audit} />
          <CompareCard />
          <MetadataCard audit={audit} />
        </aside>

        <main style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {audit.subscores
            .filter((s) => s.id !== 'citation')
            .map((s) => (
              <DetailRenderer key={s.id} subscore={s} />
            ))}
          {fixes.length > 0 && <FixesCard fixes={fixes} />}
          {audit.subscores.find((s) => s.id === 'citation') && (
            <CitationCard onUpgrade={() => setUpgradeOpen(true)} />
          )}
        </main>
      </div>
      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}

function ScoreCard({ audit }: { audit: AuditResult }) {
  const potential = audit.fixes.reduce((acc, f) => acc + f.impact, 0)
  return (
    <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 16, padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <ScoreRing value={audit.composite} size={120} thickness={11} showLabel={false} />
        <div>
          <div
            style={{
              fontSize: 10,
              color: 'var(--muted)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            AI-Ready Score
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 600,
              color: scoreColor(audit.composite),
              letterSpacing: '-0.02em',
            }}
          >
            {audit.composite >= 70 ? 'Strong visibility' : audit.composite >= 40 ? 'Needs work' : 'Poor visibility'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 4 }}>
            {potential > 0 ? `+${potential} potential from fixes` : 'No additional fixes flagged'}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 22, display: 'grid', gap: 12 }}>
        {audit.subscores.map((s) => {
          const meta = SUBSCORE_META[s.id]
          return (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon name={meta.icon} size={13} color="var(--muted)" />
              <span style={{ fontSize: 12, flex: 1 }}>{meta.label}</span>
              <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                {s.weight}%
              </span>
              <div style={{ width: 80, height: 5, background: 'var(--surface-2)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${s.locked ? 0 : s.value}%`,
                    background: s.locked ? 'var(--muted)' : scoreColor(s.value),
                  }}
                />
              </div>
              <span
                className="tabular"
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  width: 30,
                  textAlign: 'right',
                  color: s.locked ? 'var(--muted)' : scoreColor(s.value),
                }}
              >
                {s.locked ? <Icon name="lock" size={11} /> : s.value}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CompareCard() {
  return (
    <div
      style={{
        background: 'linear-gradient(180deg, var(--bg-2) 0%, oklch(0.18 0.013 250) 100%)',
        border: '1px solid var(--line)',
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <Icon name="compare" size={15} color="var(--accent)" />
        <div style={{ fontSize: 14, fontWeight: 600 }}>Compare to a competitor</div>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55 }}>
        Audit a second URL and see, side-by-side, why one page is more likely to be cited.
      </p>
      <button
        className="btn btn-primary"
        style={{ width: '100%', marginTop: 14 }}
        onClick={() => (window.location.href = chrome.runtime.getURL('src/compare/index.html'))}
      >
        <Icon name="arrow-right" size={13} /> Open comparison
      </button>
    </div>
  )
}

function MetadataCard({ audit }: { audit: AuditResult }) {
  return (
    <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 16, padding: 18, fontSize: 12 }}>
      <div
        style={{
          fontSize: 10,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--muted)',
          fontWeight: 600,
          marginBottom: 12,
        }}
      >
        Audit metadata
      </div>
      {(
        [
          ['Target keyword', audit.meta.targetKeyword || '—'],
          ['Detected lang', audit.meta.language.toUpperCase()],
          ['Word count', audit.meta.wordCount.toLocaleString()],
          ['Schemas found', `${audit.meta.schemasFound}`],
          ['Audit duration', `${(audit.meta.durationMs / 1000).toFixed(1)}s`],
          ['Engine', audit.meta.engine === 'byok' ? 'BYOK provider' : 'Gemini Nano (on-device)'],
        ] as const
      ).map(([k, v]) => (
        <div key={k} style={{ display: 'flex', padding: '7px 0', borderTop: '1px solid var(--line)' }}>
          <span style={{ flex: 1, color: 'var(--muted)' }}>{k}</span>
          <span className="mono" style={{ color: 'var(--text)' }}>
            {v}
          </span>
        </div>
      ))}
    </div>
  )
}

function DetailRenderer({ subscore }: { subscore: SubScore }) {
  const meta = SUBSCORE_META[subscore.id]
  const subtitle = SUBTITLE_BY_ID[subscore.id]
  return (
    <DetailCard icon={meta.icon} title={meta.label} score={subscore.value} subtitle={subtitle}>
      {renderDetail(subscore)}
    </DetailCard>
  )
}

const SUBTITLE_BY_ID: Record<SubScoreId, string> = {
  ssr: 'What AI crawlers see vs. what your users see',
  schema: 'JSON-LD blocks LLMs use as a feed for citations',
  answer: 'How close declarative answers sit to your headings',
  density: 'Concrete facts and numbers vs. fluff and marketing language',
  citation: 'Live citation data from AI engines',
}

function renderDetail(subscore: SubScore): ReactNode {
  const detail = subscore.detail
  if (!detail) {
    return <div style={{ fontSize: 12, color: 'var(--muted-2)' }}>No detail captured for this sub-score.</div>
  }
  if (detail.kind === 'ssr') {
    return <SSRDetail detail={detail} />
  }
  if (detail.kind === 'schema') {
    return <SchemaDetail detail={detail} />
  }
  if (detail.kind === 'answer') {
    return <AnswerDetail detail={detail} />
  }
  if (detail.kind === 'density') {
    return <DensityDetail detail={detail} />
  }
  return null
}

function SSRDetail({
  detail,
}: {
  detail: Extract<NonNullable<SubScore['detail']>, { kind: 'ssr' }>
}) {
  const ratio = detail.renderedCharCount > 0 ? detail.rawCharCount / detail.renderedCharCount : 1
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div>
          <div style={diffHeadingStyle('oklch(0.72 0.18 25)')}>
            <span style={diffDotStyle('oklch(0.72 0.18 25)')} />
            Raw HTML ({detail.rawCharCount.toLocaleString()} chars)
          </div>
          <div className="code">{detail.rawHtmlSnippet || '— no raw HTML captured —'}</div>
        </div>
        <div>
          <div style={diffHeadingStyle('oklch(0.78 0.16 155)')}>
            <span style={diffDotStyle('oklch(0.78 0.16 155)')} />
            Rendered DOM ({detail.renderedCharCount.toLocaleString()} chars)
          </div>
          <div className="code">{detail.renderedSnippet || '— no DOM captured —'}</div>
        </div>
      </div>
      <div
        style={{
          marginTop: 14,
          padding: '10px 12px',
          background: ratio > 0.9 ? 'oklch(0.78 0.16 155 / 0.10)' : 'oklch(0.72 0.18 25 / 0.10)',
          border: ratio > 0.9 ? '1px solid oklch(0.78 0.16 155 / 0.3)' : '1px solid oklch(0.72 0.18 25 / 0.3)',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          fontSize: 12,
          lineHeight: 1.5,
        }}
      >
        <Icon
          name={ratio > 0.9 ? 'check' : 'warn'}
          size={14}
          color={ratio > 0.9 ? 'oklch(0.78 0.16 155)' : 'oklch(0.78 0.16 25)'}
          style={{ marginTop: 2, flexShrink: 0 }}
        />
        <span style={{ color: 'var(--muted-2)' }}>
          {ratio > 0.9 ? (
            <>
              <strong style={{ color: 'oklch(0.85 0.14 155)' }}>Crawlers see most of the content.</strong> Raw
              HTML is {Math.round(ratio * 100)}% of the rendered length — AI crawlers will get the same story
              human readers do.
            </>
          ) : (
            <>
              <strong style={{ color: 'oklch(0.85 0.16 25)' }}>
                {detail.missingBlocks} content block{detail.missingBlocks === 1 ? '' : 's'} invisible to crawlers.
              </strong>{' '}
              Raw HTML is only {Math.round(ratio * 100)}% of the rendered length. Pre-render via SSR or static
              markup.
            </>
          )}
        </span>
      </div>
    </>
  )
}

function SchemaDetail({
  detail,
}: {
  detail: Extract<NonNullable<SubScore['detail']>, { kind: 'schema' }>
}) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {detail.detected.map((s) => (
        <div
          key={s.name}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 10px',
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 8,
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: s.status === 'valid' ? 'oklch(0.78 0.16 155)' : 'oklch(0.72 0.18 25)',
            }}
          />
          <span className="mono" style={{ fontSize: 12 }}>
            {s.name}
          </span>
          <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted)' }}>
            {s.status === 'valid' ? 'Valid' : s.note || 'Missing'}
          </span>
        </div>
      ))}
    </div>
  )
}

function AnswerDetail({
  detail,
}: {
  detail: Extract<NonNullable<SubScore['detail']>, { kind: 'answer' }>
}) {
  if (detail.headings.length === 0) {
    return <div style={{ fontSize: 12, color: 'var(--muted-2)' }}>No H1/H2/H3 headings detected on this page.</div>
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {detail.headings.slice(0, 6).map((it, i) => {
        const c =
          it.status === 'pass'
            ? 'oklch(0.78 0.16 155)'
            : it.status === 'fail'
              ? 'oklch(0.72 0.18 25)'
              : 'oklch(0.82 0.155 75)'
        return (
          <div
            key={i}
            style={{
              padding: '12px 14px',
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderLeft: `3px solid ${c}`,
              borderRadius: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: c, fontWeight: 600, letterSpacing: '0.05em' }}>
                H2
              </span>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{it.h}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted)' }}>
                <span className="tabular">{it.words}</span>w to answer
              </span>
            </div>
            <div
              style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55, fontStyle: 'italic', marginBottom: 6 }}
            >
              {it.excerpt}
            </div>
            <div style={{ fontSize: 11, color: c, fontWeight: 500 }}>{it.note}</div>
          </div>
        )
      })}
    </div>
  )
}

function DensityDetail({
  detail,
}: {
  detail: Extract<NonNullable<SubScore['detail']>, { kind: 'density' }>
}) {
  return (
    <>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', marginBottom: 12 }}>
        Factual / declarative sentence ratio:{' '}
        <strong style={{ color: 'var(--text)' }}>{Math.round(detail.ratio * 100)}%</strong>
      </div>
      {detail.flagged.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>No promotional fluff flagged. Keep at it.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {detail.flagged.map((s, i) => (
            <div
              key={i}
              style={{
                padding: '10px 12px',
                background: 'oklch(0.82 0.155 75 / 0.10)',
                border: '1px solid oklch(0.82 0.155 75 / 0.3)',
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--muted-2)',
                lineHeight: 1.55,
              }}
            >
              "{s.slice(0, 200)}{s.length > 200 ? '…' : ''}"
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function CitationCard({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <DetailCard icon="quote" title="Citation likelihood" score={0} locked subtitle={SUBTITLE_BY_ID.citation}>
      <div
        style={{
          position: 'relative',
          background: 'linear-gradient(180deg, var(--surface) 0%, oklch(0.18 0.013 250) 100%)',
          border: '1px solid var(--line)',
          borderRadius: 12,
          padding: 24,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            background: 'var(--accent-glow)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent)',
            border: '1px solid oklch(0.88 0.185 95 / 0.4)',
            marginBottom: 12,
          }}
        >
          <Icon name="lock" size={18} />
        </div>
        <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>Unlock citation tracking</div>
        <div style={{ fontSize: 12, color: 'var(--muted-2)', maxWidth: 380, margin: '0 auto', lineHeight: 1.55 }}>
          Live rank on Gemini, Perplexity &amp; ChatGPT Search for your target keyword. Weekly monitoring. Join the
          waitlist for early access.
        </div>
        <button className="btn btn-primary" onClick={onUpgrade} style={{ marginTop: 14 }}>
          <Icon name="sparkle" size={13} /> Get early access
        </button>
      </div>
    </DetailCard>
  )
}

function FixesCard({ fixes }: { fixes: AuditResult['fixes'] }) {
  return (
    <DetailCard
      icon="lightning"
      title={`Top fixes · ${fixes.length}`}
      score={fixes.reduce((a, f) => a + f.impact, 0)}
      subtitle="Highest-impact actions for this page"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {fixes.map((f, i) => {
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
              <div style={{ fontSize: 12, color: 'var(--muted-2)', marginLeft: 28, lineHeight: 1.5 }}>{f.detail}</div>
            </div>
          )
        })}
      </div>
    </DetailCard>
  )
}

interface DetailCardProps {
  icon: IconName
  title: string
  subtitle: string
  score: number
  locked?: boolean
  children: ReactNode
}

function DetailCard({ icon, title, subtitle, score, locked, children }: DetailCardProps) {
  return (
    <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }}>
      <div
        style={{
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderBottom: '1px solid var(--line)',
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'var(--surface-2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--muted-2)',
          }}
        >
          <Icon name={icon} size={16} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{title}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 1 }}>{subtitle}</div>
        </div>
        {locked ? (
          <span className="chip chip-accent">
            <Icon name="lock" size={11} /> Premium
          </span>
        ) : (
          <span className="tabular" style={{ fontSize: 22, fontWeight: 600, color: scoreColor(score) }}>
            {score}
          </span>
        )}
      </div>
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  )
}

function EmptyReport() {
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
        <Icon name="history" size={28} />
      </div>
      <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', marginBottom: 6 }}>No audits yet</div>
      <div style={{ fontSize: 14, color: 'var(--muted-2)', maxWidth: 420, textAlign: 'center', lineHeight: 1.5 }}>
        Open any page, click the Citely toolbar icon, and your most recent audit will appear here.
      </div>
    </div>
  )
}

function diffHeadingStyle(_color: string): React.CSSProperties {
  return {
    fontSize: 11,
    color: 'var(--muted)',
    marginBottom: 6,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  }
}
function diffDotStyle(color: string): React.CSSProperties {
  return { width: 8, height: 8, borderRadius: 999, background: color }
}

function copyMarkdown(audit: AuditResult): void {
  const lines = [
    `# Citely audit — ${audit.meta.url}`,
    '',
    `**AI-Ready Score:** ${audit.composite} / 100`,
    '',
    '## Breakdown',
    '',
    ...audit.subscores.map((s) => {
      const meta = SUBSCORE_META[s.id]
      return `- ${meta.label} — ${s.locked ? 'Premium' : `${s.value} (${s.weight}% weight)`}`
    }),
    '',
    '## Top fixes',
    '',
    ...audit.fixes.map((f, i) => `${i + 1}. **${f.title}** (+${f.impact})\n   ${f.detail}`),
  ].join('\n')
  void navigator.clipboard?.writeText?.(lines)
}
