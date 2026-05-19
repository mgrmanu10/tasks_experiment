'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

type State = {
  accumulatedMs: number
  runStartedAt: number | null  // timestamp when current run started; null when paused
}

/**
 * Wallclock-based per-case timer.
 * Uses Date.now() deltas so it stays accurate across browser tab switches and
 * throttled timers (unlike setTimeout-based counters). Re-renders the consumer
 * roughly every 250ms while running so the UI stays smooth.
 */
export function useCaseTimer() {
  const [, forceTick] = useState(0)
  const stateRef = useRef<State>({ accumulatedMs: 0, runStartedAt: null })
  const baseMsRef = useRef(0)
  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Tick the UI every 250ms while running
  useEffect(() => {
    tickIntervalRef.current = setInterval(() => {
      if (stateRef.current.runStartedAt !== null) forceTick(t => t + 1)
    }, 250)
    return () => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current)
    }
  }, [])

  const getElapsedMs = useCallback((): number => {
    const s = stateRef.current
    if (s.runStartedAt === null) return s.accumulatedMs
    return s.accumulatedMs + (Date.now() - s.runStartedAt)
  }, [])

  const start = useCallback(() => {
    if (stateRef.current.runStartedAt === null) {
      stateRef.current.runStartedAt = Date.now()
      forceTick(t => t + 1)
    }
  }, [])

  const pause = useCallback(() => {
    const s = stateRef.current
    if (s.runStartedAt !== null) {
      s.accumulatedMs += Date.now() - s.runStartedAt
      s.runStartedAt = null
      forceTick(t => t + 1)
    }
  }, [])

  /** Reset to 0ms and pause. Always stops the timer. */
  const reset = useCallback(() => {
    stateRef.current = { accumulatedMs: 0, runStartedAt: null }
    baseMsRef.current = 0
    forceTick(t => t + 1)
  }, [])

  /** Initialize accumulated time from a base value (sum of previous laps). Paused state. */
  const initFromBase = useCallback((baseMs: number) => {
    baseMsRef.current = baseMs
    stateRef.current = { accumulatedMs: baseMs, runStartedAt: null }
    forceTick(t => t + 1)
  }, [])

  const getBaseMs = useCallback(() => baseMsRef.current, [])

  const elapsedMs = getElapsedMs()
  return {
    // Reactive value: updates ~every 250ms while running. Use this for rendering.
    elapsedMs,
    elapsedSeconds: Math.floor(elapsedMs / 1000),
    isRunning: stateRef.current.runStartedAt !== null,
    start,
    pause,
    reset,
    initFromBase,
    getBaseMs,
    // Imperative read: precise wallclock value at the moment of the call. Use on submit.
    getElapsedMs
  }
}

export function formatCaseTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
