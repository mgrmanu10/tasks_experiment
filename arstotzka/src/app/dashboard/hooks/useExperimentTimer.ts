'use client'

import { useEffect, useState } from 'react'

type ExperimentTimerStatus = 'running' | 'paused' | 'completed'

export type ExperimentTimerState = {
  experimentStartAt: number
  elapsedBeforeRun: number
  runStartedAt: number | null
  status: ExperimentTimerStatus
}

const readCookieNumber = (name: string): number | null => {
  if (typeof document === 'undefined') return null
  const match = document.cookie.split('; ').find(part => part.startsWith(`${name}=`))
  if (!match) return null
  const value = Number(decodeURIComponent(match.split('=').slice(1).join('=')))
  return Number.isFinite(value) ? value : null
}

const createInitialState = (startedAt = Date.now()): ExperimentTimerState => ({
  experimentStartAt: startedAt,
  elapsedBeforeRun: 0,
  runStartedAt: startedAt,
  status: 'running'
})

const normalizeState = (value: unknown, cookieStartAt: number | null): ExperimentTimerState | null => {
  if (!value || typeof value !== 'object') return null

  const candidate = value as Partial<ExperimentTimerState>
  if (typeof candidate.elapsedBeforeRun !== 'number' || typeof candidate.experimentStartAt !== 'number') return null
  if (cookieStartAt !== null && candidate.experimentStartAt !== cookieStartAt) return null

  if (candidate.status === 'completed') {
    return {
      experimentStartAt: candidate.experimentStartAt,
      elapsedBeforeRun: candidate.elapsedBeforeRun,
      runStartedAt: null,
      status: 'completed'
    }
  }

  if (candidate.status === 'paused') {
    return {
      experimentStartAt: candidate.experimentStartAt,
      elapsedBeforeRun: candidate.elapsedBeforeRun,
      runStartedAt: Date.now(),
      status: 'running'
    }
  }

  return {
    experimentStartAt: candidate.experimentStartAt,
    elapsedBeforeRun: candidate.elapsedBeforeRun,
    runStartedAt: typeof candidate.runStartedAt === 'number' ? candidate.runStartedAt : Date.now(),
    status: 'running'
  }
}

const computeElapsedMs = (state: ExperimentTimerState, now = Date.now()) => {
  if (state.status === 'completed') return state.elapsedBeforeRun
  if (state.runStartedAt === null) return state.elapsedBeforeRun
  return state.elapsedBeforeRun + Math.max(0, now - state.runStartedAt)
}

const TIMER_EVENTS = {
  pause: 'arstotzka:experiment-timer:pause',
  resume: 'arstotzka:experiment-timer:resume',
  complete: 'arstotzka:experiment-timer:complete'
} as const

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

export function useExperimentTimer(storageKey: string, ownerId: string) {
  const [state, setState] = useState<ExperimentTimerState | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const ownerKey = 'arstotzka_experiment_owner'
    const legacyPrefix = 'arstotzka_experiment_timer:'
    const legacyKey = 'arstotzka_experiment_timer'
    const currentOwner = typeof window !== 'undefined' ? window.localStorage.getItem(ownerKey) : null

    if (typeof window !== 'undefined' && currentOwner && currentOwner !== ownerId) {
      Object.keys(window.localStorage).forEach(key => {
        if (key === legacyKey || key.startsWith(legacyPrefix)) {
          window.localStorage.removeItem(key)
        }
      })
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ownerKey, ownerId)
    }

    const cookieStartAt = readCookieNumber('experiment_start_at')
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null

    if (!stored) {
      const initial = createInitialState(cookieStartAt ?? Date.now())
      setState(initial)
      setNow(Date.now())
      return
    }

    try {
      const parsed = normalizeState(JSON.parse(stored), cookieStartAt)
      const nextState = parsed ?? createInitialState(cookieStartAt ?? Date.now())
      setState(nextState)
      setNow(Date.now())

      if (!parsed && typeof window !== 'undefined') {
        window.localStorage.removeItem(storageKey)
      }
    } catch {
      const initial = createInitialState(cookieStartAt ?? Date.now())
      setState(initial)
      setNow(Date.now())
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(storageKey)
      }
    }
  }, [storageKey, ownerId])

  useEffect(() => {
    if (!state || typeof window === 'undefined') return
    window.localStorage.setItem(storageKey, JSON.stringify(state))
  }, [state, storageKey])
  useEffect(() => {
    if (typeof window === 'undefined') return

    const handlePause = () => {
      setState(prev => {
        if (!prev || prev.status !== 'running') return prev
        return {
          experimentStartAt: prev.experimentStartAt,
          elapsedBeforeRun: computeElapsedMs(prev, Date.now()),
          runStartedAt: null,
          status: 'paused'
        }
      })
    }

    const handleResume = () => {
      setState(prev => {
        if (!prev || prev.status !== 'paused') return prev
        return {
          experimentStartAt: prev.experimentStartAt,
          elapsedBeforeRun: prev.elapsedBeforeRun,
          runStartedAt: Date.now(),
          status: 'running'
        }
      })
      setNow(Date.now())
    }

    const handleComplete = () => {
      setState(prev => {
        if (!prev || prev.status === 'completed') return prev
        return {
          experimentStartAt: prev.experimentStartAt,
          elapsedBeforeRun: computeElapsedMs(prev, Date.now()),
          runStartedAt: null,
          status: 'completed'
        }
      })
      setNow(Date.now())
    }

    window.addEventListener(TIMER_EVENTS.pause, handlePause)
    window.addEventListener(TIMER_EVENTS.resume, handleResume)
    window.addEventListener(TIMER_EVENTS.complete, handleComplete)

    return () => {
      window.removeEventListener(TIMER_EVENTS.pause, handlePause)
      window.removeEventListener(TIMER_EVENTS.resume, handleResume)
      window.removeEventListener(TIMER_EVENTS.complete, handleComplete)
    }
  }, [])

  useEffect(() => {
    if (!state || state.status !== 'running') return

    const syncNow = () => setNow(Date.now())
    syncNow()

    const interval = window.setInterval(syncNow, 1000)
    window.addEventListener('focus', syncNow)
    window.addEventListener('pageshow', syncNow)
    document.addEventListener('visibilitychange', syncNow)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', syncNow)
      window.removeEventListener('pageshow', syncNow)
      document.removeEventListener('visibilitychange', syncNow)
    }
  }, [state])

  const elapsedMs = state ? computeElapsedMs(state, now) : 0

  const pause = () => window.dispatchEvent(new Event(TIMER_EVENTS.pause))
  const resume = () => window.dispatchEvent(new Event(TIMER_EVENTS.resume))
  const complete = () => window.dispatchEvent(new Event(TIMER_EVENTS.complete))

  const reset = () => {
    const initial = createInitialState(readCookieNumber('experiment_start_at') ?? Date.now())
    setState(initial)
    setNow(Date.now())
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, JSON.stringify(initial))
    }
  }

  return {
    elapsedMs,
    status: state?.status ?? 'running',
    isRunning: state?.status === 'running',
    isPaused: state?.status === 'paused',
    isCompleted: state?.status === 'completed',
    pause,
    resume,
    complete,
    reset
  }
}
