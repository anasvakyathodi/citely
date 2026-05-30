import type { SubScoreId } from '../primitives/score'

export interface SubScore {
  id: SubScoreId
  value: number
  weight: number
  locked?: boolean
  /** Engine-emitted detail payload used when the user expands the row. */
  detail?: SubScoreDetail
}

export type SubScoreDetail =
  | {
      kind: 'ssr'
      rawHtmlSnippet: string
      renderedSnippet: string
      missingBlocks: number
      rawCharCount: number
      renderedCharCount: number
    }
  | {
      kind: 'schema'
      detected: { name: string; status: 'valid' | 'missing'; note?: string }[]
    }
  | {
      kind: 'answer'
      headings: { h: string; status: 'pass' | 'warn' | 'fail'; words: number; excerpt: string; note: string }[]
    }
  | { kind: 'density'; ratio: number; flagged: string[] }
  | { kind: 'citation'; locked: true }

export interface FixItem {
  title: string
  detail: string
  impact: number
  areaId: SubScoreId
}

export type AuditStage = 'idle' | 'auditing' | 'partial' | 'complete' | 'error' | 'not-auditable'

export interface PipelineStep {
  label: string
  done?: boolean
  active?: boolean
  pending?: boolean
}

export interface AuditMetadata {
  url: string
  title?: string
  targetKeyword?: string
  language: string
  wordCount: number
  schemasFound: number
  durationMs: number
  engine: 'gemini-nano' | 'byok' | 'partial'
  capturedAt: number
}

export interface AuditResult {
  stage: AuditStage
  composite: number
  /** Partial audits indicate how many sub-scores have been calculated. */
  scoredCount?: number
  subscores: SubScore[]
  fixes: FixItem[]
  meta: AuditMetadata
  pipeline?: PipelineStep[]
  errorReason?: AuditErrorReason
}

export type AuditErrorReason =
  | 'not-auditable'
  | 'model-inconsistent'
  | 'byok-invalid'
  | 'page-changed'
  | 'keyword-unknown'
  | 'ssr-blocked'

export type AuditMessage =
  | { type: 'audit:start'; tabId: number }
  | { type: 'audit:result'; result: AuditResult }
  | { type: 'audit:progress'; pipeline: PipelineStep[] }
  | { type: 'audit:get-current'; tabId?: number }

export interface ModelStatus {
  available: boolean
  /** 0-100 download progress when downloading. */
  downloadProgress?: number
  byteProgress?: { loaded: number; total: number }
  mode: 'local' | 'byok' | 'unavailable'
}

export interface UserSettings {
  engine: 'local' | 'byok'
  byok?: { provider: 'openai' | 'anthropic' | 'google'; apiKey: string }
  theme: 'system' | 'light' | 'dark'
  autoAuditOnLoad: boolean
  showToolbarScoreBadge: boolean
  doublePassScoring: boolean
  ignoredDomains: string[]
  weights: Record<SubScoreId, number>
  customKeywords: Record<string, string>
}

export const DEFAULT_SETTINGS: UserSettings = {
  engine: 'local',
  theme: 'system',
  autoAuditOnLoad: false,
  showToolbarScoreBadge: true,
  doublePassScoring: true,
  ignoredDomains: [],
  weights: { ssr: 25, schema: 25, answer: 20, density: 15, citation: 15 },
  customKeywords: {},
}
