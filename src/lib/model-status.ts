/**
 * Real Chrome / Gemini Nano model availability + download monitoring.
 *
 * Talks to Chrome's Prompt API (`LanguageModel.availability()` /
 * `LanguageModel.create({ monitor })`) when present. Falls back to
 * deterministic "unavailable" when running on older Chrome, other
 * browsers, or environments where the API hasn't been enabled.
 */

import { useEffect, useState } from 'react'

export type ModelAvailability =
  | 'unavailable' // not exposed at all (older Chrome, Firefox, etc.)
  | 'unsupported' // API exposed but the device can't run it
  | 'downloadable' // ready to be downloaded but not started
  | 'downloading' // download in progress
  | 'available' // model is ready to prompt

export interface ChromeInfo {
  vendor: 'chrome' | 'edge' | 'brave' | 'opera' | 'other'
  version: number | null
  platform: string
  raw: string
}

export interface ModelStatusSnapshot {
  chrome: ChromeInfo
  /** True iff the LanguageModel global is exposed in this context. */
  apiExposed: boolean
  availability: ModelAvailability
  /** 0..1 when downloading, else undefined. */
  downloadProgress?: number
  /** Approximate downloaded MB, when downloading. */
  downloadedMb?: number
  totalMb: number
  /** Last error from a downstream API call, if any. */
  error?: string
}

const NANO_TOTAL_MB = 1700

// ---------------- Pure helpers (testable without DOM) ----------------

