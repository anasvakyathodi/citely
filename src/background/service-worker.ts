import { runAudit } from './audit-engine'
import { getSettings, pushHistory } from './storage'
import type { AuditMessage, AuditResult } from '../lib/types'

const currentAudits = new Map<number, AuditResult>()

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await chrome.tabs.create({ url: chrome.runtime.getURL('src/welcome/index.html') })
  }
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false })
  } catch {
    /* sidePanel only on supported Chrome */
  }
})

// Note: chrome.action.onClicked does not fire when `default_popup` is set in
// the manifest, so the popup owns that entry point. The keyboard command and
// in-popup "Run audit" button are the SW-driven entry points.

chrome.tabs.onRemoved.addListener((tabId) => {
  currentAudits.delete(tabId)
})

chrome.commands?.onCommand?.addListener?.(async (command) => {
  if (command !== 'audit-current-page') return
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (tab?.id) {
    try {
      await chrome.sidePanel.open({ tabId: tab.id })
    } catch {
      /* sidePanel unsupported */
    }
    startAudit(tab.id)
  }
})

chrome.runtime.onMessage.addListener((message: AuditMessage, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') return
  if (message.type === 'audit:start' && typeof message.tabId === 'number') {
    startAudit(message.tabId)
    sendResponse({ ok: true })
    return true
  }
  if (message.type === 'audit:get-current') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id
      const current = typeof tabId === 'number' ? currentAudits.get(tabId) : undefined
      sendResponse(current ?? null)
    })
    return true
  }
  return false
})

async function startAudit(tabId: number) {
  // Always make sure the side panel is enabled for this tab before we run an
  // audit so the result is visible. We can't call sidePanel.open() from a
  // service worker (it needs a user gesture), but flipping `enabled` back on
  // means whoever called us — popup, command, action handler — can open it.
  try {
    await chrome.sidePanel.setOptions({ tabId, path: 'src/sidebar/index.html', enabled: true })
  } catch {
    /* sidePanel API not available on this channel */
  }

  const tab = await chrome.tabs.get(tabId)
  const url = tab.url ?? ''
  if (isUnauditable(url)) {
    const result: AuditResult = {
      stage: 'not-auditable',
      composite: 0,
      subscores: [],
      fixes: [],
      meta: {
        url,
        language: 'en',
        wordCount: 0,
        schemasFound: 0,
        durationMs: 0,
        engine: 'partial',
        capturedAt: Date.now(),
      },
      errorReason: 'not-auditable',
    }
    currentAudits.set(tabId, result)
    chrome.runtime.sendMessage({ type: 'audit:result', result }).catch(() => undefined)
    return
  }

  try {
    const settings = await getSettings()
    const auditingResult: AuditResult = {
      stage: 'auditing',
      composite: 0,
      subscores: [],
      fixes: [],
      meta: {
        url,
        title: tab.title,
        language: 'en',
        wordCount: 0,
        schemasFound: 0,
        durationMs: 0,
        engine: settings.engine === 'byok' ? 'byok' : 'gemini-nano',
        capturedAt: Date.now(),
      },
    }
    currentAudits.set(tabId, auditingResult)
    chrome.runtime.sendMessage({ type: 'audit:result', result: auditingResult }).catch(() => undefined)

    const result = await runAudit(tabId, settings)
    currentAudits.set(tabId, result)
    await pushHistory(result)
    chrome.runtime.sendMessage({ type: 'audit:result', result }).catch(() => undefined)
    if (settings.showToolbarScoreBadge) {
      const text = `${result.composite}`
      chrome.action.setBadgeText({ tabId, text })
      chrome.action.setBadgeBackgroundColor({
        tabId,
        color: result.composite >= 70 ? '#3DAA7A' : result.composite >= 40 ? '#E1B045' : '#D45B4B',
      })
    }
  } catch (err) {
    const result: AuditResult = {
      stage: 'error',
      composite: 0,
      subscores: [],
      fixes: [],
      meta: {
        url,
        language: 'en',
        wordCount: 0,
        schemasFound: 0,
        durationMs: 0,
        engine: 'partial',
        capturedAt: Date.now(),
      },
      errorReason: 'model-inconsistent',
    }
    currentAudits.set(tabId, result)
    chrome.runtime.sendMessage({ type: 'audit:result', result }).catch(() => undefined)
    console.error('Citely audit failed', err)
  }
}

function isUnauditable(url: string): boolean {
  if (!url) return true
  return /^(chrome|edge|brave|about|chrome-extension|file|view-source):/i.test(url)
}
