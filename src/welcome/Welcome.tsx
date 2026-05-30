import type { ReactNode } from 'react'
import { Icon, type IconName } from '../primitives/Icon'
import { CitelyMark, CitelyWordmark } from '../primitives/Brand'
import { ScoreRing } from '../primitives/ScoreRing'
import {
  formatChromeRow,
  useModelStatus,
  type ChromeInfo,
  type ModelAvailability,
} from '../lib/model-status'

export function Welcome() {
  const status = useModelStatus()

  const startSample = async () => {
    if (chrome.runtime?.openOptionsPage && status.availability === 'unavailable') {
      await chrome.runtime.openOptionsPage()
      return
    }
    chrome.tabs?.create?.({ url: 'https://en.wikipedia.org/wiki/Product-led_growth' })
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'oklch(0.985 0.003 95)',
        color: 'oklch(0.22 0.012 250)',
        fontFamily: "'Geist', 'Inter', sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.05fr 1fr',
          minHeight: 'calc(100vh - 0px)',
        }}
      >
        <div style={{ padding: '56px 64px', overflow: 'auto' }}>
          <div style={{ color: 'oklch(0.22 0.012 250)' }}>
            <CitelyWordmark size={20} />
          </div>

          <div
            style={{
              marginTop: 56,
              fontSize: 56,
              fontWeight: 600,
              letterSpacing: '-0.035em',
              lineHeight: 1.02,
              maxWidth: 540,
            }}
          >
            Will an AI cite <span className="ct-hl-sweep">this page?</span>
          </div>

          <p
            style={{
              marginTop: 22,
              fontSize: 17,
              lineHeight: 1.55,
              color: 'oklch(0.40 0.012 250)',
              maxWidth: 480,
            }}
          >
            Citely audits any webpage for AI-search visibility — measuring how likely AI Overviews, Perplexity,
            and ChatGPT Search are to cite it. Runs on-device. Free forever.
          </p>

          <SetupChecklist status={status} />

          <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={startSample} className="btn btn-primary" style={{ padding: '12px 18px', fontSize: 14 }}>
              <Icon name="lightning" size={14} /> Try it now on a sample page
            </button>
            <span style={{ fontSize: 12, color: 'oklch(0.50 0.012 250)' }}>
              {status.availability === 'available'
                ? 'Full audit available now'
                : status.availability === 'downloading'
                  ? 'Partial audit available immediately'
                  : status.availability === 'unavailable'
                    ? 'Switch to BYOK to start'
                    : 'Partial audit available immediately'}
            </span>
          </div>

          <div
            style={{
              marginTop: 28,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              color: 'oklch(0.50 0.012 250)',
              fontSize: 12,
            }}
          >
            <Trust icon="shield" label="No URLs sent to servers" />
            <Trust icon="cpu" label="100% local inference" />
            <Trust icon="lightning" label="Fast, on-device audits" />
          </div>
        </div>

        <div
          style={{
            background: 'linear-gradient(170deg, oklch(0.16 0.012 250) 0%, oklch(0.12 0.012 250) 100%)',
            padding: 56,
            color: 'oklch(0.96 0.005 250)',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: -120,
              right: -120,
              width: 360,
              height: 360,
              borderRadius: 999,
              background: 'oklch(0.88 0.185 95 / 0.18)',
              filter: 'blur(80px)',
            }}
          />

          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Step i={0} n="1" title="Open any page" detail="Yours, a competitor's, a client's." active />
            <Step i={1} n="2" title="Click the Citely icon" detail="In your Chrome toolbar — no copy-paste required." />
            <Step i={2} n="3" title="Get a score in seconds" detail="Plus a prioritized fix list, written in plain English." />

            <div
              style={{
                marginTop: 24,
                background: 'oklch(0.155 0.012 250)',
                border: '1px solid oklch(0.30 0.012 250)',
                borderRadius: 16,
                padding: 18,
                boxShadow: '0 24px 60px -20px oklch(0 0 0 / 0.6)',
                transform: 'rotate(-1deg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <CitelyMark size={20} />
                <span className="mono" style={{ fontSize: 11, color: 'oklch(0.62 0.015 250)' }}>
                  your-site.com/blog/...
                </span>
                <span style={{ marginLeft: 'auto', fontSize: 10, color: 'oklch(0.62 0.015 250)' }}>5s ago</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <ScoreRing value={84} size={88} thickness={8} showLabel={false} />
                <div style={{ flex: 1 }}>
                  {[
                    { label: 'Server-side', v: 88 },
                    { label: 'Structured', v: 75 },
                    { label: 'Answer-first', v: 92 },
                    { label: 'Density', v: 71 },
                  ].map((r) => (
                    <div
                      key={r.label}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}
                    >
                      <span style={{ width: 80, fontSize: 11, color: 'oklch(0.74 0.015 250)' }}>{r.label}</span>
                      <div
                        style={{
                          flex: 1,
                          height: 5,
                          background: 'oklch(0.24 0.013 250)',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <div style={{ height: '100%', width: `${r.v}%`, background: 'oklch(0.78 0.16 155)' }} />
                      </div>
                      <span
                        className="tabular"
                        style={{ fontSize: 11, width: 24, textAlign: 'right', color: 'oklch(0.74 0.015 250)' }}
                      >
                        {r.v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SetupChecklistProps {
  status: ReturnType<typeof useModelStatus>
}

function SetupChecklist({ status }: SetupChecklistProps) {
  const { chrome: chromeInfo, apiExposed, availability, downloadProgress, downloadedMb, totalMb } = status

  const chromeOk = chromeInfo.version != null && chromeInfo.version >= 127
  const apiOk = apiExposed && availability !== 'unavailable'
  const modelOk = availability === 'available'
  const completedCount = [chromeOk, apiOk, modelOk].filter(Boolean).length

  return (
    <div
      style={{
        marginTop: 40,
        background: 'white',
        border: '1px solid oklch(0.91 0.005 250)',
        borderRadius: 16,
        padding: 4,
        maxWidth: 540,
        boxShadow: '0 1px 0 oklch(0 0 0 / 0.02), 0 24px 48px -32px oklch(0 0 0 / 0.15)',
      }}
    >
      <div
        style={{
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'oklch(0.50 0.012 250)',
            fontWeight: 600,
          }}
        >
          Setup · {completedCount} of 3
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                width: 28,
                height: 3,
                borderRadius: 999,
                background: i < completedCount ? 'oklch(0.78 0.16 155)' : 'oklch(0.91 0.005 250)',
              }}
            />
          ))}
        </div>
      </div>

      <CheckRow
        status={chromeOk ? 'done' : 'fail'}
        title={chromeOk ? 'Chrome 127+ detected' : 'Chrome 127+ required'}
        detail={chromeRowDetail(chromeInfo, chromeOk)}
      />
      <CheckRow
        status={apiOk ? 'done' : 'fail'}
        title={apiOk ? 'Prompt API is exposed' : 'Prompt API not exposed'}
        detail={
          apiOk
            ? 'window.LanguageModel · ready'
            : 'Enable chrome://flags/#prompt-api-for-gemini-nano, or pick BYOK below.'
        }
      />
      <ModelStatusRow availability={availability} downloadProgress={downloadProgress} downloadedMb={downloadedMb} totalMb={totalMb} />

      <div
        style={{
          padding: '10px 18px',
          borderTop: '1px solid oklch(0.91 0.005 250)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 12,
          color: 'oklch(0.50 0.012 250)',
        }}
      >
        <Icon name="info" size={13} />
        On older Chrome?{' '}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            chrome.runtime?.openOptionsPage?.()
          }}
          style={{
            color: 'oklch(0.22 0.012 250)',
            textDecoration: 'underline',
            textDecorationColor: 'oklch(0.88 0.185 95)',
          }}
        >
          Use your own API key instead
        </a>
      </div>
    </div>
  )
}