/** Parse a user-agent string into a coarse vendor + Chromium version. */
export function parseUserAgent(ua: string): ChromeInfo {
  const raw = ua
  let vendor: ChromeInfo['vendor'] = 'other'
  if (/Edg\//.test(ua)) vendor = 'edge'
  else if (/OPR\//.test(ua)) vendor = 'opera'
  else if (/Brave/.test(ua)) vendor = 'brave'
  else if (/Chrome\//.test(ua) && !/Edg\/|OPR\/|Brave/.test(ua)) vendor = 'chrome'
  const match = /Chrome\/(\d+)/.exec(ua)
  const version = match ? Number(match[1]) : null
  let platform = 'Unknown'
  if (/Macintosh|Mac OS X/.test(ua)) platform = /Apple Silicon/.test(ua) ? 'macOS · Apple Silicon' : 'macOS'
  else if (/Windows/.test(ua)) platform = 'Windows'
  else if (/Linux/.test(ua)) platform = 'Linux'
  return { vendor, version, platform, raw }
}

/** Coerce whatever the Prompt API hands back (string today, enum tomorrow) into our union. */
export function normaliseAvailability(value: unknown): ModelAvailability {
  if (typeof value !== 'string') return 'unavailable'
  switch (value) {
    case 'available':
    case 'readily': // legacy alias
      return 'available'
    case 'downloading':
    case 'after-download': // legacy alias
      return 'downloading'
    case 'downloadable':
      return 'downloadable'
    case 'unsupported':
    case 'no':
      return 'unsupported'
    default:
      return 'unavailable'
  }
}

// ---------------- Runtime probes ----------------

type LanguageOption = { type: 'text'; languages: string[] }

type LanguageModelGlobal = {
  availability?: (opts?: {
    expectedInputs?: LanguageOption[]
    expectedOutputs?: LanguageOption[]
  }) => Promise<unknown> | unknown
  create?: (opts: {
    expectedInputs?: LanguageOption[]
    expectedOutputs?: LanguageOption[]
    monitor?: (m: { addEventListener: (e: string, cb: (ev: { loaded: number; total?: number }) => void) => void }) => void
  }) => Promise<unknown>
}

const LANGUAGE_HINTS = {
  expectedInputs: [{ type: 'text' as const, languages: ['en'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['en'] }],
}

function getLanguageModel(): LanguageModelGlobal | undefined {
  const w = globalThis as unknown as { LanguageModel?: LanguageModelGlobal; ai?: { languageModel?: LanguageModelGlobal } }
  return w.LanguageModel ?? w.ai?.languageModel
}

export function isLanguageModelExposed(): boolean {
  return Boolean(getLanguageModel())
}

export async function probeAvailability(): Promise<ModelAvailability> {
  const lm = getLanguageModel()
  if (!lm?.availability) return 'unavailable'
  try {
    const result = await lm.availability(LANGUAGE_HINTS)
    return normaliseAvailability(result)
  } catch {
    return 'unavailable'
  }
}

/**
 * Kick off a `LanguageModel.create()` call so Chrome starts the one-time
 * Gemini Nano download. Resolves when the session is ready, calls `onProgress`
 * with a 0..1 fraction throughout. No-op if the API isn't exposed.
 */
export async function startModelDownload(onProgress: (fraction: number) => void): Promise<void> {
  const lm = getLanguageModel()
  if (!lm?.create) return
  try {
    await lm.create({
      ...LANGUAGE_HINTS,
      monitor(m) {
        m.addEventListener('downloadprogress', (e: { loaded: number; total?: number }) => {
          // Chrome emits `loaded` as a 0..1 fraction. If total is provided treat them as bytes.
          const fraction = e.total && e.total > 0 ? Math.max(0, Math.min(1, e.loaded / e.total)) : e.loaded
          onProgress(Math.max(0, Math.min(1, fraction)))
        })
      },
    })
    onProgress(1)
  } catch (err) {
    onProgress(0)
    throw err
  }
}

// ---------------- React hook ----------------

const DEFAULT: ModelStatusSnapshot = {
  chrome: { vendor: 'other', version: null, platform: 'Unknown', raw: '' },
  apiExposed: false,
  availability: 'unavailable',
  totalMb: NANO_TOTAL_MB,
}

export interface ModelStatusController {
  snapshot: ModelStatusSnapshot
  /**
   * Start the one-time Gemini Nano download. Only meaningful when
   * `snapshot.availability === 'downloadable'`. Idempotent if the download
   * is already in progress. Resolves when the model is ready.
   */
  triggerDownload: () => Promise<void>
}

/**
 * Returns the current Gemini Nano status snapshot. Does NOT auto-trigger a
 * download — callers are responsible for showing UI that lets the user opt
 * in (it's a 1.7 GB download). Use `useModelStatusController` if you need
 * the manual trigger as well.
 */
export function useModelStatus(): ModelStatusSnapshot {
  return useModelStatusController().snapshot
}

export function useModelStatusController(): ModelStatusController {
  const [snapshot, setSnapshot] = useState<ModelStatusSnapshot>(() => ({
    ...DEFAULT,
    chrome: typeof navigator !== 'undefined' ? parseUserAgent(navigator.userAgent) : DEFAULT.chrome,
    apiExposed: isLanguageModelExposed(),
  }))
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const availability = await probeAvailability()
      if (cancelled) return
      setSnapshot((s) => ({ ...s, availability }))
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const triggerDownload = async () => {
    if (downloading) return
    setDownloading(true)
    setSnapshot((s) => ({ ...s, availability: 'downloading', downloadProgress: 0, error: undefined }))
    try {
      await startModelDownload((fraction) => {
        setSnapshot((s) => ({
          ...s,
          availability: fraction >= 1 ? 'available' : 'downloading',
          downloadProgress: fraction,
          downloadedMb: Math.round(fraction * NANO_TOTAL_MB),
        }))
      })
    } catch (err) {
      setSnapshot((s) => ({ ...s, error: (err as Error).message }))
    } finally {
      setDownloading(false)
    }
  }

  return { snapshot, triggerDownload }
}

export function formatChromeRow(chrome: ChromeInfo): string {
  if (chrome.version == null) return chrome.platform
  const vendorName = {
    chrome: 'Chrome',
    edge: 'Edge',
    brave: 'Brave',
    opera: 'Opera',
    other: 'Browser',
  }[chrome.vendor]
  return `${vendorName} ${chrome.version} · ${chrome.platform}`
}
