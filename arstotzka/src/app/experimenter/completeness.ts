/**
 * What is missing from a participant's data, computed from the same per-dossier data
 * the export writes (loadDossierExports). Only the 12 experimental dossiers count: the
 * warmup is practice and has neither NASA-TLX nor ratings in the analysis.
 */
import { isExperimentalDossier } from '../../lib/experiment-factors'
import { isMentalEffort } from '../../lib/mental-effort'
import type { DossierExport } from '../end-questionnaire/export-normalized'

export type GapKind = 'NASA_TLX' | 'RATING' | 'VERDICT'

export type CompletenessGap = {
  kind: GapKind
  /** Code name the participant saw. */
  dossierName: string
  dossierKey: string
  /** The case, for a missing rating or verdict. */
  caseNumber?: string
}

export type Count = { done: number; total: number }

export type Completeness = {
  /** One NASA-TLX per experimental dossier. */
  nasaTlx: Count
  /** One mental-effort rating, from 1 to 9, per experimental case. */
  ratings: Count
  /** One verdict (approve or reject) per experimental case. */
  verdicts: Count
  /** Every missing item, dossier by dossier in seed order, cases in order. */
  gaps: CompletenessGap[]
  complete: boolean
}

const hasVerdict = (decision: string) => decision === 'APPROVE' || decision === 'REJECT'

// A rating of the 9-point scale. An export gives it as text; a 0 or a 10 can only come
// from the old 0-10 scale, and is not a rating of this one.
const hasRating = (rating: number | string) =>
  String(rating).trim() !== '' && isMentalEffort(Number(rating))

export function computeCompleteness(dossiers: DossierExport[]): Completeness {
  const experimental = dossiers
    .filter(d => isExperimentalDossier(d.dossierKey || d.dossierName))
    .sort((a, b) => a.orderIndex - b.orderIndex)

  const gaps: CompletenessGap[] = []
  const nasaTlx: Count = { done: 0, total: experimental.length }
  const ratings: Count = { done: 0, total: 0 }
  const verdicts: Count = { done: 0, total: 0 }

  for (const d of experimental) {
    const where = { dossierName: d.dossierName, dossierKey: d.dossierKey ?? d.dossierName }
    for (const c of d.cases) {
      verdicts.total++
      ratings.total++
      if (hasVerdict(c.decision)) verdicts.done++
      else gaps.push({ kind: 'VERDICT', ...where, caseNumber: c.caseNumber })
      if (hasRating(c.mentalEffort)) ratings.done++
      else gaps.push({ kind: 'RATING', ...where, caseNumber: c.caseNumber })
    }
    if (d.nasaTlx) nasaTlx.done++
    else gaps.push({ kind: 'NASA_TLX', ...where })
  }

  return { nasaTlx, ratings, verdicts, gaps, complete: gaps.length === 0 }
}
