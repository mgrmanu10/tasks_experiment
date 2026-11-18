/**
 * Data of the experimenter panel. Only the panel page calls it, after checking the
 * session cookie; it is not a server action, so no client can call it directly.
 */
import prisma from '@/lib/prisma'
import { loadDossierExports } from '@/lib/participant-export'
import { toVersion, type Version } from '@/lib/experiment-factors'
import { computeCompleteness, type Completeness } from './completeness'
import { buildCodeNameTable, type CodeNameRow } from './code-names'

export type ParticipantRow = {
  username: string
  signedUpAt: Date
  version: Version
  /** When the participant finished the experiment; null while it is unfinished. */
  finishedAt: Date | null
  hasBaseline: boolean
  completeness: Completeness
}

export async function loadExperimenterPanel(): Promise<{ participants: ParticipantRow[]; codeNames: CodeNameRow[] }> {
  const [users, allDossiers] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        username: true,
        createdAt: true,
        version: true,
        experimentFinishedAt: true,
        baselineQuestionnaire: { select: { id: true } }
      }
    }),
    prisma.dossier.findMany({
      orderBy: { orderIndex: 'asc' },
      include: { cases: { orderBy: { orderIndex: 'asc' } } }
    })
  ])
  const dossiers = allDossiers.filter(d => d.name !== 'B_T_Identities')

  const participants: ParticipantRow[] = []
  for (const user of users) {
    const { dossiers: exported } = await loadDossierExports(user.id, dossiers)
    participants.push({
      username: user.username,
      signedUpAt: user.createdAt,
      version: toVersion(user.version),
      finishedAt: user.experimentFinishedAt,
      hasBaseline: Boolean(user.baselineQuestionnaire),
      completeness: computeCompleteness(exported)
    })
  }

  return { participants, codeNames: buildCodeNameTable(dossiers) }
}
