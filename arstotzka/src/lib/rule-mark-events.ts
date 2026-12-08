/**
 * Rule-marking events of a single case.
 *
 * The dashboard buffers every Pass/Fail click of the case in progress. The buffer is
 * persisted whenever the case is left unfinished (an interruption or a page unload)
 * and again when the case is submitted. Coming back to an interrupted case restores
 * both the events and the marks they leave on the panel, so the participant resumes
 * the case instead of starting it over, and no event recorded before the
 * interruption is lost.
 */
import type { Prisma, PrismaClient } from '@prisma/client'

export type RuleMark = 'PASS' | 'DENIED'

export type RuleMarkEventInput = {
  ruleId: string
  mark: RuleMark
  /** 1-based order of the mark within the case, across every lap. */
  sequence: number
  /** Total time on the case when the mark was made, across every lap. */
  elapsedMs: number
  /** Time since the current lap began. */
  sinceResumeMs: number
  lapNumber: number
  /** The rule already carried a different mark. */
  isRevision: boolean
  /** Wall-clock time of the click (epoch ms), to align it with physiological recordings. */
  occurredAt: number | null
}

type Db = PrismaClient | Prisma.TransactionClient

/** Epoch ms -> Date, rejecting anything that is not a plausible timestamp. */
export function toTimestamp(value: unknown): Date | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Marks the events leave on the panel: the last mark of each rule wins. */
export function marksFromEvents(events: readonly Pick<RuleMarkEventInput, 'ruleId' | 'mark' | 'sequence'>[]): Record<string, RuleMark> {
  const marks: Record<string, RuleMark> = {}
  for (const e of [...events].sort((a, b) => a.sequence - b.sequence)) marks[e.ruleId] = e.mark
  return marks
}

/**
 * The rule the participant has to mark next: the first one of the panel without a
 * mark, or null once every rule has one. The panel is marked in order (ADR 0006).
 */
export function nextRuleToMark(ruleIds: readonly string[], marks: Readonly<Record<string, RuleMark>>): string | null {
  return ruleIds.find(id => !marks[id]) ?? null
}

/**
 * Whether a rule of the panel can be marked: it is the next one to mark or comes
 * before it. A mark already made can always be changed, and changing it locks
 * nothing again, because the rules after it keep their marks.
 */
export function canMarkRule(ruleIds: readonly string[], marks: Readonly<Record<string, RuleMark>>, ruleId: string): boolean {
  const index = ruleIds.indexOf(ruleId)
  if (index === -1) return false
  const next = nextRuleToMark(ruleIds, marks)
  return next === null || index <= ruleIds.indexOf(next)
}

/** Replaces the stored events of a case with the given ones. Idempotent. */
export async function replaceCaseMarkEvents(db: Db, userId: string, caseId: string, events: readonly RuleMarkEventInput[]) {
  await db.caseRuleMarkEvent.deleteMany({ where: { userId, caseId } })
  if (events.length === 0) return
  await db.caseRuleMarkEvent.createMany({
    data: events.map(e => ({
      userId,
      caseId,
      ruleId: e.ruleId,
      mark: e.mark,
      sequence: e.sequence,
      elapsedMs: Math.round(e.elapsedMs),
      sinceResumeMs: Math.round(e.sinceResumeMs),
      lapNumber: e.lapNumber,
      isRevision: e.isRevision,
      occurredAt: toTimestamp(e.occurredAt)
    }))
  })
}

/** Stored events of a case, in the shape the dashboard buffers them. */
export async function loadCaseMarkEvents(db: Db, userId: string, caseId: string): Promise<RuleMarkEventInput[]> {
  const rows = await db.caseRuleMarkEvent.findMany({
    where: { userId, caseId },
    orderBy: { sequence: 'asc' }
  })
  return rows.map(r => ({
    ruleId: r.ruleId,
    mark: r.mark === 'DENIED' ? 'DENIED' : 'PASS',
    sequence: r.sequence,
    elapsedMs: r.elapsedMs,
    sinceResumeMs: r.sinceResumeMs,
    lapNumber: r.lapNumber,
    isRevision: r.isRevision,
    occurredAt: r.occurredAt ? r.occurredAt.getTime() : null
  }))
}
