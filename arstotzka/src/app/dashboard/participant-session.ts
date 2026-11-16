/**
 * Participant session: what the participant is doing on the dashboard, and the three
 * clocks that follow it (experiment, dossier and case).
 *
 * Pure: it never reads the system clock, the browser or the database. Every action
 * comes with the wall-clock time it happened at, and every reading is taken at a time
 * the caller passes in.
 *
 * The three clocks share one representation: the time accumulated so far plus the
 * moment the clock has been running since. They measure real time whatever the screen
 * does; the screen refresh only repaints, it never adds time. That keeps the 180 s
 * countdown right when the browser throttles its timers in the background, for
 * example while the participant reads the boss in Teams.
 *
 * Every action also returns the events it records (lib/participant-events.ts), placed
 * in the dossier, case and lap in progress.
 */

import type { ParticipantEvent, ParticipantEventType } from '../../lib/participant-events'

export type Clock = {
  /** Time measured before the current run, in ms. */
  accumulatedMs: number
  /** Wall-clock time (epoch ms) the clock has been running since; null while it is stopped. */
  runningSince: number | null
}

/** What the participant is doing, which decides which clocks run. */
export type SessionPhase = 'noDossier' | 'working' | 'rating' | 'choosing' | 'nasaTlx' | 'finished'

type CaseInProgress = {
  /** 0-based position of the case in its dossier. */
  index: number
  /** Time on the case, across all its laps. */
  clock: Clock
  /** Time of the laps before the current one. */
  previousLapsMs: number
  /** 1-based number of the current lap. */
  lapNumber: number
  /** Wall-clock bounds (epoch ms) of the current lap; it has no end while it goes on. */
  lapStartedAt: number
  lapEndedAt: number | null
}

type OpenDossier = {
  dossierId: string
  /** Ids of the dossier's cases, in order. */
  caseIds: string[]
  timeLimitSecs: number
  /** Time spent on the dossier: the 180 s countdown counts down from its limit. */
  clock: Clock
  case: CaseInProgress
}

export type ParticipantSession = {
  phase: SessionPhase
  experiment: Clock
  dossier: OpenDossier | null
  /** Key of the dossier picked in the drop-down while its confirmation is open. */
  choice: string | null
}

/** A dossier being started or resumed, as the server stores it. */
export type DossierToOpen = {
  dossierId: string
  /** Ids of the dossier's cases, in order. */
  caseIds: string[]
  /** Case in progress, 0-based. */
  caseIndex: number
  /** The dossier's time budget (180 s). */
  timeLimitSecs: number
  /** Time already spent on the dossier, in s. */
  elapsedSecs: number
  /** Time of the stored laps of the case in progress, in ms. */
  previousLapsMs: number
  /** Number of stored laps of the case in progress. */
  previousLapCount: number
  /** The dossier was started before and left unfinished. */
  resumed: boolean
}

export type SessionAction =
  /** A dossier starts, or resumes where it was left. */
  | { type: 'openDossier'; dossier: DossierToOpen }
  /** Approve or Reject: the 0-10 rating opens. */
  | { type: 'giveVerdict'; decision: 'APPROVE' | 'REJECT' }
  /** "Back" from the rating, to change a mark: the same lap goes on. */
  | { type: 'backFromRating' }
  /** The rating is confirmed and the verdict saved. */
  | { type: 'confirmRating' }
  /** After the NASA-TLX, the participant goes back to the list of dossiers. */
  | { type: 'closeDossier' }
  /**
   * Another dossier is picked in the drop-down and its confirmation opens. Nothing is
   * suspended yet: the lap to suspend ends here, but it is only stored on confirmation.
   */
  | { type: 'chooseDossier'; chosenDossierKey: string }
  /** The confirmation is cancelled: a cancelled change, not a suspension. The same lap goes on. */
  | { type: 'cancelDossierChange' }
  /**
   * The change is confirmed: the dossier in progress, if any, is suspended. It stays
   * paused, its lap ended at the choice, until the chosen dossier opens.
   */
  | { type: 'confirmDossierChange' }
  /** Every dossier is done. */
  | { type: 'finishExperiment' }

/** The session an action leads to, and the events it records. */
export type SessionStep = { state: ParticipantSession; events: ParticipantEvent[] }

export type SessionReading = {
  experimentMs: number
  dossier: { remainingSecs: number; elapsedSecs: number } | null
  case: {
    index: number
    /** Time on the case, across all its laps. */
    elapsedMs: number
    /** Time of the current lap alone. */
    lapMs: number
    lapNumber: number
    lapStartedAt: number
    lapEndedAt: number | null
  } | null
}

