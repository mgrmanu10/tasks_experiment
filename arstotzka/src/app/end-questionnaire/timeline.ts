/**
 * Timeline of each dossier, for the participant's PDF: the events of the participant
 * session that sit in the dossier, in the order they happened, each with its time and
 * how long it lasted until the next one. A dossier entered through a change starts with
 * that change confirmed, which the log places in the dossier left. Rule marks are not in
 * it; they stay in rule_events.csv. This only prepares the list; the PDF draws it.
 */
import { inTimeOrder } from '../../lib/participant-events'
import type { DossierExport, EventExport } from './export-normalized'

export type TimelineEntry = Omit<EventExport, 'dossierOrderIndex'> & {
  /**
   * Time until the next event of the same dossier, in ms: for a dossier picked, the pause
   * until the change was confirmed or cancelled; for a suspension, the time away until a
   * change led back to the dossier or it was picked again from the list. Null for the
   * last event of the dossier.
   */
  durationMs: number | null
}

export type DossierTimeline = { orderIndex: number; entries: TimelineEntry[] }

type TimelineDossier = Pick<DossierExport, 'orderIndex' | 'dossierKey' | 'dossierName'>

/** One timeline per dossier, in the order the dossiers are given; empty when nothing happened in it. */
export function buildDossierTimelines(input: { dossiers: TimelineDossier[]; events?: EventExport[] }): DossierTimeline[] {
  const events = inTimeOrder(input.events ?? [])
  const nameOfKey = new Map(input.dossiers.flatMap(d => (d.dossierKey ? [[d.dossierKey, d.dossierName] as const] : [])))

  return input.dossiers.map(dossier => {
    const dossierEvents = events.flatMap(({ dossierOrderIndex, ...event }) => {
      if (dossierOrderIndex === dossier.orderIndex) {
        // A dossier picked is named as the participant saw it; picking this very dossier needs no detail.
        const detail = event.detail === null || event.detail === dossier.dossierKey ? null : nameOfKey.get(event.detail) ?? event.detail
        return [{ ...event, detail }]
      }
      if (event.type === 'DOSSIER_CHANGE_CONFIRMED' && event.detail === dossier.dossierKey) {
        // The change that led here; its case and lap are those of the dossier left.
        return [{ ...event, caseNumber: null, lapNumber: null, detail: null }]
      }
      return []
    })
    const entries = dossierEvents.map((event, i): TimelineEntry => {
      const next = dossierEvents[i + 1]
      return { ...event, durationMs: next ? Date.parse(next.occurredAt) - Date.parse(event.occurredAt) : null }
    })
    return { orderIndex: dossier.orderIndex, entries }
  })
}
