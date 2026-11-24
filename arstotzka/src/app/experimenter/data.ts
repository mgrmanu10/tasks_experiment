/**
 * Data of the experimenter panel. Only the panel page calls it, after checking the
 * session cookie; it is not a server action, so no client can call it directly.
 */
import prisma from '@/lib/prisma'
import { loadDossierExports } from '@/lib/participant-export'
import { canSetVersion, nextVersion, toVersion, type Version } from '@/lib/experiment-factors'
import { computeCompleteness, type Completeness } from './completeness'
import { buildCodeNameTable, type CodeNameRow } from './code-names'

export type ParticipantRow = {
  username: string
  signedUpAt: Date
  version: Version
  /** Whether the experimenter can still set the version: no experimental dossier started. */
  versionEditable: boolean
  /** When the participant finished the experiment; null while it is unfinished. */
  finishedAt: Date | null
  hasBaseline: boolean
  completeness: Completeness
}

export type ExperimenterPanel = {
  participants: ParticipantRow[]
  /**
   * The version the next participant to sign up will get: signups alternate A and B
   * by their count, test signups included. The experimenter reads it before the
   * session and passes it to messages.py.
   */
  nextSignupVersion: Version
  codeNames: CodeNameRow[]
}

export async function loadExperimenterPanel(): Promise<ExperimenterPanel> {
  const [users, dossiers] = await Promise.all([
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

  const participants: ParticipantRow[] = []
  for (const user of users) {
    const { dossiers: exported } = await loadDossierExports(user.id, dossiers)
    participants.push({
      username: user.username,
      signedUpAt: user.createdAt,
      version: toVersion(user.version),
      versionEditable: canSetVersion(exported.filter(d => d.sessionStatus !== 'NOT_STARTED').map(d => d.dossierKey ?? d.dossierName)),
      finishedAt: user.experimentFinishedAt,
      hasBaseline: Boolean(user.baselineQuestionnaire),
      completeness: computeCompleteness(exported)
    })
  }

  // Every user, as the signup counts them.
  return { participants, nextSignupVersion: nextVersion(users.length), codeNames: buildCodeNameTable(dossiers) }
}
