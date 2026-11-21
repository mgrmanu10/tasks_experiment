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
 * Every action also returns the events it records (lib/participant-events.ts). An event
 * sits in the dossier, case and lap in progress; a dossier change with none in progress,
 * in the dossier picked; an event on a NASA-TLX, in the dossier it rates; the start and
 * end of the experiment, in no dossier.
 */

import {
  NOWHERE,
  participantEvent,
  type EventPlace,
  type ParticipantEvent,
  type ParticipantEventType
} from '../../lib/participant-events'

export type Clock = {
  /** Time measured before the current run, in ms. */
  accumulatedMs: number
  /** Wall-clock time (epoch ms) the clock has been running since; null while it is stopped. */
  runningSince: number | null
}

/**
 * What the participant is doing, which decides which clocks run. While 'leaving', the
 * participant has logged out mid-case and the suspension is being stored (#55).
 */
export type SessionPhase = 'noDossier' | 'working' | 'rating' | 'choosing' | 'nasaTlx' | 'finished' | 'leaving'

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
  /** The countdown has reached 0 s and that is recorded, now or before the dossier was last left. */
  timeUpRecorded: boolean
  /**
   * The participant has been warned, by the alarm and the notice, that the countdown is
   * at 0 s. Apart from the record: a verdict or a change of dossier can record it first.
   */
  timeUpWarned: boolean
  /** Time spent on the dossier: the 180 s countdown counts down from its limit. */
  clock: Clock
  case: CaseInProgress
}

/** A dossier picked in the drop-down, while its confirmation is open. */
export type DossierChoice = { dossierId: string; key: string }

/** Where a NASA-TLX sits: the dossier it rates, after its last case. */
export type NasaTlxPlace = { dossierId: string; caseId: string | null }

export type ParticipantSession = {
  phase: SessionPhase
  experiment: Clock
  dossier: OpenDossier | null
  choice: DossierChoice | null
  /** The NASA-TLX on screen, which after a reload is the only trace of its dossier. */
  nasaTlx: NasaTlxPlace | null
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
  /** Approve or Reject: the mental-effort rating opens. */
  | { type: 'giveVerdict'; decision: 'APPROVE' | 'REJECT' }
  /** The rating window shows, once the stamp of the verdict is over. */
  | { type: 'openRating' }
  /** "Back" from the rating, to change a mark: the same lap goes on. */
  | { type: 'backFromRating' }
  /** The rating is confirmed and the verdict sent to be saved; nothing moves on yet. */
  | { type: 'confirmRating'; rating: number }
  /** The verdict is saved: the next case starts, or the NASA-TLX after the last one. */
  | { type: 'verdictStored' }
  /** The NASA-TLX of a finished dossier shows; it rates that dossier, after its last case. */
  | { type: 'openNasaTlx'; place: NasaTlxPlace }
  /** The NASA-TLX is sent. */
  | { type: 'submitNasaTlx'; place: NasaTlxPlace }
  /** After the NASA-TLX, the participant goes back to the list of dossiers. */
  | { type: 'closeDossier' }
  /**
   * Another dossier is picked in the drop-down and its confirmation opens. Nothing is
   * suspended yet: the lap to suspend ends here, but it is only stored on confirmation.
   */
  | { type: 'chooseDossier'; choice: DossierChoice }
  /** The confirmation is cancelled: a cancelled change, not a suspension. The same lap goes on. */
  | { type: 'cancelDossierChange' }
  /**
   * The change is confirmed: the dossier in progress, if any, is suspended. It stays
   * paused, its lap ended at the choice, until the chosen dossier opens.
   */
  | { type: 'confirmDossierChange' }
  /**
   * The screen notices that the countdown has reached 0 s; working on a case, it warns
   * the participant too.
   */
  | { type: 'timeUp' }
  /** The page is about to be reloaded or closed. */
  | { type: 'reloadPage' }
  /**
   * The participant logs out: the case in progress, if any, is suspended, its lap ended
   * here. Logging out leaves the page without unloading it, so it is not a reload (#55).
   * The case stays paused, and nothing else can be done on it, while that is stored.
   */
  | { type: 'logOut' }
  /** The logout could not be stored: the participant stays, and the same lap goes on. */
  | { type: 'cancelLogOut' }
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
  const empty = { dossier: null, choice: null, nasaTlx: null }
  if (stored.finished) return { phase: 'finished', experiment: stopClock(stored.experiment, at), ...empty }
  // A finished dossier that still owes its NASA-TLX is asked for before anything else,
  // and the questionnaire does not count as experiment time.
  if (stored.awaitingNasaTlx) return { phase: 'nasaTlx', experiment: stopClock(stored.experiment, at), ...empty }
  return { phase: 'noDossier', experiment: startClock(stored.experiment, at), ...empty }
}

