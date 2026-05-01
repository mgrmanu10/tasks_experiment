import warmupSeedData from '../../../prisma/seed/seed_data/dossiers_warmup.json'
import type { Language } from '@/lib/i18n'

export type WarmupRule = { id: string; text: string }
export type WarmupVisibleField = { label: string; value: string; fullWidth?: boolean }
export type WarmupCase = {
  caseNumber: string
  visibleData: WarmupVisibleField[]
  correctDecision: 'APPROVE' | 'REJECT'
  failedRules: string[]
}
export type WarmupDossier = {
  orderIndex: number
  name: string
  description: string
  rules: WarmupRule[]
  cases: WarmupCase[]
}

type RawRule = { id: string; text: string; text_es?: string }
type RawVisibleField = { label: string; label_es?: string; value: string; value_es?: string; fullWidth?: boolean }
type RawCase = {
  caseNumber: string
  visibleData: RawVisibleField[]
  correctDecision: 'APPROVE' | 'REJECT'
  failedRules: string[]
}
type RawDossier = {
  orderIndex: number
  name: string
  name_es?: string
  description: string
  description_es?: string
  rules: RawRule[]
  cases: RawCase[]
}

const pick = (en: string, es: string | undefined, lang: Language): string =>
  lang === 'es' && es ? es : en

export function localizeWarmupDossier(raw: RawDossier, lang: Language): WarmupDossier {
  return {
    orderIndex: raw.orderIndex,
    name: pick(raw.name, raw.name_es, lang),
    description: pick(raw.description, raw.description_es, lang),
    rules: raw.rules.map(r => ({ id: r.id, text: pick(r.text, r.text_es, lang) })),
    cases: raw.cases.map(c => ({
      caseNumber: c.caseNumber,
      correctDecision: c.correctDecision,
      failedRules: c.failedRules,
      visibleData: c.visibleData.map(f => ({
        label: pick(f.label, f.label_es, lang),
        value: pick(f.value, f.value_es, lang),
        fullWidth: f.fullWidth
      }))
    }))
  }
}

export function getWarmupDossiers(lang: Language): WarmupDossier[] {
  const raw = warmupSeedData as RawDossier[]
  return raw
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(d => localizeWarmupDossier(d, lang))
}
