/**
 * Part 2 of the NASA-TLX, the weighting. In each of the 15 pairs of the six subscales the
 * participant picks the one that was the more important source of workload; a subscale's
 * weight is how many times it was picked, from 0 to 5, and the six weights add up to 15.
 *
 * The questionnaires of the dashboard and of the warm-up both ask the pairs from here.
 *
 * From the second experimental dossier on, the participant can load the weighting of the
 * last experimental NASA-TLX sent instead of clicking the 15 pairs again (#79). The warm-up
 * is always answered by hand and never counts as the previous weighting. The previous
 * weighting is only kept in the page: it is neither stored nor exported.
 */

import { isExperimentalDossier } from './experiment-factors'

/** The six subscales of the NASA-TLX. */
export type TlxSubscale = 'mental' | 'physical' | 'temporal' | 'performance' | 'effort' | 'frustration'

/** The 15 pairs, in the order they are shown. */
export const TLX_PAIRS: readonly (readonly [TlxSubscale, TlxSubscale])[] = [
  ['mental', 'physical'], ['mental', 'temporal'], ['mental', 'performance'], ['mental', 'effort'], ['mental', 'frustration'],
  ['physical', 'temporal'], ['physical', 'performance'], ['physical', 'effort'], ['physical', 'frustration'],
  ['temporal', 'performance'], ['temporal', 'effort'], ['temporal', 'frustration'],
  ['performance', 'effort'], ['performance', 'frustration'],
  ['effort', 'frustration']
]

/** The subscale picked in each pair, by the position of the pair; a pair not answered yet is missing. */
export type TlxWeighting = Partial<Record<number, TlxSubscale>>

/** The weight of each subscale: how many times it was picked. */
export function tlxWeights(weighting: TlxWeighting): Record<TlxSubscale, number> {
  const weights: Record<TlxSubscale, number> = { mental: 0, physical: 0, temporal: 0, performance: 0, effort: 0, frustration: 0 }
  TLX_PAIRS.forEach((_, i) => {
    const picked = weighting[i]
    if (picked) weights[picked] += 1
  })
  return weights
}

/** True once every one of the 15 pairs has its pick. */
export function isTlxWeightingComplete(weighting: TlxWeighting): boolean {
  return TLX_PAIRS.every((_, i) => weighting[i] !== undefined)
}

/**
 * The weighting once the participant loads the one of the last questionnaire sent: all 15
 * pairs as they were answered then; it replaces whatever was marked in this one. It is a copy,
 * so changing a pair afterwards leaves the previous weighting as it was.
 */
export function loadPreviousTlxWeighting(previous: TlxWeighting): TlxWeighting {
  return { ...previous }
}

/** Whether the NASA-TLX of a dossier, by its internal name, offers to load the previous weighting. */
export function offersPreviousTlxWeighting(dossierName: string): boolean {
  return isExperimentalDossier(dossierName)
}

/**
 * The previous weighting once a NASA-TLX is sent: the one just sent if it rated an
 * experimental dossier; after a warm-up one, the previous weighting stays as it was.
 */
export function previousTlxWeightingAfter(
  previous: TlxWeighting | null,
  dossierName: string,
  sent: TlxWeighting
): TlxWeighting | null {
  return offersPreviousTlxWeighting(dossierName) ? { ...sent } : previous
}