/** Where the participant is: the dossier, case and lap in progress, or else the NASA-TLX on screen. */
function placeOf(state: ParticipantSession): EventPlace {
  const open = state.dossier
  if (open) return { dossierId: open.dossierId, caseId: open.caseIds[open.case.index] ?? null, lapNumber: open.case.lapNumber }
  if (state.nasaTlx) return { ...state.nasaTlx, lapNumber: null }
  return NOWHERE
}

/** An event where the participant is. */
function eventIn(state: ParticipantSession, type: ParticipantEventType, at: number, detail: string | null = null): ParticipantEvent {
  return participantEvent(type, at, placeOf(state), detail)
}

/**
 * An event of a dossier change. It sits in the dossier in progress; with none, in the
 * dossier picked, so that picking a warmup dossier from the list counts as warmup.
 */
function changeEventIn(state: ParticipantSession, type: ParticipantEventType, at: number, choice: DossierChoice): ParticipantEvent {
  const place = state.dossier ? placeOf(state) : { ...NOWHERE, dossierId: choice.dossierId }
  return participantEvent(type, at, place, choice.key)
}

const unchanged = (state: ParticipantSession): SessionStep => ({ state, events: [] })

/**
 * Records that the dossier ran out of time, if its countdown has reached 0 s since its
 * clock last started and that is not recorded yet. The event carries the very instant
 * the countdown reached 0, which the screen may only notice later. Every action that
 * stops the dossier clock goes through here first, so the event is never missed.
 */
function noteTimeUp(state: ParticipantSession, at: number): SessionStep {
  const open = state.dossier
  if (!open || open.timeUpRecorded || open.clock.runningSince === null) return unchanged(state)
  const limitMs = open.timeLimitSecs * 1000
  if (clockMs(open.clock, at) < limitMs) return unchanged(state)
  const ranOutAt = open.clock.runningSince + Math.max(0, limitMs - open.clock.accumulatedMs)
  return {
    state: { ...state, dossier: { ...open, timeUpRecorded: true } },
    events: [eventIn(state, 'DOSSIER_TIME_UP', ranOutAt)]
  }
}

