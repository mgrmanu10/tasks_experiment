// src/lib/dossier-localization.ts
import type { Language } from './i18n'

// ── Raw shapes (as stored in DB / JSON) ──────────────────────────────────────
export type RawRule = { id: string; text: string; text_es?: string }
export type RawVisibleField = {
  label: string
  label_es?: string
  value: string
  value_es?: string
  fullWidth?: boolean
}

// ── Localized shapes (consumed by UI) ────────────────────────────────────────
export type LocalizedRule = { id: string; text: string }
export type LocalizedVisibleField = { label: string; value: string; fullWidth?: boolean }

const pick = (en: string, es: string | undefined, lang: Language): string =>
  lang === 'es' && es ? es : en

export function localizeRules(rules: RawRule[], lang: Language): LocalizedRule[] {
  return rules.map(r => ({ id: r.id, text: pick(r.text, r.text_es, lang) }))
}

export function localizeVisibleData(
  fields: RawVisibleField[],
  lang: Language
): LocalizedVisibleField[] {
  return fields.map(f => ({
    label: pick(f.label, f.label_es, lang),
    value: pick(f.value, f.value_es, lang),
    fullWidth: f.fullWidth
  }))
}
