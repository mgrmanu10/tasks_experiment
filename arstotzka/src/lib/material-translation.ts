/**
 * The checks of the translation of the material (#104): each rule and each note of a
 * chained dossier has its text in each language, each note is translated sentence by
 * sentence (so each sentence keeps the role of its Spanish one), and no translated note
 * says a forbidden expression of that language. Each problem names the dossier or the
 * case and the language. src/translations.test.js runs them on the material.
 */
import { dossierKey, says } from './chain-material'
import {
  ruleTextField,
  sentencesField,
  TRANSLATION_LANGUAGES,
  type RawRule,
  type RawVisibleField,
  type TranslationLanguage
} from './dossier-localization'
import type { ChainSolution } from './item-properties'

type TranslatedCase = { caseNumber: string; visibleData: RawVisibleField[]; chainSolutions?: Record<string, ChainSolution> }
export type TranslatedDossier = { name: string; rules: RawRule[]; cases: TranslatedCase[] }

/** The field of a solution that holds its forbidden expressions in `lang`. */
export const forbiddenField = (lang: TranslationLanguage): `forbiddenExpressions_${TranslationLanguage}` => `forbiddenExpressions_${lang}`

/** The translated note of a case in `lang`, as the participant reads it. */
const noteIn = (c: TranslatedCase, lang: TranslationLanguage): string =>
  c.visibleData.map(f => (f[sentencesField(lang)] ?? []).join(' ')).join(' ')

export function translationProblems(dossier: TranslatedDossier, languages: readonly TranslationLanguage[] = TRANSLATION_LANGUAGES): string[] {
  const key = dossierKey(dossier)
  const problems: string[] = []
  for (const lang of languages) {
    for (const rule of dossier.rules) {
      const text = rule[ruleTextField(lang)]?.trim()
      if (!text) problems.push(`${key} ${rule.id}: no text in ${lang}`)
      else if (text === rule.text_es?.trim()) problems.push(`${key} ${rule.id}: the text in ${lang} is the Spanish one`)
    }
    for (const c of dossier.cases) {
      for (const field of c.visibleData) {
        const spanish = field.sentences_es ?? []
        const translated = field[sentencesField(lang)]
        if (!translated) {
          problems.push(`${c.caseNumber}: no note in ${lang}`)
          continue
        }
        if (translated.length !== spanish.length) {
          problems.push(`${c.caseNumber}: the note has ${translated.length} sentences in ${lang} and ${spanish.length} in Spanish`)
        }
        translated.forEach((sentence, i) => {
          if (!sentence?.trim()) problems.push(`${c.caseNumber}: sentence ${i + 1} is empty in ${lang}`)
          else if (sentence.trim() === spanish[i]?.text.trim()) problems.push(`${c.caseNumber}: sentence ${i + 1} in ${lang} is the Spanish one`)
        })
      }
      const note = noteIn(c, lang)
      for (const [value, solution] of Object.entries(c.chainSolutions ?? {})) {
        const forbidden = (solution[forbiddenField(lang)] ?? []).filter(e => e.trim())
        if (forbidden.length === 0) problems.push(`${c.caseNumber} ${value}: no forbidden expressions in ${lang}`)
        for (const expression of forbidden) {
          if (says(note, expression)) problems.push(`${c.caseNumber} ${value}: the note in ${lang} says «${expression}»`)
        }
      }
    }
  }
  return problems
}
