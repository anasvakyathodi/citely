import { DEFAULT_SETTINGS, type AuditResult, type UserSettings } from '../lib/types'

const SETTINGS_KEY = 'settings'
const HISTORY_KEY = 'history'
const HISTORY_LIMIT = 50

export async function getSettings(): Promise<UserSettings> {
  return new Promise((resolve) => {
    chrome.storage.local.get(SETTINGS_KEY, (data) => {
      resolve({ ...DEFAULT_SETTINGS, ...(data?.[SETTINGS_KEY] ?? {}) })
    })
  })
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  return new Promise((resolve) => chrome.storage.local.set({ [SETTINGS_KEY]: settings }, () => resolve()))
}

export async function pushHistory(audit: AuditResult): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.get(HISTORY_KEY, (data) => {
      const list: AuditResult[] = data?.[HISTORY_KEY] ?? []
      const next = [audit, ...list].slice(0, HISTORY_LIMIT)
      chrome.storage.local.set({ [HISTORY_KEY]: next }, () => resolve())
    })
  })
}

export async function getHistory(): Promise<AuditResult[]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(HISTORY_KEY, (data) => resolve(data?.[HISTORY_KEY] ?? []))
  })
}
