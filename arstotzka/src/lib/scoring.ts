import prisma from './prisma'

export const FAILURE_PENALTY_SECONDS = 60
export const TIMER_EXPIRED_PENALTY_SECONDS = 60

// ---------- Pure helpers (unit-tested) ----------

export type FinalScoreInput = { baseTimeSeconds: number; failedCases: number; expiredDossiers?: number }
export type FinalScoreResult = FinalScoreInput & { penaltySeconds: number; finalScoreSeconds: number }

export function computeFinalScore(input: FinalScoreInput): FinalScoreResult {
  const failurePenalty = input.failedCases * FAILURE_PENALTY_SECONDS
  const expiredPenalty = (input.expiredDossiers ?? 0) * TIMER_EXPIRED_PENALTY_SECONDS
  const penaltySeconds = failurePenalty + expiredPenalty
  return {
    ...input,
    penaltySeconds,
    finalScoreSeconds: input.baseTimeSeconds + penaltySeconds
  }
}

export type RankableScore = {
  userId: string
  finalScoreSeconds: number
  experimentFinishedAt: Date
}

export function rankUserScores<T extends RankableScore>(scores: readonly T[]): T[] {
  return [...scores].sort((a, b) => {
    if (a.finalScoreSeconds !== b.finalScoreSeconds) return a.finalScoreSeconds - b.finalScoreSeconds
    return a.experimentFinishedAt.getTime() - b.experimentFinishedAt.getTime()
  })
}

export function isUserEligibleForLeaderboard(args: {
  experimentFinishedAt: Date | null
  completedDossierIds: ReadonlySet<string>
  allDossierIds: ReadonlySet<string>
}): boolean {
  if (!args.experimentFinishedAt) return false
  for (const id of args.allDossierIds) {
    if (!args.completedDossierIds.has(id)) return false
  }
  return true
}

// ---------- DB-touching aggregations ----------

export type DossierBreakdown = {
  dossierId: string
  dossierName: string
  orderIndex: number
  correctCases: number
  totalCases: number
  timeSeconds: number
}

export type UserScore = {
  userId: string
  username: string
  experimentFinishedAt: Date
  baseTimeSeconds: number
  failedCases: number
  penaltySeconds: number
  finalScoreSeconds: number
  perDossier: DossierBreakdown[]
}

export async function computeUserScore(userId: string): Promise<UserScore | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, experimentFinishedAt: true }
  })
  if (!user || !user.experimentFinishedAt) return null

  const dossiers = await prisma.dossier.findMany({
    select: { id: true, name: true, orderIndex: true, cases: { select: { id: true } } },
    orderBy: { orderIndex: 'asc' }
  })

  const sessions = await prisma.taskSession.findMany({
    where: { userId, taskType: 'DOSSIER', status: 'COMPLETED' },
    select: { taskId: true, elapsedTime: true, remainingTime: true }
  })
  const elapsedByDossier = new Map(sessions.map(s => [s.taskId, s.elapsedTime]))
  const expiredDossierIds = new Set(sessions.filter(s => s.remainingTime === 0).map(s => s.taskId))

  const responses = await prisma.dossierCaseResponse.findMany({
    where: { userId },
    select: { caseId: true, isCorrect: true }
  })
  const correctnessByCase = new Map(responses.map(r => [r.caseId, r.isCorrect]))

  let baseTimeSeconds = 0
  let failedCases = 0
  let expiredDossiers = 0
  const perDossier: DossierBreakdown[] = []

  for (const d of dossiers) {
    const time = elapsedByDossier.get(d.id) ?? 0
    let correct = 0
    for (const c of d.cases) {
      const ok = correctnessByCase.get(c.id)
      if (ok) correct++
      else failedCases++
    }
    if (expiredDossierIds.has(d.id)) expiredDossiers++
    baseTimeSeconds += time
    perDossier.push({
      dossierId: d.id,
      dossierName: d.name,
      orderIndex: d.orderIndex,
      correctCases: correct,
      totalCases: d.cases.length,
      timeSeconds: time
    })
  }

  const final = computeFinalScore({ baseTimeSeconds, failedCases, expiredDossiers })

  return {
    userId: user.id,
    username: user.username,
    experimentFinishedAt: user.experimentFinishedAt,
    baseTimeSeconds: final.baseTimeSeconds,
    failedCases: final.failedCases,
    penaltySeconds: final.penaltySeconds,
    finalScoreSeconds: final.finalScoreSeconds,
    perDossier
  }
}

export async function computeLeaderboard(): Promise<UserScore[]> {
  const dossiers = await prisma.dossier.findMany({ select: { id: true } })
  const allDossierIds = new Set(dossiers.map(d => d.id))

  const candidateUsers = await prisma.user.findMany({
    where: { experimentFinishedAt: { not: null } },
    select: {
      id: true,
      experimentFinishedAt: true,
      sessions: { where: { taskType: 'DOSSIER', status: 'COMPLETED' }, select: { taskId: true } }
    }
  })

  const eligibleUserIds = candidateUsers
    .filter(u =>
      isUserEligibleForLeaderboard({
        experimentFinishedAt: u.experimentFinishedAt,
        completedDossierIds: new Set(u.sessions.map(s => s.taskId)),
        allDossierIds
      })
    )
    .map(u => u.id)

  const scores = await Promise.all(eligibleUserIds.map(id => computeUserScore(id)))
  return rankUserScores(scores.filter((s): s is UserScore => s !== null))
}
