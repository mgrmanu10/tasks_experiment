/**
 * Event log of the participant session: what happens on the dashboard and when, so a
 * participant session can be reconstructed and aligned with the UI log, the ECG and
 * the eye tracking.
 *
 * The participant session (app/dashboard/participant-session.ts) records the events.
 * The browser queues them, gives each one an id, and sends them with a call the
 * dashboard makes anyway (a suspension, a verdict, the unload beacon), or on their own
 * when none is due. The server keeps one row per id, so an event delivered twice, as a
 * reload does with whatever was still queued, is stored once.
 */
import type { Prisma, PrismaClient } from '@prisma/client'
import { toTimestamp } from './rule-mark-events'

/**
 * Closed vocabulary. The order is also the order in which events that share a
 * timestamp are listed: a confirmed change and the suspension it causes happen
 * together.
 */
export const PARTICIPANT_EVENT_TYPES = [
  'EXPERIMENT_STARTED',
  'DOSSIER_CHOSEN',
  'DOSSIER_CHANGE_CANCELLED',
  'DOSSIER_CHANGE_CONFIRMED',
  'DOSSIER_SUSPENDED',
  'DOSSIER_RESUMED',
  'DOSSIER_TIME_UP',
  'VERDICT',
  'RATING_OPENED',
  'RATING_BACK',
  'RATING_CONFIRMED',
  'NASA_TLX_OPENED',
  'NASA_TLX_SUBMITTED',
  'PAGE_RELOADED',
  'BOSS_MESSAGE_SENT',
  'EXPERIMENT_FINISHED'
] as const

export type ParticipantEventType = typeof PARTICIPANT_EVENT_TYPES[number]

/** What each type means. The codebook is written from this. */
export const PARTICIPANT_EVENT_MEANINGS: Record<ParticipantEventType, string> = {
  EXPERIMENT_STARTED: 'The baseline questionnaire was sent and the experiment clock started. Recorded by the server, at the start time the experiment clock counts from. Outside any dossier.',
  DOSSIER_CHOSEN: 'Another dossier was picked in the drop-down and its confirmation opened. The dossier and case clocks pause here, and the lap in progress ends here if the change is confirmed. Detail: Dossier_Key of the dossier picked.',
  DOSSIER_CHANGE_CANCELLED: 'The change of dossier was cancelled: a cancelled change, never a suspension. The same lap goes on. Detail: Dossier_Key of the dossier that had been picked. The pause lasted from the DOSSIER_CHOSEN before it.',
  DOSSIER_CHANGE_CONFIRMED: 'The change of dossier was confirmed. Detail: Dossier_Key of the dossier picked, which starts or resumes next.',
  DOSSIER_SUSPENDED: 'The dossier in progress was left unfinished because a change of dossier was confirmed: its lap ended at the DOSSIER_CHOSEN before it. With Detail LOGOUT, because the participant logged out mid-case instead: its lap ended at this event, and the DOSSIER_RESUMED that follows closes the gap.',
  DOSSIER_RESUMED: 'A dossier left unfinished earlier opened again. Case and lap are the new lap on its case in progress.',
  DOSSIER_TIME_UP: 'The 180 s countdown of the dossier reached 0, at that instant of real time on the dossier, even if the screen noticed later. Recorded once per dossier, and it sets Timed_Out in dossiers.csv. The hidden time keeps counting; such dossiers are not comparable. The countdown goes on from whole seconds after each suspension or reload, so each one can shift this instant by under a second.',
  VERDICT: 'Approve or Reject was clicked; the lap ends here. Detail: APPROVE | REJECT. Going "Back" from the rating and deciding again records another verdict.',
  RATING_OPENED: 'The mental-effort rating of the case showed, after the stamp of the verdict. It opens again if saving the verdict fails.',
  RATING_BACK: '"Back" was clicked in the rating, to change a mark: the same lap goes on.',
  RATING_CONFIRMED: 'The rating was confirmed and the verdict sent to be saved. Detail: the rating, 1-9. The next case starts once it is saved.',
  NASA_TLX_OPENED: 'The NASA-TLX of a finished dossier showed. Dossier and case: the dossier it rates and its last case. It opens again if the page is reloaded before it is sent.',
  NASA_TLX_SUBMITTED: 'The NASA-TLX was sent. Dossier and case as in NASA_TLX_OPENED.',
  PAGE_RELOADED: 'The page was reloaded or closed during the experiment. With a dossier in progress, the DOSSIER_RESUMED that follows closes the gap.',
  BOSS_MESSAGE_SENT: 'Reserved for the boss messages sent to Microsoft Teams by the platform. Not in use yet.',
  EXPERIMENT_FINISHED: 'Every dossier was done and the experiment ended (browser clock). Outside any dossier.'
}

/** An event as the participant session records it. */
export type ParticipantEvent = {
  type: ParticipantEventType
  /** Wall-clock time it happened at (epoch ms): the browser's, the server's for EXPERIMENT_STARTED. */
  occurredAt: number
  /**
   * Where it sits: the dossier, case and lap in progress (the participant session says
   * which for each event); all null for the start and end of the experiment.
   */
  dossierId: string | null
  caseId: string | null
  lapNumber: number | null
  /** The dossier picked in a dossier change (its key), the verdict, or the rating given. */
  detail: string | null
}

/** Where an event sits. */
export type EventPlace = Pick<ParticipantEvent, 'dossierId' | 'caseId' | 'lapNumber'>

/** The place of the start and end of the experiment, which sit in no dossier. */
export const NOWHERE: EventPlace = { dossierId: null, caseId: null, lapNumber: null }

