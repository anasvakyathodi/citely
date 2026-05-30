import { useEffect, useState } from 'react'
import {
  SidebarResults,
  SidebarAuditing,
  SidebarNotAuditable,
  SidebarPartial,
} from './states'
import { SidebarIdle } from './SidebarIdle'
import { readHistory, subscribeHistory } from '../lib/history'
import { useModelStatus } from '../lib/model-status'
import { sendAuditMessage } from '../lib/messaging'
import { SUBSCORE_META } from '../primitives/score'
import type { AuditResult } from '../lib/types'

type ViewMode =
  | 'idle'
  | 'results'
  | 'auditing'
  | 'expanded'
  | 'partial'
  | 'premium'
  | 'not-auditable'

type ExportState = 'idle' | 'downloaded'

export function Sidebar() {
  const [result, setResult] = useState<AuditResult | null>(null)
  const [mode, setMode] = useState<ViewMode>('idle')
  const [currentUrl, setCurrentUrl] = useState<string>('')
  const [exportState, setExportState] = useState<ExportState>('idle')
  const modelStatus = useModelStatus()

  useEffect(() => {
    chrome.tabs?.query?.({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0]
      if (!tab) return
      const url = tab.url ?? ''
      try {
        const parsed = new URL(url)
        setCurrentUrl((parsed.hostname + parsed.pathname).replace(/\/$/, '') || parsed.hostname)
      } catch {
        setCurrentUrl(url)
      }
    })
    // Query the SW for an audit that may already be in flight (popup-triggered
    // audits start the SW work before the sidebar React tree mounts, so we
    // can miss the first 'auditing' broadcast).
    sendAuditMessage({ type: 'audit:get-current' })
      .then((current) => {
        const r = current as AuditResult | null
        if (!r) return
        setResult(r)
        if (r.stage === 'not-auditable') setMode('not-auditable')
        else if (r.stage === 'auditing') setMode('auditing')
        else if (r.stage === 'partial') setMode('partial')
        else setMode('results')
      })
      .catch(() => undefined)

    readHistory().then((list) => {
      if (list.length > 0) {
        const latest = list[0]!
        setResult((prev) => prev ?? latest)
        setMode((prev) => (prev !== 'idle' ? prev : latest.stage === 'not-auditable' ? 'not-auditable' : 'results'))
      }
    })
    const unsub = subscribeHistory((list) => {
      const latest = list[0]
      if (latest) {
        setResult(latest)
        setMode(latest.stage === 'not-auditable' ? 'not-auditable' : 'results')
      }
    })

    const handler = (msg: unknown) => {
      if (typeof msg !== 'object' || msg == null) return
      const m = msg as { type?: string; result?: AuditResult }
      if (m.type === 'audit:result' && m.result) {
        setResult(m.result)
        if (m.result.stage === 'not-auditable') setMode('not-auditable')
        else if (m.result.stage === 'auditing') setMode('auditing')
        else if (m.result.stage === 'partial') setMode('partial')
        else setMode('results')
      }
    }
    chrome.runtime?.onMessage?.addListener(handler)
    return () => {
      unsub()
      chrome.runtime?.onMessage?.removeListener(handler)
    }
  }, [])

  const onRerun = () => {
    chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      if (typeof tabId === 'number') {
        chrome.runtime.sendMessage({ type: 'audit:start', tabId })
        setMode('auditing')
      }
    })
  }
  const onClose = () => {
    // Don't permanently disable the panel for this tab — the user just wants
    // to dismiss the current view. Closing the panel programmatically isn't
    // possible from inside it (Chrome owns the native X), so this is a no-op
    // in practice on most builds; we keep window.close() as a fallback for
    // when the panel runs inside a popup-like context.
    window.close()
  }
  const onOpenReport = () => {
    chrome.tabs?.create({ url: chrome.runtime.getURL('src/report/index.html') })
  }
  const onSettings = () => {
    chrome.runtime?.openOptionsPage?.()
  }
  const onExport = () => {
    if (!result) return
    const md = auditToMarkdown(result)
    try {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filenameForExport(result)
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportState('downloaded')
      setTimeout(() => setExportState('idle'), 1800)
    } catch (err) {
      console.error('Citely: export failed', err)
    }
  }
  const exportLabel = exportState === 'downloaded' ? 'Downloaded' : 'Export .md'
  const exportIcon: 'download' | 'check' = exportState === 'idle' ? 'download' : 'check'

  if (mode === 'auditing') return <SidebarAuditing url={currentUrl} />
  if (mode === 'idle' || !result) {
    return <SidebarIdle url={currentUrl} onRunAudit={onRerun} modelStatus={modelStatus} />
  }
  if (mode === 'partial') {
    const downloadProgress = Math.round((modelStatus.downloadProgress ?? 0) * 100)
    return <SidebarPartial url={currentUrl} composite={result.composite} downloadProgress={downloadProgress} />
  }
  if (mode === 'not-auditable') return <SidebarNotAuditable url={currentUrl} />
  return (
    <SidebarResults
      result={result}
      onRerun={onRerun}
      onClose={onClose}
      onOpenReport={onOpenReport}
      onExport={onExport}
      onSettings={onSettings}
      exportLabel={exportLabel}
      exportIcon={exportIcon}
    />
  )
}

function filenameForExport(audit: AuditResult): string {
  const slug =
    audit.meta.url
      .replace(/^https?:\/\//, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase()
      .slice(0, 60) || 'citely-audit'
  return `citely-${slug}.md`
}

function auditToMarkdown(audit: AuditResult): string {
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
  ]
  return lines.join('\n')
}
