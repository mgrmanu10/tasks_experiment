'use client'

/**
 * The events recorded in the browser that the server has not stored yet.
 *
 * The queue is kept in localStorage, per participant, so a reload or a closed tab loses
 * none of them: the next page sends them again and the server ignores those it already
 * has. A call the dashboard makes anyway takes the queued events along; when none is
 * due, they go on their own.
 */
import { useCallback, useEffect, useRef } from 'react'
import { recordEvents } from '../actions'
import type { OutgoingParticipantEvent, ParticipantEvent } from '@/lib/participant-events'

const queueKey = (ownerId: string) => `arstotzka:pending-events:${ownerId}`

function readQueue(ownerId: string): OutgoingParticipantEvent[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(queueKey(ownerId)) ?? '[]')
    return Array.isArray(parsed) ? (parsed as OutgoingParticipantEvent[]) : []
  } catch {
    return []
  }
}

function writeQueue(ownerId: string, queue: OutgoingParticipantEvent[]) {
  try {
    if (queue.length > 0) window.localStorage.setItem(queueKey(ownerId), JSON.stringify(queue))
    else window.localStorage.removeItem(queueKey(ownerId))
  } catch {
    // Storage unavailable: the queue still lives in memory until the page closes.
  }
}

/** An id of its own for every event, so that a second delivery is recognised. */
function newEventId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // randomUUID exists only on https and localhost; getRandomValues exists everywhere.
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
}

export type EventOutbox = ReturnType<typeof useEventOutbox>

export function useEventOutbox(ownerId: string) {
  const queueRef = useRef<OutgoingParticipantEvent[]>([])

  const replaceQueue = useCallback((queue: OutgoingParticipantEvent[]) => {
    queueRef.current = queue
    writeQueue(ownerId, queue)
  }, [ownerId])

  /** Runs a call that takes the queued events along; they leave the queue once it succeeds. */
  const sendWith = useCallback(async <T,>(
    call: (events: OutgoingParticipantEvent[]) => Promise<T>,
    /** Events not queued that go along too, such as those of a step not applied yet. */
    alongside: OutgoingParticipantEvent[] = []
  ): Promise<T> => {
    const queued = [...queueRef.current]
    const result = await call([...queued, ...alongside])
    const sent = new Set(queued.map(e => e.id))
    replaceQueue(queueRef.current.filter(e => !sent.has(e.id)))
    return result
  }, [replaceQueue])

  /** Sends whatever is queued, on its own. */
  const flush = useCallback(() => {
    if (queueRef.current.length === 0) return
    sendWith(events => recordEvents(events))
      .catch(err => console.error('Could not send the event log; it stays queued:', err))
  }, [sendWith])

  // Whatever an earlier page left queued goes out now.
  useEffect(() => {
    const byId = new Map([...readQueue(ownerId), ...queueRef.current].map(e => [e.id, e]))
    replaceQueue([...byId.values()])
    flush()
  }, [ownerId, replaceQueue, flush])

  return {
    /** The events of an action, each with an id of its own; not queued yet. */
    withIds: useCallback((events: ParticipantEvent[]): OutgoingParticipantEvent[] =>
      events.map(e => ({ ...e, id: newEventId() })), []),
    /** Queues events until a call takes them along or they are flushed. */
    queue: useCallback((events: OutgoingParticipantEvent[]) => {
      if (events.length > 0) replaceQueue([...queueRef.current, ...events])
    }, [replaceQueue]),
    sendWith,
    flush,
    /** Everything still queued, for a call that cannot report back (the unload beacon). */
    pending: useCallback(() => [...queueRef.current], [])
  }
}
