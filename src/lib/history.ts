import type { AuditResult } from './types'

const HISTORY_KEY = 'history'
const HISTORY_LIMIT = 50

/** Read audit history (newest first) from `chrome.storage.local`. */
export async function readHistory(): Promise<AuditResult[]> {
  return new Promise((resolve) => {
    if (!chrome?.storage?.local) {
      resolve([])
      return
    }
    chrome.storage.local.get(HISTORY_KEY, (data) => {
      resolve((data?.[HISTORY_KEY] as AuditResult[]) ?? [])
    })
  })
}

/** Push a new audit to the top of the history list, capped at 50. */
export async function writeHistory(audit: AuditResult): Promise<void> {
  return new Promise((resolve) => {
    if (!chrome?.storage?.local) {
      resolve()
      return
    }
    chrome.storage.local.get(HISTORY_KEY, (data) => {
      const list: AuditResult[] = data?.[HISTORY_KEY] ?? []
      const next = [audit, ...list].slice(0, HISTORY_LIMIT)
      chrome.storage.local.set({ [HISTORY_KEY]: next }, () => resolve())
    })
  })
}

/** Subscribe to history changes via chrome.storage.onChanged. Returns an unsubscribe. */
export function subscribeHistory(handler: (list: AuditResult[]) => void): () => void {
  if (!chrome?.storage?.onChanged) return () => undefined
  const listener = (changes: { [k: string]: chrome.storage.StorageChange }, areaName: string) => {
    if (areaName !== 'local' || !(HISTORY_KEY in changes)) return
    handler((changes[HISTORY_KEY]?.newValue as AuditResult[]) ?? [])
  }
  chrome.storage.onChanged.addListener(listener)
  return () => chrome.storage.onChanged.removeListener(listener)
}

/** "12s ago" / "1h ago" / "Yesterday" / "2d ago" / "Mar 14" */
export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const delta = Math.max(0, now - timestamp)
  const seconds = Math.round(delta / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days}d ago`
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** Count audits captured within the trailing 7 days. */
export function countAuditsInLastWeek(history: AuditResult[], now: number = Date.now()): number {
  const cutoff = now - 7 * 24 * 60 * 60 * 1000
  return history.filter((a) => a.meta.capturedAt >= cutoff).length
}