function chromeRowDetail(chromeInfo: ChromeInfo, ok: boolean): string {
  if (chromeInfo.version == null) return chromeInfo.platform || 'Unknown browser'
  const versionLabel = formatChromeRow(chromeInfo)
  if (ok) return versionLabel
  return `${versionLabel} · upgrade to 127+ for local AI`
}

interface ModelStatusRowProps {
  availability: ModelAvailability
  downloadProgress?: number
  downloadedMb?: number
  totalMb: number
}

function ModelStatusRow({ availability, downloadProgress, downloadedMb, totalMb }: ModelStatusRowProps) {
  if (availability === 'available') {
    return (
      <CheckRow status="done" title="Gemini Nano model is ready" detail={`~${totalMb} MB · runs entirely on-device.`} />
    )
  }
  if (availability === 'downloading' || availability === 'downloadable') {
    const fraction = Math.max(0, Math.min(1, downloadProgress ?? 0))
    const pct = Math.round(fraction * 100)
    return (
      <CheckRow
        status="active"
        title={availability === 'downloading' ? 'Downloading Gemini Nano in the background' : 'Gemini Nano is downloadable'}
        detail="~1.7 GB · runs locally when done. You can start auditing now — AI sub-scores fill in as the model finishes."
        action={
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, minWidth: 120 }}>
            <div className="tabular" style={{ fontSize: 12, fontWeight: 600 }}>
              {pct}% · {downloadedMb ?? Math.round(fraction * totalMb)} MB / {totalMb} MB
            </div>
            <div style={{ width: 120, height: 5, background: 'oklch(0.91 0.005 250)', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: 'oklch(0.88 0.185 95)' }} />
            </div>
          </div>
        }
      />
    )
  }
  if (availability === 'unsupported') {
    return (
      <CheckRow
        status="fail"
        title="This device can't run Gemini Nano"
        detail="Hardware doesn't meet Chrome's requirements. Switch to BYOK to keep using Citely."
      />
    )
  }
  return (
    <CheckRow
      status="fail"
      title="Gemini Nano not detected"
      detail="Either Chrome's Prompt API isn't enabled, or you're not on a supported build. BYOK below works without it."
    />
  )
}

