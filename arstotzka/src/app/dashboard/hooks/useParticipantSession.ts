'use client'

/**
 * The participant session on the dashboard: applies every action at the time it
 * happens, keeps the experiment clock across reloads and repaints the clocks while
 * one of them runs. The clocks themselves live in the participant session; this hook
 * only feeds it the time and the stored state.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { applySessionAction, hasRunningClock, loadSession, type Clock, type ParticipantSession, type SessionAction } from '../participant-session'

type ExperimentStatus = 'running' | 'paused' | 'completed'

/** The experiment clock as localStorage keeps it, in the format the dashboard has always used. */
type StoredExperimentTimer = {
  experimentStartAt: number
  elapsedBeforeRun: number
  runStartedAt: number | null
  status: ExperimentStatus
}

/** The stored timer, read back as the clock the participant session works with. */
type RestoredExperimentClock = { experimentStartAt: number; clock: Clock; finished: boolean }

const OWNER_KEY = 'arstotzka_experiment_owner'
const TIMER_KEY_PREFIX = 'arstotzka_experiment_timer:'
const LEGACY_TIMER_KEY = 'arstotzka_experiment_timer'

// Until the stored clock is read on mount. The server render and the first client
// render must agree, and only the browser has the stored clock.
const NOT_LOADED: ParticipantSession = { phase: 'noDossier', experiment: { accumulatedMs: 0, runningSince: null }, dossier: null }

const REPAINT_EVERY_MS = 250

function readCookieNumber(name: string): number | null {
  const match = document.cookie.split('; ').find(part => part.startsWith(`${name}=`))
  if (!match) return null
  const value = Number(decodeURIComponent(match.split('=').slice(1).join('=')))
  return Number.isFinite(value) ? value : null
}

/** A shared computer: the timers another participant left behind are discarded. */
function forgetOtherParticipants(ownerId: string) {
  const currentOwner = window.localStorage.getItem(OWNER_KEY)
  if (currentOwner && currentOwner !== ownerId) {
    Object.keys(window.localStorage).forEach(key => {
      if (key === LEGACY_TIMER_KEY || key.startsWith(TIMER_KEY_PREFIX)) window.localStorage.removeItem(key)
    })
  }
  window.localStorage.setItem(OWNER_KEY, ownerId)
}

/** Null when the stored value is not a timer of the current experiment run. */
function parseStoredTimer(value: unknown, cookieStartAt: number | null): RestoredExperimentClock | null {
  if (!value || typeof value !== 'object') return null
  const stored = value as Partial<StoredExperimentTimer>
  if (typeof stored.elapsedBeforeRun !== 'number' || typeof stored.experimentStartAt !== 'number') return null
  if (cookieStartAt !== null && stored.experimentStartAt !== cookieStartAt) return null

  const runningSince = stored.status === 'running' && typeof stored.runStartedAt === 'number' ? stored.runStartedAt : null
  return {
    experimentStartAt: stored.experimentStartAt,
    clock: { accumulatedMs: stored.elapsedBeforeRun, runningSince },
    finished: stored.status === 'completed'
  }
}

function readStoredExperimentClock(storageKey: string, ownerId: string, now: number): RestoredExperimentClock {
  const cookieStartAt = readCookieNumber('experiment_start_at')
  // No stored timer: the experiment clock has been running since the login.
  const startAt = cookieStartAt ?? now
  const fresh: RestoredExperimentClock = { experimentStartAt: startAt, clock: { accumulatedMs: 0, runningSince: startAt }, finished: false }

  try {
    forgetOtherParticipants(ownerId)
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return fresh
    const parsed = parseStoredTimer(JSON.parse(raw), cookieStartAt)
    if (!parsed) window.localStorage.removeItem(storageKey)
    return parsed ?? fresh
  } catch {
    try {
      window.localStorage.removeItem(storageKey)
    } catch {
      // storage unavailable: the clock starts again from the login
    }
    return fresh
  }
}

function experimentStatusOf(session: ParticipantSession): ExperimentStatus {
  if (session.phase === 'finished') return 'completed'
  return session.experiment.runningSince === null ? 'paused' : 'running'
}

function storeExperimentClock(storageKey: string, experimentStartAt: number, session: ParticipantSession) {
  const stored: StoredExperimentTimer = {
    experimentStartAt,
    elapsedBeforeRun: session.experiment.accumulatedMs,
    runStartedAt: session.experiment.runningSince,
    status: experimentStatusOf(session)
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(stored))
  } catch {
    // storage unavailable: a reload starts the clock again from the login
  }
}

/** Re-renders while a clock runs. The clocks are read at render time: this adds no time. */
function useRepaint(active: boolean) {
  const [, setFrame] = useState(0)

  useEffect(() => {
    if (!active) return
    const repaint = () => setFrame(frame => frame + 1)
    const interval = window.setInterval(repaint, REPAINT_EVERY_MS)
    // Coming back to the page repaints at once rather than at the next throttled tick.
    document.addEventListener('visibilitychange', repaint)
    window.addEventListener('focus', repaint)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', repaint)
      window.removeEventListener('focus', repaint)
    }
  }, [active])
}

export function formatExperimentTime(ms: number) {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

export function useParticipantSession({ storageKey, ownerId, awaitingNasaTlx }: {
  storageKey: string
  ownerId: string
  /** The page loads on a finished dossier that still owes its NASA-TLX. */
  awaitingNasaTlx: boolean
}) {
  const [session, setSession] = useState<ParticipantSession>(NOT_LOADED)
  // Always the latest session, so that an action applied right after another one, or
  // from an event listener, never starts from a stale render.
  const sessionRef = useRef<ParticipantSession>(NOT_LOADED)
  const experimentStartAtRef = useRef<number | null>(null)

  const commit = useCallback((next: ParticipantSession) => {
    sessionRef.current = next
    setSession(next)
  }, [])

  useEffect(() => {
    const now = Date.now()
    const stored = readStoredExperimentClock(storageKey, ownerId, now)
    experimentStartAtRef.current = stored.experimentStartAt
    commit(loadSession({ experiment: stored.clock, finished: stored.finished, awaitingNasaTlx }, now))
    // The page is reloaded, not re-rendered, when the NASA-TLX that is owed changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, ownerId, commit])

  useEffect(() => {
    if (session === NOT_LOADED || experimentStartAtRef.current === null) return
    storeExperimentClock(storageKey, experimentStartAtRef.current, session)
  }, [session, storageKey])

  useRepaint(hasRunningClock(session))

  /** Applies an action at the time it happens; returns the session it leads to. */
  const apply = useCallback((action: SessionAction, at: number = Date.now()) => {
    const next = applySessionAction(sessionRef.current, action, at)
    commit(next)
    return next
  }, [commit])

  return {
    session,
    sessionRef,
    apply,
    // Before the stored clock is read the timer shows 00:00 as running, as it always has.
    experimentStatus: session === NOT_LOADED ? 'running' : experimentStatusOf(session)
  }
}
