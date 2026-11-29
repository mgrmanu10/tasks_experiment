import { inTimeOrder } from './participant-events'

/**
 * Why a lap of a case ended: the verdict, the suspension of a confirmed change of
 * dossier (SWITCH), a page reload or a logout.
 */
export type LapEndReason = 'VERDICT' | 'SWITCH' | 'RELOAD' | 'LOGOUT'

/** An entry of the event log, with the case and lap in progress when it happened. */
export type LapEvent = {
  type: string
  occurredAt: string
  caseNumber: string | null
  lapNumber: number | null
  detail: string | null
}

const keyOf = (caseNumber: string, lapNumber: number) => `${caseNumber}#${lapNumber}`

/**
 * Why each lap ended, by case and lap, read from the event log. A verdict whose rating
 * is taken back (RATING_BACK) does not end the lap, which goes on; a reload with the
 * rating open comes after the verdict that ended the lap, and does not change it.
 */
export function lapEndReasons(events: readonly LapEvent[]): Map<string, LapEndReason> {
  const reasons = new Map<string, LapEndReason>()
  for (const e of inTimeOrder(events)) {
    if (e.caseNumber === null || e.lapNumber === null) continue
    const key = keyOf(e.caseNumber, e.lapNumber)
    switch (e.type) {
      case 'VERDICT':
        reasons.set(key, 'VERDICT')
        break
      case 'RATING_BACK':
        if (reasons.get(key) === 'VERDICT') reasons.delete(key)
        break
      case 'DOSSIER_SUSPENDED':
        // A logout carries its detail; the suspension of a change of dossier, none.
        reasons.set(key, e.detail === 'LOGOUT' ? 'LOGOUT' : 'SWITCH')
        break
      case 'PAGE_RELOADED':
        if (reasons.get(key) !== 'VERDICT') reasons.set(key, 'RELOAD')
        break
    }
  }
  return reasons
}

export type Laps = {
  /** Why the lap ended; undefined when the log does not say (an older session, a crash). */
  endReason: (caseNumber: string, lapNumber: number) => LapEndReason | undefined
  /** Whether the lap resumes the case after a suspension by a change of dossier. */
  isResumption: (caseNumber: string, lapNumber: number) => boolean
  /** Whether the case was suspended by a change of dossier and resumed at least once. */
  interrupted: (c: CaseLaps) => boolean
  /**
   * Times the case was suspended by a change of dossier and resumed, as Suspensions of
   * full_experiment.csv: 0 when it was not interrupted, whatever its reloads or logouts.
   */
  suspensions: (c: CaseLaps) => number
}

type CaseLaps = { caseNumber: string; laps: { lapNumber: number }[]; interruptionFlag: boolean }

/**
 * The laps of a participant, read from their event log. Only a lap that follows a
 * change of dossier is a resumption: the lap after a reload or a logout is a technical
 * break, with no interruption behind it, and stays out of the resumption measures.
 * Without an event log (data recorded before it existed) every lap after the first
 * counts, as it did then, and a case is interrupted when the database says so.
 */
export function lapsOf(events: readonly LapEvent[] | undefined): Laps {
  const hasLog = (events?.length ?? 0) > 0
  const reasons = lapEndReasons(events ?? [])
  const endReason = (caseNumber: string, lapNumber: number) => reasons.get(keyOf(caseNumber, lapNumber))
  const isResumption = (caseNumber: string, lapNumber: number) => {
    if (lapNumber <= 1) return false
    if (!hasLog) return true
    return endReason(caseNumber, lapNumber - 1) === 'SWITCH'
  }
  const interrupted = (c: CaseLaps) =>
    hasLog ? c.laps.some(l => isResumption(c.caseNumber, l.lapNumber)) : c.interruptionFlag
  return {
    endReason,
    isResumption,
    interrupted,
    suspensions: c => (interrupted(c) ? c.laps.filter(l => isResumption(c.caseNumber, l.lapNumber)).length : 0)
  }
}