function clockMs(clock: Clock, at: number): number {
  if (clock.runningSince === null) return clock.accumulatedMs
  return clock.accumulatedMs + Math.max(0, at - clock.runningSince)
}

function startClock(clock: Clock, at: number): Clock {
  return clock.runningSince === null ? { accumulatedMs: clock.accumulatedMs, runningSince: at } : clock
}

function stopClock(clock: Clock, at: number): Clock {
  return clock.runningSince === null ? clock : { accumulatedMs: clockMs(clock, at), runningSince: null }
}

/** Work on the case stops: the dossier and case clocks pause and the lap ends. */
function pauseCaseWork(open: OpenDossier, at: number): OpenDossier {
  return { ...open, clock: stopClock(open.clock, at), case: { ...open.case, clock: stopClock(open.case.clock, at), lapEndedAt: at } }
}

/** Work on the case goes on in the same lap: the dossier and case clocks run again. */
function resumeCaseWork(open: OpenDossier, at: number): OpenDossier {
  return { ...open, clock: startClock(open.clock, at), case: { ...open.case, clock: startClock(open.case.clock, at), lapEndedAt: null } }
}

/** A lap on a case starts: the case clock goes on from the time of its stored laps. */
function startLap(index: number, previousLapsMs: number, previousLapCount: number, at: number): CaseInProgress {
  return {
    index,
    clock: { accumulatedMs: previousLapsMs, runningSince: at },
    previousLapsMs,
    lapNumber: previousLapCount + 1,
    lapStartedAt: at,
    lapEndedAt: null
  }
}

/** The session as the dashboard finds it when the page loads. */
export function loadSession(
  stored: { experiment: Clock; finished: boolean; awaitingNasaTlx: boolean },
  at: number
): ParticipantSession {
  if (stored.finished) return { phase: 'finished', experiment: stopClock(stored.experiment, at), dossier: null, choice: null }
  // A finished dossier that still owes its NASA-TLX is asked for before anything else,
  // and the questionnaire does not count as experiment time.
  if (stored.awaitingNasaTlx) return { phase: 'nasaTlx', experiment: stopClock(stored.experiment, at), dossier: null, choice: null }
  return { phase: 'noDossier', experiment: startClock(stored.experiment, at), dossier: null, choice: null }
}

/** An event placed in the dossier, case and lap in progress, if any. */
function eventIn(state: ParticipantSession, type: ParticipantEventType, at: number, detail: string | null = null): ParticipantEvent {
  const open = state.dossier
  return {
    type,
    occurredAt: at,
    dossierId: open?.dossierId ?? null,
    caseId: open ? open.caseIds[open.case.index] ?? null : null,
    lapNumber: open?.case.lapNumber ?? null,
    detail
  }
}

const unchanged = (state: ParticipantSession): SessionStep => ({ state, events: [] })

