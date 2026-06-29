import allDossierData from '../../../prisma/seed/seed_data/dossiers.json'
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
  displayName?: string
  description: string
  rules: WarmupRule[]
  cases: WarmupCase[]
}

type RawRule = { id: string; text: string; text_es?: string; text_de?: string; text_it?: string; text_fr?: string }
type RawVisibleField = { label: string; label_es?: string; label_de?: string; label_it?: string; label_fr?: string; value: string; value_es?: string; value_de?: string; value_it?: string; value_fr?: string; fullWidth?: boolean }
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
  name_de?: string
  name_it?: string
  name_fr?: string
  displayName?: string
  description: string
  description_es?: string
  description_de?: string
  description_it?: string
  description_fr?: string
  rules: RawRule[]
  cases: RawCase[]
}

const pick = (en: string, es: string | undefined, de: string | undefined, it: string | undefined, fr: string | undefined, lang: Language): string => {
  if (lang === 'es' && es) return es
  if (lang === 'de' && de) return de
  if (lang === 'it' && it) return it
  if (lang === 'fr' && fr) return fr
  return en
}

export function localizeWarmupDossier(raw: RawDossier, lang: Language): WarmupDossier {
  return {
    orderIndex: raw.orderIndex,
    name: pick(raw.name, raw.name_es, raw.name_de, raw.name_it, raw.name_fr, lang),
    displayName: raw.displayName,
    description: pick(raw.description, raw.description_es, raw.description_de, raw.description_it, raw.description_fr, lang),
    rules: raw.rules.map(r => ({ id: r.id, text: pick(r.text, r.text_es, r.text_de, r.text_it, r.text_fr, lang) })),
    cases: raw.cases.map(c => ({
      caseNumber: c.caseNumber,
      correctDecision: c.correctDecision,
      failedRules: c.failedRules,
      visibleData: c.visibleData.map(f => ({
        label: pick(f.label, f.label_es, f.label_de, f.label_it, f.label_fr, lang),
        value: pick(f.value, f.value_es, f.value_de, f.value_it, f.value_fr, lang),
        fullWidth: f.fullWidth
      }))
    }))
  }
}

export function getWarmupDossiers(lang: Language): WarmupDossier[] {
  const raw = allDossierData as RawDossier[]
  return raw
    .filter(d => d.name === 'W_T_1' || d.name === 'W_T_2')
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(d => localizeWarmupDossier(d, lang))
}