interface CheckRowProps {
  status: 'done' | 'active' | 'pending' | 'fail'
  title: string
  detail?: string
  action?: ReactNode
}

function CheckRow({ status, title, detail, action }: CheckRowProps) {
  const isDone = status === 'done'
  const isActive = status === 'active'
  const isFail = status === 'fail'
  return (
    <div
      style={{
        padding: '14px 18px',
        borderTop: '1px solid oklch(0.91 0.005 250)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 14,
        background: isActive ? 'oklch(0.99 0.01 95)' : 'transparent',
      }}
    >
      <div
        className={isActive ? 'ct-pipeline-dot' : ''}
        style={{
          width: 22,
          height: 22,
          borderRadius: 999,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isDone
            ? 'oklch(0.78 0.16 155)'
            : isActive
              ? 'oklch(0.88 0.185 95)'
              : isFail
                ? 'oklch(0.72 0.18 25 / 0.18)'
                : 'oklch(0.95 0.005 250)',
          color: isDone
            ? 'white'
            : isActive
              ? 'oklch(0.18 0.05 90)'
              : isFail
                ? 'oklch(0.72 0.18 25)'
                : 'oklch(0.50 0.012 250)',
          marginTop: 1,
        }}
      >
        {isDone ? (
          <Icon name="check" size={12} />
        ) : (
          <span style={{ fontSize: 11, fontWeight: 700 }}>{isActive ? '!' : isFail ? '×' : '·'}</span>
        )}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{title}</div>
        {detail && <div style={{ fontSize: 12, color: 'oklch(0.50 0.012 250)', marginTop: 2 }}>{detail}</div>}
      </div>
      {action}
    </div>
  )
}

interface StepProps {
  n: string
  title: string
  detail: string
  active?: boolean
  i?: number
}

function Step({ n, title, detail, active, i = 0 }: StepProps) {
  return (
    <div className="ct-fade-up" style={{ display: 'flex', gap: 14, animationDelay: `${300 + i * 120}ms` }}>
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 999,
          flexShrink: 0,
          background: active ? 'oklch(0.88 0.185 95)' : 'oklch(0.22 0.013 250)',
          color: active ? 'oklch(0.18 0.05 90)' : 'oklch(0.74 0.015 250)',
          border: '1px solid ' + (active ? 'oklch(0.88 0.185 95)' : 'oklch(0.30 0.012 250)'),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        {n}
      </div>
      <div>
        <div
          style={{
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: '-0.01em',
            color: 'oklch(0.96 0.005 250)',
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 13, color: 'oklch(0.62 0.015 250)', marginTop: 2 }}>{detail}</div>
      </div>
    </div>
  )
}

function Trust({ icon, label }: { icon: IconName; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <Icon name={icon} size={13} color="oklch(0.50 0.012 250)" /> {label}
    </span>
  )
}
