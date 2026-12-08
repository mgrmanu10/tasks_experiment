// src/lib/dossier-localization.ts
import type { Language } from './i18n'

// ── Raw shapes (as stored in DB / JSON) ──────────────────────────────────────
// A call rewritten with chained rules (#92) was written in Spanish: its rules have `text_es`
// and its notes `sentences_es`, with no `value`. Its translations (#104) are the rule's
// `text` (English), `text_de`, `text_it` and `text_fr`, and the note's `sentences_en`,
// `sentences_de`, `sentences_it` and `sentences_fr`.
export type RawRule = { id: string; text?: string; text_es?: string; text_de?: string; text_it?: string; text_fr?: string }
export type RawVisibleField = {
  label: string
  label_es?: string
  label_de?: string
  label_it?: string
  label_fr?: string
  value?: string
  value_es?: string
  value_de?: string
  value_it?: string
  value_fr?: string
  /**
   * The Spanish note, sentence by sentence, each with its role: evidence of one or
   * more rules, or noise. The Spanish text is these sentences joined; the roles never
   * leave the server.
   */
  sentences_es?: NoteSentence[]
  /**
   * The note in another language, sentence by sentence: the translation of each sentence
   * of `sentences_es`, in the same order, so each one keeps the role of its Spanish one.
   */
  sentences_en?: string[]
  sentences_de?: string[]
  sentences_it?: string[]
  sentences_fr?: string[]
  fullWidth?: boolean
}

/** The languages the material is translated into from the Spanish. */
export type TranslationLanguage = Exclude<Language, 'es'>
export const TRANSLATION_LANGUAGES: readonly TranslationLanguage[] = ['en', 'de', 'it', 'fr']

/** The field of a rule that holds its text in `lang`: the field without suffix is the English one. */
export const ruleTextField = (lang: TranslationLanguage): 'text' | 'text_de' | 'text_it' | 'text_fr' =>
  lang === 'en' ? 'text' : `text_${lang}`

/** The field of a note that holds its translated sentences in `lang`. */
export const sentencesField = (lang: TranslationLanguage): `sentences_${TranslationLanguage}` => `sentences_${lang}`

export type NoteSentence = {
  text: string
  role: 'EVIDENCE' | 'NOISE'
  /** For evidence: the active rules it serves to judge. */
  rules?: string[]
  /**
   * For noise: akin to a rule (it looks like the evidence of an active rule without
   * being it, and never changes the verdict). Every noise sentence of the material is
   * akin since #60; ambient noise (about the surroundings) is left in material stored
   * before.
   */
  noiseType?: 'AMBIENT' | 'AKIN'
  /** For akin noise: the active rule it looks like evidence of. */
  akinRule?: string
  /** For akin noise: the sense in which it lures (see AkinLure in item-properties). */
  akinLure?: 'BREACH' | 'COMPLIANCE'
}

/** The Spanish text of a note: its sentences joined by a space. */
export const joinSentences = (sentences: NoteSentence[]): string => sentences.map(s => s.text).join(' ')

// ── Localized shapes (consumed by UI) ────────────────────────────────────────
export type LocalizedRule = { id: string; text: string }
export type LocalizedVisibleField = { label: string; value: string; fullWidth?: boolean }

/**
 * The text of a material field in `lang`. The field without suffix is the English one.
 * When `lang` has no text, the Spanish is shown, never the field without suffix: that
 * field is the English of the earlier material, which a call rewritten in Spanish only
 * no longer has (#100). It is the last resort only when there is no Spanish either.
 */
export const pickLocalized = (en: string | undefined, es: string | undefined, de: string | undefined, it: string | undefined, fr: string | undefined, lang: Language): string => {
  const inLang = { en, es, de, it, fr }[lang]
  return inLang || es || en || ''
}

export function localizeRules(rules: RawRule[], lang: Language): LocalizedRule[] {
  return rules.map(r => ({ id: r.id, text: pickLocalized(r.text, r.text_es, r.text_de, r.text_it, r.text_fr, lang) }))
}

/** A translated note: its sentences joined, as the Spanish ones; the warm-up keeps a whole text in `value`. */
const noteText = (sentences: string[] | undefined, value: string | undefined): string | undefined =>
  sentences?.length ? sentences.join(' ') : value

export function localizeVisibleData(
  fields: RawVisibleField[],
  lang: Language
): LocalizedVisibleField[] {
  return fields.map(f => ({
    label: pickLocalized(f.label, f.label_es, f.label_de, f.label_it, f.label_fr, lang),
    value: pickLocalized(
      noteText(f.sentences_en, f.value),
      f.sentences_es ? joinSentences(f.sentences_es) : f.value_es,
      noteText(f.sentences_de, f.value_de),
      noteText(f.sentences_it, f.value_it),
      noteText(f.sentences_fr, f.value_fr),
      lang
    ),
    fullWidth: f.fullWidth
  }))
}
