export function scoreColor(s: number): string {
  if (s >= 70) return 'oklch(0.78 0.16 155)'
  if (s >= 40) return 'oklch(0.82 0.155 75)'
  return 'oklch(0.72 0.18 25)'
}

export function scoreLabel(s: number): string {
  if (s >= 70) return 'Strong visibility'
  if (s >= 40) return 'Needs work'
  return 'Poor visibility'
}

export type SubScoreId = 'ssr' | 'schema' | 'answer' | 'density' | 'citation'

export interface SubScoreMeta {
  color: string
  icon: 'server' | 'braces' | 'list-check' | 'gauge' | 'quote'
  label: string
}

export const SUBSCORE_META: Record<SubScoreId, SubScoreMeta> = {
  ssr: { color: 'oklch(0.74 0.10 220)', icon: 'server', label: 'Server-side visibility' },
  schema: { color: 'oklch(0.74 0.11 290)', icon: 'braces', label: 'Structured data quality' },
  answer: { color: 'oklch(0.80 0.13 95)', icon: 'list-check', label: 'Answer-first structure' },
  density: { color: 'oklch(0.78 0.11 175)', icon: 'gauge', label: 'Information density' },
  citation: { color: 'oklch(0.76 0.12 340)', icon: 'quote', label: 'Citation likelihood' },
}
