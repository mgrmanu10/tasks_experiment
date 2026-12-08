import { isExperimentalDossier } from '../../lib/experiment-factors'

type DossierName = { id: string; name: string }

/**
 * Whether the resting baseline (the aquarium video, full screen for 2 min) follows the
 * NASA-TLX of a dossier just stored: that dossier is a warmup one and, with it, every
 * warmup dossier is complete. The baseline sits between the warmup and the first
 * experimental dossier, whatever order the two warmup dossiers were done in.
 */
export function isBaselineDue(
  dossiers: readonly DossierName[],
  completedDossierIds: Iterable<string | null>,
  justCompletedId: string
): boolean {
  const warmup = dossiers.filter(d => !isExperimentalDossier(d.name))
  if (!warmup.some(d => d.id === justCompletedId)) return false
  const completed = new Set(completedDossierIds)
  completed.add(justCompletedId)
  return warmup.every(d => completed.has(d.id))
}
