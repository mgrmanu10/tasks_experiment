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
  'DOSSIER_CHOSEN',
  'DOSSIER_CHANGE_CANCELLED',
  'DOSSIER_CHANGE_CONFIRMED',
  'DOSSIER_SUSPENDED',
  'DOSSIER_RESUMED',
  'VERDICT'
] as const

export type ParticipantEventType = typeof PARTICIPANT_EVENT_TYPES[number]

/** What each type means. The codebook is written from this. */
export const PARTICIPANT_EVENT_MEANINGS: Record<ParticipantEventType, string> = {
  DOSSIER_CHOSEN: 'Another dossier was picked in the drop-down and its confirmation opened. The dossier and case clocks pause here, and the lap in progress ends here if the change is confirmed. Detail: Dossier_Key of the dossier picked.',
  DOSSIER_CHANGE_CANCELLED: 'The change of dossier was cancelled: a cancelled change, never a suspension. The same lap goes on. Detail: Dossier_Key of the dossier that had been picked. The pause lasted from the DOSSIER_CHOSEN before it.',
  DOSSIER_CHANGE_CONFIRMED: 'The change of dossier was confirmed. Detail: Dossier_Key of the dossier picked, which starts or resumes next.',
  DOSSIER_SUSPENDED: 'The dossier in progress was left unfinished because a change of dossier was confirmed. Its lap ended at the DOSSIER_CHOSEN before it.',
  DOSSIER_RESUMED: 'A dossier left unfinished earlier opened again. Case and lap are the new lap on its case in progress.',
  VERDICT: 'Approve or Reject was clicked; the lap ends here. Detail: APPROVE | REJECT. Going "Back" from the rating and deciding again records another verdict.'
}

/** An event as the participant session records it. */
export type ParticipantEvent = {
  type: ParticipantEventType
  /** Wall-clock time it happened at (epoch ms, browser clock). */
  occurredAt: number
  /** Dossier, case and lap in progress when it happened; null when there were none. */
  dossierId: string | null
  caseId: string | null
  lapNumber: number | null
  /** The other dossier of a dossier change (its key), or the verdict. */
  detail: string | null
}

/** An event on its way to the server, with the id the browser gave it. */
export type OutgoingParticipantEvent = ParticipantEvent & { id: string }

type Db = PrismaClient | Prisma.TransactionClient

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
      return
    } catch (err) {
      const duplicate = (err as { code?: unknown }).code === 'P2002'
      if (!duplicate || attempt >= 3) throw err
    }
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