export function participantEvent(
  type: ParticipantEventType,
  occurredAt: number,
  place: EventPlace = NOWHERE,
  detail: string | null = null
): ParticipantEvent {
  return { type, occurredAt, ...place, detail }
}

/**
 * The events in the order they happened (ISO 8601 UTC times), as a new list. Events that
 * share a timestamp, such as a confirmed change and the suspension it causes, follow the
 * order of the vocabulary, which is the order they happen in.
 */
export function inTimeOrder<E extends { type: string; occurredAt: string }>(events: readonly E[]): E[] {
  const rank = (type: string) => {
    const index = (PARTICIPANT_EVENT_TYPES as readonly string[]).indexOf(type)
    return index === -1 ? PARTICIPANT_EVENT_TYPES.length : index
  }
  return [...events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || rank(a.type) - rank(b.type))
}

/** An event on its way to the server, with its id: the browser's, the server's for EXPERIMENT_STARTED. */
export type OutgoingParticipantEvent = ParticipantEvent & { id: string }

type Db = PrismaClient | Prisma.TransactionClient

/**
 * When the participant finished the experiment, by the browser clock: the first
 * EXPERIMENT_FINISHED stored. Null while none is stored.
 */
export async function findExperimentFinish(db: Db, userId: string): Promise<Date | null> {
  const finished = await db.participantEvent.findFirst({
    where: { userId, type: 'EXPERIMENT_FINISHED' },
    orderBy: { occurredAt: 'asc' },
    select: { occurredAt: true }
  })
  return finished?.occurredAt ?? null
}

/** An event as it is stored. */
type EventRow = Omit<OutgoingParticipantEvent, 'occurredAt'> & { occurredAt: Date }

const EVENT_ID = /^[A-Za-z0-9-]{8,64}$/

function optionalText(value: unknown, maxLength: number): string | null {
  return typeof value === 'string' && value.length > 0 ? value.slice(0, maxLength) : null
}

function isEventType(value: unknown): value is ParticipantEventType {
  return (PARTICIPANT_EVENT_TYPES as readonly unknown[]).includes(value)
}

/** The well-formed events of what the browser sent; anything else is dropped. */
function parseEvents(value: unknown): EventRow[] {
  if (!Array.isArray(value)) return []
  const rows: EventRow[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const e = item as Record<string, unknown>
    const occurredAt = toTimestamp(e.occurredAt)
    if (typeof e.id !== 'string' || !EVENT_ID.test(e.id) || seen.has(e.id)) continue
    if (!isEventType(e.type) || !occurredAt) continue
    seen.add(e.id)
    rows.push({
      id: e.id,
      type: e.type,
      occurredAt,
      dossierId: optionalText(e.dossierId, 64),
      caseId: optionalText(e.caseId, 64),
      lapNumber: typeof e.lapNumber === 'number' && Number.isInteger(e.lapNumber) && e.lapNumber > 0 ? e.lapNumber : null,
      detail: optionalText(e.detail, 200)
    })
  }
  return rows
}

/**
 * Stores the events the browser sent, once each: those already stored are ignored.
 * The same event can arrive twice at the same time (the unload beacon and the copy the
 * reloaded page re-sends); the request that loses that race finds them stored and
 * looks again. Pass the transaction of the write the events go with, so that both are
 * stored or neither is.
 *
 * A time-up also flags its dossier session as timed out, at the instant it happened,
 * whichever call brings the event: dossiers.csv and events.csv never disagree.
 */
export async function recordParticipantEvents(db: Db, userId: string, events: unknown): Promise<void> {
  const rows = parseEvents(events)
  for (let attempt = 1; rows.length > 0; attempt++) {
    const stored = await db.participantEvent.findMany({
      where: { id: { in: rows.map(r => r.id) } },
      select: { id: true }
    })
    const storedIds = new Set(stored.map(s => s.id))
    const fresh = rows.filter(r => !storedIds.has(r.id))
    if (fresh.length === 0) return
    try {
      await db.participantEvent.createMany({ data: fresh.map(r => ({ ...r, userId })) })
    } catch (err) {
      const duplicate = (err as { code?: unknown }).code === 'P2002'
      if (!duplicate || attempt >= 3) throw err
      continue
    }
    for (const timeUp of fresh.filter(r => r.type === 'DOSSIER_TIME_UP' && r.dossierId !== null)) {
      await db.taskSession.updateMany({
        where: { userId, dossierId: timeUp.dossierId, timedOut: false },
        data: { timedOut: true, timedOutAt: timeUp.occurredAt }
      })
    }
    return
  }
}

/**
 * The participant's event log as the export reads it: each dossier and case resolved
 * to its order index and case number, which is how every exported file names them.
 */
export async function loadEventsForExport(
  db: Db,
  userId: string,
  dossiers: { id: string; orderIndex: number; cases: { id: string; caseNumber: string }[] }[]
) {
  const orderIndexOf = new Map(dossiers.map(d => [d.id, d.orderIndex]))
  const caseNumberOf = new Map(dossiers.flatMap(d => d.cases.map(c => [c.id, c.caseNumber] as const)))
  const rows = await db.participantEvent.findMany({ where: { userId } })
  return rows.map(e => ({
    type: e.type,
    occurredAt: e.occurredAt.toISOString(),
    dossierOrderIndex: e.dossierId === null ? null : orderIndexOf.get(e.dossierId) ?? null,
    caseNumber: e.caseId === null ? null : caseNumberOf.get(e.caseId) ?? null,
    lapNumber: e.lapNumber,
    detail: e.detail
  }))
}