/** Applies an action that stops the dossier clock, after recording a time-up not noticed yet. */
function afterTimeUp(state: ParticipantSession, at: number, apply: (session: ParticipantSession) => SessionStep): SessionStep {
  const timeUp = noteTimeUp(state, at)
  const step = apply(timeUp.state)
  return { state: step.state, events: [...timeUp.events, ...step.events] }
}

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
          // A dossier opened with no time left ran out before it was last left.
          timeUpRecorded: toOpen.elapsedSecs >= toOpen.timeLimitSecs,
          // Nor warned again: the warning came when it ran out (#57).
          timeUpWarned: toOpen.elapsedSecs >= toOpen.timeLimitSecs,
          clock: { accumulatedMs: toOpen.elapsedSecs * 1000, runningSince: at },
          case: startLap(toOpen.caseIndex, toOpen.previousLapsMs, toOpen.previousLapCount, at)
        },
        choice: null,
        nasaTlx: null
      }
      return { state: next, events: toOpen.resumed ? [eventIn(next, 'DOSSIER_RESUMED', at)] : [] }
    }

    case 'giveVerdict': {
      if (state.phase !== 'working' || !state.dossier) return unchanged(state)
      return afterTimeUp(state, at, session => ({
        state: {
          ...session,
          phase: 'rating',
          experiment: stopClock(session.experiment, at),
          dossier: session.dossier && pauseCaseWork(session.dossier, at)
        },
        events: [eventIn(session, 'VERDICT', at, action.decision)]
      }))
    }

    case 'openRating': {
      if (state.phase !== 'rating' || !state.dossier) return unchanged(state)
      return { state, events: [eventIn(state, 'RATING_OPENED', at)] }
    }

    case 'backFromRating': {
      if (state.phase !== 'rating' || !state.dossier) return unchanged(state)
      const next: ParticipantSession = {
        ...state,
        phase: 'working',
        experiment: startClock(state.experiment, at),
        dossier: resumeCaseWork(state.dossier, at)
      }
      return { state: next, events: [eventIn(state, 'RATING_BACK', at)] }
    }

    case 'confirmRating': {
      if (state.phase !== 'rating' || !state.dossier) return unchanged(state)
      return { state, events: [eventIn(state, 'RATING_CONFIRMED', at, String(action.rating))] }
    }

    case 'verdictStored': {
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

    case 'openNasaTlx':
    case 'submitNasaTlx': {
      if (state.phase !== 'nasaTlx') return unchanged(state)
      // After a reload no dossier is open, so the questionnaire says which one it rates.
      const type = action.type === 'openNasaTlx' ? 'NASA_TLX_OPENED' : 'NASA_TLX_SUBMITTED'
      return {
        state: { ...state, nasaTlx: action.place },
        events: [participantEvent(type, at, { ...action.place, lapNumber: null })]
      }
    }

    case 'closeDossier': {
      if (state.phase !== 'nasaTlx') return unchanged(state)
      const next: ParticipantSession = {
        phase: 'noDossier',
        experiment: startClock(state.experiment, at),
        dossier: null,
        choice: null,
        nasaTlx: null
      }
      return { state: next, events: [] }
    }

    case 'chooseDossier': {
      if (!canChooseDossier(state)) return unchanged(state)
      const choice = action.choice
      // With a dossier in progress its clocks pause; with none, only the choice is kept.
      if (state.phase === 'working' && state.dossier) {
        return afterTimeUp(state, at, session => ({
          state: { ...session, phase: 'choosing', dossier: session.dossier && pauseCaseWork(session.dossier, at), choice },
          events: [changeEventIn(session, 'DOSSIER_CHOSEN', at, choice)]
        }))
      }
      if (state.phase === 'noDossier') {
        return { state: { ...state, choice }, events: [changeEventIn(state, 'DOSSIER_CHOSEN', at, choice)] }
      }
      return unchanged(state)
    }

    case 'cancelDossierChange': {
      if (state.choice === null) return unchanged(state)
      const events = [changeEventIn(state, 'DOSSIER_CHANGE_CANCELLED', at, state.choice)]
      const dossier = state.phase === 'choosing' && state.dossier ? resumeCaseWork(state.dossier, at) : state.dossier
      const phase = state.phase === 'choosing' ? 'working' : state.phase
      return { state: { ...state, phase, dossier, choice: null }, events }
    }

    case 'confirmDossierChange': {
      if (state.choice === null) return unchanged(state)
      const events = [changeEventIn(state, 'DOSSIER_CHANGE_CONFIRMED', at, state.choice)]
      if (state.phase === 'choosing' && state.dossier) events.push(eventIn(state, 'DOSSIER_SUSPENDED', at))
      return { state: { ...state, choice: null }, events }
    }

    case 'timeUp': {
      const step = noteTimeUp(state, at)
      const open = step.state.dossier
      if (!open || !isTimeUpWarningDue(step.state, at)) return step
      return { state: { ...step.state, dossier: { ...open, timeUpWarned: true } }, events: step.events }
    }

    case 'reloadPage': {
      // Leaving the page once the experiment is over is not a reload.
      if (state.phase === 'finished') return unchanged(state)
      return afterTimeUp(state, at, session => ({ state: session, events: [eventIn(session, 'PAGE_RELOADED', at)] }))
    }

    case 'logOut': {
      // With no case in progress there is nothing to suspend: the participant just goes.
      if (state.phase !== 'working' || !state.dossier) return unchanged(state)
      return afterTimeUp(state, at, session => ({
        state: { ...session, phase: 'leaving', dossier: session.dossier && pauseCaseWork(session.dossier, at) },
        // Its detail tells it apart from the suspension of a confirmed change of dossier.
        events: [eventIn(session, 'DOSSIER_SUSPENDED', at, 'LOGOUT')]
      }))
    }

    case 'cancelLogOut': {
      if (state.phase !== 'leaving' || !state.dossier) return unchanged(state)
      return { state: { ...state, phase: 'working', dossier: resumeCaseWork(state.dossier, at) }, events: [] }
    }

    case 'finishExperiment': {
      if (state.phase === 'finished') return unchanged(state)
      return afterTimeUp(state, at, session => {
        const open = session.dossier
        return {
          state: {
            phase: 'finished',
            experiment: stopClock(session.experiment, at),
            dossier: open && { ...open, clock: stopClock(open.clock, at), case: { ...open.case, clock: stopClock(open.case.clock, at) } },
            choice: null,
            nasaTlx: null
          },
          events: [participantEvent('EXPERIMENT_FINISHED', at)]
        }
      })
    }
  }
}

