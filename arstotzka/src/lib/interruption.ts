/**
 * Persists a dossier that is being left unfinished.
 *
 * Shared by the two ways a dossier can be left: switching to another dossier (server
 * action) and closing or reloading the page (beacon to /api/interruption). Both must
 * store the same things, otherwise a reload would lose what a switch keeps.
 *
 * A reload can deliver the same interruption twice and in either order: the beacon,
 * and the copy the page keeps in localStorage and re-sends once it has reloaded,
 * because the beacon may land after the reloaded page has already been rendered. The
 * lap's wall-clock start identifies the interruption, so the second delivery is
 * ignored. That matters most when the beacon is the late one: applying it would roll
 * the marks and the clock back over whatever the participant did after reloading.
 */
import prisma from '@/lib/prisma'
import { replaceCaseMarkEvents, toTimestamp, type RuleMarkEventInput } from '@/lib/rule-mark-events'
import { recordParticipantEvents, type OutgoingParticipantEvent } from '@/lib/participant-events'

export type InterruptionInput = {
  sessionId: string
  remainingTime: number
  elapsedTime: number
  currentCaseIndex: number
  /** Case in progress when the dossier was left, if any. */
  caseId?: string
  /** Duration of the lap that just ended, in ms. */
  caseTimeMs?: number
  /** Marks made on the case so far; restored when the participant comes back. */
  ruleMarkEvents?: RuleMarkEventInput[]
  /** Wall-clock bounds (epoch ms) of the lap that just ended. */
  lapStartedAt?: number | null
  lapEndedAt?: number | null
  /** Events still queued in the browser, the suspension among them. */
  events?: OutgoingParticipantEvent[]
}

/** Returns false when the interruption had already been recorded. */
export async function recordInterruption(userId: string, input: InterruptionInput): Promise<boolean> {
  const lapStartedAt = toTimestamp(input.lapStartedAt)

  return prisma.$transaction(async tx => {
    // The suspension and the events that record it are stored together, or not at
    // all. Events already stored by an earlier delivery are ignored.
    await recordParticipantEvents(tx, userId, input.events)

    if (input.caseId && lapStartedAt) {
      const alreadyRecorded = await tx.caseTimeLap.findFirst({
        where: { userId, caseId: input.caseId, startedAt: lapStartedAt },
        select: { id: true }
      })
      if (alreadyRecorded) return false
    }

    // The case already has its verdict: a reload with the rating open whose verdict got
    // to the server after all (#54), or a finished dossier that only owes its NASA-TLX.
    // The verdict already stored the dossier where it goes on from, and time spent on the
    // rating or the questionnaire is not work on the case: nothing else is recorded.
    // Writing the session here would send the participant back to the answered case.
    if (input.caseId) {
      const alreadyAnswered = await tx.dossierCaseResponse.findUnique({
        where: { userId_caseId: { userId, caseId: input.caseId } },
        select: { id: true }
      })
      if (alreadyAnswered) return true
    }

    const updated = await tx.taskSession.updateMany({
      where: { id: input.sessionId, userId },
      data: {
        status: 'INTERRUPTED',
        remainingTime: input.remainingTime,
        elapsedTime: input.elapsedTime,
        currentCaseIndex: input.currentCaseIndex
      }
    })
    // No such session for this participant (e.g. their progress was reset while the
    // page was open): writing its marks and lap would resurrect stale data.
    if (updated.count === 0) return false

    if (!input.caseId) return true

    if (Array.isArray(input.ruleMarkEvents)) {
      await replaceCaseMarkEvents(tx, userId, input.caseId, input.ruleMarkEvents)
    }

    if (typeof input.caseTimeMs === 'number' && input.caseTimeMs > 0) {
      const existingCount = await tx.caseTimeLap.count({
        where: { userId, caseId: input.caseId }
      })
      await tx.caseTimeLap.create({
        data: {
          userId,
          caseId: input.caseId,
          sessionId: input.sessionId,
          lapNumber: existingCount + 1,
          sessionTimeMs: Math.round(input.caseTimeMs),
          startedAt: lapStartedAt,
          endedAt: toTimestamp(input.lapEndedAt)
        }
      })
    }
    return true
  })
}
