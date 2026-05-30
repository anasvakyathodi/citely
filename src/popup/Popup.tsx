import { useEffect, useState } from 'react'
import { Icon } from '../primitives/Icon'
import { CitelyWordmark } from '../primitives/Brand'
import { scoreColor } from '../primitives/score'
import {
  countAuditsInLastWeek,
  formatRelativeTime,
  readHistory,
  subscribeHistory,
} from '../lib/history'
import { UpgradeModal } from '../upgrade/UpgradeModal'
import { BRAND_LINKS } from '../lib/brand'
import type { AuditResult } from '../lib/types'

const HELP_URL = BRAND_LINKS.readme

export function Popup() {
  const [currentUrl, setCurrentUrl] = useState<string>('this page')
  const [tabId, setTabId] = useState<number | null>(null)
  const [history, setHistory] = useState<AuditResult[]>([])
  const [upgradeOpen, setUpgradeOpen] = useState(false)

  useEffect(() => {
    chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0]
      if (!tab) return
      if (typeof tab.id === 'number') setTabId(tab.id)
      const url = tab.url
      if (url) {
        try {
          const parsed = new URL(url)
          setCurrentUrl((parsed.hostname + parsed.pathname).replace(/\/$/, '') || parsed.hostname)
        } catch {
          /* leave default */
        }
      }
    })

    let cancelled = false
    readHistory().then((list) => {
      if (!cancelled) setHistory(list)
    })
    const unsub = subscribeHistory((list) => {
      if (!cancelled) setHistory(list)
    })
    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  const recents = history.slice(0, 5)
  const auditsThisWeek = countAuditsInLastWeek(history)
  const isEmpty = recents.length === 0

  const handleAudit = () => {
    if (tabId == null) return
    // `chrome.sidePanel.open()` requires the current task to still hold the
    // user-gesture token, so call it synchronously from this click handler
    // without awaiting any prior async work. Re-enable the panel first in
    // case a previous Citely build (or a manual close) flagged it disabled.
    try {
      chrome.sidePanel?.setOptions?.({ tabId, path: 'src/sidebar/index.html', enabled: true })
    } catch {
      /* setOptions may not be available on every Chrome channel */
    }
    const openPromise = chrome.sidePanel?.open?.({ tabId })
    Promise.resolve(openPromise).catch((err) => {
      console.error('Citely: side panel open failed', err)
    })
    chrome.runtime.sendMessage({ type: 'audit:start', tabId })
    window.close()
  }

  const handleOpenSettings = () => chrome.runtime?.openOptionsPage?.()
  const handleHelp = () => chrome.tabs?.create?.({ url: HELP_URL })

  const handleOpenRecent = async (audit: AuditResult) => {
    const fullUrl = audit.meta.url.startsWith('http') ? audit.meta.url : `https://${audit.meta.url}`
    await chrome.tabs?.create?.({ url: fullUrl })
    window.close()
  }

  return (
    <div
      style={{
        width: 360,
        height: 540,
        background: 'var(--bg)',
        color: 'var(--text)',
        borderRadius: 16,
        border: '1px solid var(--line)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Geist', 'Inter', sans-serif",
        boxShadow: '0 24px 60px -20px oklch(0 0 0 / 0.5)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--line)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <CitelyWordmark size={14} />
        <span className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 'auto' }}>
          v1.0
        </span>
      </div>

      <div style={{ padding: 14 }}>
        <button
          className="btn btn-primary"
          onClick={handleAudit}
          style={{
            width: '100%',
            padding: '14px 16px',
            fontSize: 14,
            justifyContent: 'flex-start',
            background: 'linear-gradient(180deg, oklch(0.92 0.185 95) 0%, oklch(0.85 0.185 95) 100%)',
          }}
        >
          <Icon name="lightning" size={15} />
          <span>Audit this page</span>
          <span
            style={{
              marginLeft: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              opacity: 0.65,
              fontWeight: 500,
            }}
          >
            ⌘⇧A
          </span>
        </button>
        <div
          style={{
            marginTop: 10,
            padding: '8px 12px',
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 8,
            fontSize: 11,
            color: 'var(--muted-2)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Icon name="globe" size={12} color="var(--muted)" />
          <span
            className="mono"
            style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {currentUrl}
          </span>
        </div>
      </div>

      {isEmpty ? <EmptyState /> : <RecentList recents={recents} onOpen={handleOpenRecent} />}

      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--line)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: 'var(--bg-2)',
        }}
      >
        <div style={{ fontSize: 11, color: 'var(--muted-2)' }}>
          <span className="tabular" style={{ color: 'var(--text)', fontWeight: 600 }}>
            {auditsThisWeek}
          </span>{' '}
          audits this week
        </div>
        <div style={{ flex: 1 }} />
        <button className="btn btn-ghost" style={{ padding: 6 }} title="Help" onClick={handleHelp}>
          <Icon name="help" size={14} />
        </button>
        <button className="btn btn-ghost" style={{ padding: 6 }} title="Settings" onClick={handleOpenSettings}>
          <Icon name="cog" size={14} />
        </button>
        <button
          className="btn"
          onClick={() => setUpgradeOpen(true)}
          style={{ padding: '4px 8px', fontSize: 11 }}
        >
          <Icon name="sparkle" size={11} color="var(--accent)" /> Premium
        </button>
      </div>
      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}

interface RecentListProps {
  recents: AuditResult[]
  onOpen: (audit: AuditResult) => void
}

function RecentList({ recents, onOpen }: RecentListProps) {
  return (
    <div style={{ flex: 1, overflow: 'auto' }}>
      <div
        style={{
          padding: '6px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            fontSize: 10,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--muted)',
            fontWeight: 600,
          }}
        >
          Recent audits
        </div>
        <button
          className="btn btn-ghost"
          onClick={() => chrome.tabs?.create?.({ url: chrome.runtime.getURL('src/report/index.html') })}
          style={{ padding: '2px 6px', fontSize: 11 }}
        >
          View all <Icon name="chevron-right" size={11} />
        </button>
      </div>
      {recents.map((r, i) => (
        <div
          key={`${r.meta.url}-${r.meta.capturedAt}`}
          onClick={() => onOpen(r)}
          style={{
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            borderTop: i === 0 ? '1px solid var(--line)' : '1px solid oklch(0.24 0.013 250 / 0.5)',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: scoreColor(r.composite),
              opacity: 0.18,
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              className="mono"
              style={{
                fontSize: 11.5,
                color: 'var(--text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {r.meta.url}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1 }}>
              {formatRelativeTime(r.meta.capturedAt)}
            </div>
          </div>
          <span
            className="tabular"
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: scoreColor(r.composite),
              minWidth: 26,
              textAlign: 'right',
            }}
          >
            {r.composite}
          </span>
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px 32px 24px',
        textAlign: 'center',
      }}
    >
      <div style={{ position: 'relative', marginBottom: 18 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 60 + i * 20,
              height: 60 + i * 20,
              borderRadius: 999,
              border: '1px dashed oklch(0.30 0.012 250)',
              opacity: 0.7 - i * 0.2,
            }}
          />
        ))}
        <div
          style={{
            position: 'relative',
            width: 60,
            height: 60,
            borderRadius: 999,
            background: 'var(--accent-glow)',
            border: '1px solid oklch(0.88 0.185 95 / 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent)',
          }}
        >
          <Icon name="history" size={22} />
        </div>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>No audits yet</div>
      <div style={{ fontSize: 12, color: 'var(--muted-2)', lineHeight: 1.55, maxWidth: 220 }}>
        Your recent audits will appear here.
        <br />
        Run one to get started.
      </div>
    </div>
  )
}