/**
 * Whether another dossier can be chosen now: while working on a case, which it pauses,
 * or with no dossier open, and only with no other change waiting for its confirmation.
 * Once the verdict is given the case is no longer in progress, so there is nothing to
 * pause or suspend, until the next case opens (#56).
 */
export function canChooseDossier(state: ParticipantSession): boolean {
  return state.choice === null && (state.phase === 'working' || state.phase === 'noDossier')
}

/**
 * Whether the participant can log out now. Not while the verdict is stamped or rated,
 * nor while another dossier waits for its confirmation: the case is between two states
 * there, and the windows cover the button anyway, all but the 0.5 s stamp. Nor twice.
 */
export function canLogOut(state: ParticipantSession): boolean {
  return state.phase !== 'rating' && state.phase !== 'choosing' && state.phase !== 'leaving'
}

/**
 * Whether the header shows «Cerrar sesión». Not while a case is in progress: logging
 * out there ends the lap in progress, and the lap that resumes it would count as a
 * resumption with no interruption behind it. Between dossiers, during the NASA-TLX or
 * at the end, the participant can go.
 */
export function showsLogOut(state: ParticipantSession): boolean {
  return state.phase !== 'working' && canLogOut(state)
}

/**
 * Whether the participant is due the time-up warning: working on a case, the countdown
 * is at 0 s and the dossier has not warned yet. Once per dossier, also across changes of
 * dossier and reloads: the alarm is a stimulus while ECG and gaze are recorded (#57).
 */
export function isTimeUpWarningDue(state: ParticipantSession, at: number): boolean {
  const open = state.dossier
  if (state.phase !== 'working' || !open || open.timeUpWarned) return false
  return readSession(state, at).dossier?.remainingSecs === 0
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
 *
 * While logging out, the lap already ended at the logout (#55).
 *
 * With the rating open the verdict is not stored yet, so the case is still in progress:
 * its lap ended at the verdict, and the time on the rating is not counted either (#54).
 * If the verdict does reach the server, the server keeps it and ignores the suspension.
 */
export function suspensionAt(state: ParticipantSession, at: number): Suspension | null {
  if (state.phase !== 'working' && state.phase !== 'choosing' && state.phase !== 'rating' && state.phase !== 'leaving') return null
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
