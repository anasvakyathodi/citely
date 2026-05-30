import type { AuditMessage, AuditResult } from './types'

export function sendAuditMessage(msg: AuditMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(msg, (response) => {
      const err = chrome.runtime.lastError
      if (err) reject(new Error(err.message))
      else resolve(response)
    })
  })
}

export function subscribeToAudits(handler: (result: AuditResult) => void) {
  const listener = (msg: unknown) => {
    if (typeof msg === 'object' && msg && (msg as AuditMessage).type === 'audit:result') {
      handler((msg as { type: 'audit:result'; result: AuditResult }).result)
    }
  }
  chrome.runtime.onMessage.addListener(listener)
  return () => chrome.runtime.onMessage.removeListener(listener)
}
