/**
 * The table that translates each code name into its dossier, derived from the dossier
 * data (internal key and display name), never written by hand. A code name identifies
 * a dossier, not a condition: whether it is interrupted depends on the participant's
 * version (ADR 0003), so the table says in which version each dossier is interrupted.
 */
import { VERSIONS, isExperimentalDossier, parseExperimentFactors, type CaseSet, type Version } from '../../lib/experiment-factors'

export type CodeNameRow = {
  codeName: string
  dossierKey: string
  callLabel: string
  difficultyLabel: string
  rulesCount: number
  caseSet: CaseSet
  /** The version whose participants meet this dossier with interruptions. */
  interruptedIn: Version
}

export function buildCodeNameTable(
  dossiers: { name: string; displayName: string | null; orderIndex: number }[]
): CodeNameRow[] {
  return dossiers
    .filter(d => isExperimentalDossier(d.name))
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(d => {
      const byVersion = VERSIONS.map(version => parseExperimentFactors(d.name, version))
      const interrupted = VERSIONS.filter((_, i) => byVersion[i].interruption === 'I')
      if (interrupted.length !== 1) {
        throw new Error(`Dossier ${d.name} is interrupted in ${interrupted.length} versions, not one`)
      }
      const f = byVersion[0]
      return {
        codeName: d.displayName ?? d.name,
        dossierKey: d.name,
        callLabel: f.callLabel,
        difficultyLabel: f.difficultyLabel,
        rulesCount: Number(f.rulesCount),
        caseSet: f.caseSet as CaseSet,
        interruptedIn: interrupted[0]
      }
    })
}