export function applySessionAction(state: ParticipantSession, action: SessionAction, at: number): SessionStep {
  switch (action.type) {
    case 'openDossier': {
      const toOpen = action.dossier
      const next: ParticipantSession = {
        phase: 'working',
        experiment: startClock(state.experiment, at),
        dossier: {
          dossierId: toOpen.dossierId,
          caseIds: toOpen.caseIds,
          timeLimitSecs: toOpen.timeLimitSecs,
          clock: { accumulatedMs: toOpen.elapsedSecs * 1000, runningSince: at },
          case: startLap(toOpen.caseIndex, toOpen.previousLapsMs, toOpen.previousLapCount, at)
        },
        choice: null
      }
      return { state: next, events: toOpen.resumed ? [eventIn(next, 'DOSSIER_RESUMED', at)] : [] }
    }

    case 'giveVerdict': {
      if (state.phase !== 'working' || !state.dossier) return unchanged(state)
      const next: ParticipantSession = {
        ...state,
        phase: 'rating',
        experiment: stopClock(state.experiment, at),
        dossier: pauseCaseWork(state.dossier, at)
      }
      return { state: next, events: [eventIn(state, 'VERDICT', at, action.decision)] }
    }

    case 'backFromRating': {
      if (state.phase !== 'rating' || !state.dossier) return unchanged(state)
      const next: ParticipantSession = {
        ...state,
        phase: 'working',
        experiment: startClock(state.experiment, at),
        dossier: resumeCaseWork(state.dossier, at)
      }
      return { state: next, events: [] }
    }

    case 'confirmRating': {
      if (state.phase !== 'rating' || !state.dossier) return unchanged(state)
      const open = state.dossier
      // The last case finishes the dossier: its clocks stay where they stopped and the
      // NASA-TLX follows, with the experiment clock still paused.
      if (open.case.index >= open.caseIds.length - 1) return { state: { ...state, phase: 'nasaTlx' }, events: [] }
      const next: ParticipantSession = {
        ...state,
        phase: 'working',
        experiment: startClock(state.experiment, at),
        dossier: { ...open, clock: startClock(open.clock, at), case: startLap(open.case.index + 1, 0, 0, at) }
      }
      return { state: next, events: [] }
    }

    case 'closeDossier': {
      if (state.phase !== 'nasaTlx') return unchanged(state)
      return { state: { phase: 'noDossier', experiment: startClock(state.experiment, at), dossier: null, choice: null }, events: [] }
    }

    case 'chooseDossier': {
      if (state.choice !== null) return unchanged(state)
      const chosen = action.chosenDossierKey
      const events = [eventIn(state, 'DOSSIER_CHOSEN', at, chosen)]
      // With a dossier in progress its clocks pause; with none, only the choice is kept.
      if (state.phase === 'working' && state.dossier) {
        return { state: { ...state, phase: 'choosing', dossier: pauseCaseWork(state.dossier, at), choice: chosen }, events }
      }
      if (state.phase === 'noDossier') return { state: { ...state, choice: chosen }, events }
      return unchanged(state)
    }

    case 'cancelDossierChange': {
      if (state.choice === null) return unchanged(state)
      const events = [eventIn(state, 'DOSSIER_CHANGE_CANCELLED', at, state.choice)]
      const dossier = state.phase === 'choosing' && state.dossier ? resumeCaseWork(state.dossier, at) : state.dossier
      const phase = state.phase === 'choosing' ? 'working' : state.phase
      return { state: { ...state, phase, dossier, choice: null }, events }
    }

    case 'confirmDossierChange': {
      if (state.choice === null) return unchanged(state)
      const events = [eventIn(state, 'DOSSIER_CHANGE_CONFIRMED', at, state.choice)]
      if (state.phase === 'choosing' && state.dossier) events.push(eventIn(state, 'DOSSIER_SUSPENDED', at))
      return { state: { ...state, choice: null }, events }
    }

    case 'finishExperiment': {
      const open = state.dossier
      const next: ParticipantSession = {
        phase: 'finished',
        experiment: stopClock(state.experiment, at),
        dossier: open && { ...open, clock: stopClock(open.clock, at), case: { ...open.case, clock: stopClock(open.case.clock, at) } },
        choice: null
      }
      return { state: next, events: [] }
    }
  }
}

/** Whether any of the three clocks is running, that is, whether the screen has something to repaint. */
export function hasRunningClock(state: ParticipantSession): boolean {
  return state.experiment.runningSince !== null || (state.dossier !== null && state.dossier.clock.runningSince !== null)
}

/** What a suspension of the dossier in progress stores about its case and its countdown. */
export type Suspension = {
  caseIndex: number
  remainingSecs: number
  elapsedSecs: number
  /** Time of the lap that ends: earlier laps are already stored. */
  lapMs: number
  lapStartedAt: number
  lapEndedAt: number
}

/**
 * The suspension of the lap in progress, if the dossier were left at a given time; null
 * when no lap is in progress. With another dossier chosen, the lap already ended at the
 * choice and its clocks have not moved since, so the confirmation is not counted.
 */
export function suspensionAt(state: ParticipantSession, at: number): Suspension | null {
  if (state.phase !== 'working' && state.phase !== 'choosing') return null
  const { dossier, case: caseInProgress } = readSession(state, at)
  if (!dossier || !caseInProgress) return null
  return {
    caseIndex: caseInProgress.index,
    remainingSecs: dossier.remainingSecs,
    elapsedSecs: dossier.elapsedSecs,
    lapMs: caseInProgress.lapMs,
    lapStartedAt: caseInProgress.lapStartedAt,
    lapEndedAt: caseInProgress.lapEndedAt ?? at
  }
}

/** The clocks as they stand at a given time. */
export function readSession(state: ParticipantSession, at: number): SessionReading {
  const open = state.dossier
  if (!open) return { experimentMs: clockMs(state.experiment, at), dossier: null, case: null }

  const elapsedSecs = Math.floor(clockMs(open.clock, at) / 1000)
  const caseMs = clockMs(open.case.clock, at)
  return {
    experimentMs: clockMs(state.experiment, at),
    dossier: { remainingSecs: Math.max(0, open.timeLimitSecs - elapsedSecs), elapsedSecs },
    case: {
      index: open.case.index,
      elapsedMs: caseMs,
      lapMs: caseMs - open.case.previousLapsMs,
      lapNumber: open.case.lapNumber,
      lapStartedAt: open.case.lapStartedAt,
      lapEndedAt: open.case.lapEndedAt
    }
  }
}
