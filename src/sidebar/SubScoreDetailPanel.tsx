import type { SubScore, SubScoreDetail } from '../lib/types'
import { CitationTeaser } from './CitationTeaser'

interface Props {
  subscore: SubScore
  targetKeyword?: string
}

/**
 * Inline detail panel rendered when a sidebar Breakdown row is expanded.
 * Picks a renderer based on the typed `detail.kind` discriminator.
 */
export function SubScoreDetailPanel({ subscore, targetKeyword }: Props) {
  const detail = subscore.detail
  if (subscore.locked) return <CitationTeaser keyword={targetKeyword || 'this page'} />
  if (!detail) return <NoDetail />
  if (detail.kind === 'ssr') return <SSRDetail detail={detail} />
  if (detail.kind === 'schema') return <SchemaDetail detail={detail} />
  if (detail.kind === 'answer') return <AnswerDetail detail={detail} />
  if (detail.kind === 'density') return <DensityDetail detail={detail} />
  return <NoDetail />
}

function NoDetail() {
  return (
    <div style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55 }}>
      Open the full report for the deep dive on this sub-score.
    </div>
  )
}

function SSRDetail({ detail }: { detail: Extract<SubScoreDetail, { kind: 'ssr' }> }) {
  const ratio = detail.renderedCharCount > 0 ? detail.rawCharCount / detail.renderedCharCount : 1
  const pct = Math.round(ratio * 100)
  return (
    <>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55, marginBottom: 10 }}>
        Crawlers see <strong style={{ color: 'var(--text)' }}>{pct}%</strong> of what your users see.{' '}
        {ratio > 0.9
          ? 'No blocks hidden behind client-side JS.'
          : `Pre-render missing content (~${detail.missingBlocks} block${detail.missingBlocks === 1 ? '' : 's'}).`}
      </div>
      <div className="code" style={{ maxHeight: 200, overflow: 'auto' }}>
        {detail.rawHtmlSnippet || '— no raw HTML captured —'}
      </div>
    </>
  )
}

function SchemaDetail({ detail }: { detail: Extract<SubScoreDetail, { kind: 'schema' }> }) {
  return (
    <div style={{ display: 'grid', gap: 6, marginBottom: 8 }}>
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

function AnswerDetail({ detail }: { detail: Extract<SubScoreDetail, { kind: 'answer' }> }) {
  if (detail.headings.length === 0) {
    return (
      <div style={{ fontSize: 12, color: 'var(--muted-2)' }}>
        No H1/H2/H3 headings on this page — we couldn't grade answer-first structure.
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {detail.headings.slice(0, 4).map((it, i) => {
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
              padding: '10px 12px',
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderLeft: `3px solid ${c}`,
              borderRadius: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 500 }}>{it.h}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--muted)' }}>
                <span className="tabular">{it.words}</span>w to answer
              </span>
            </div>
            <div style={{ fontSize: 11, color: c, fontWeight: 500 }}>{it.note}</div>
          </div>
        )
      })}
    </div>
  )
}

function DensityDetail({ detail }: { detail: Extract<SubScoreDetail, { kind: 'density' }> }) {
  return (
    <>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', marginBottom: 10 }}>
        Factual ratio:{' '}
        <strong style={{ color: 'var(--text)' }}>{Math.round(detail.ratio * 100)}%</strong>
        {detail.flagged.length > 0 && ` · ${detail.flagged.length} fluffy sentence${detail.flagged.length === 1 ? '' : 's'} flagged`}
      </div>
      {detail.flagged.slice(0, 3).map((s, i) => (
        <div
          key={i}
          style={{
            padding: '8px 10px',
            background: 'oklch(0.82 0.155 75 / 0.10)',
            border: '1px solid oklch(0.82 0.155 75 / 0.3)',
            borderRadius: 8,
            fontSize: 11,
            color: 'var(--muted-2)',
            lineHeight: 1.5,
            marginBottom: i === detail.flagged.length - 1 ? 0 : 6,
            fontStyle: 'italic',
          }}
        >
          "{s.slice(0, 160)}{s.length > 160 ? '…' : ''}"
        </div>
      ))}
    </>
  )
}
