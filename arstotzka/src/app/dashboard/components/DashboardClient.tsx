'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getActiveCaseProgress, getExperimentResults, saveExperimentSummary, saveInterruption, startDossier, submitCaseDecision, submitNasaTlx } from '../actions'
import type { UserScore } from '@/lib/scoring'
import { formatMinutesSeconds, formatRulesOf, formatRulesWithShare } from '@/lib/score-format'
import NasaTlxModal, { type NasaTlxAnswers, type NasaTlxProgress } from './NasaTlxModal'
import { offersPreviousTlxWeighting, previousTlxWeightingAfter, type TlxWeighting } from '@/lib/tlx-weighting'
import TutorialModal from './TutorialModal'
import { logoutUser } from '@/app/actions'
import { LOGOUT_REQUEST_EVENT } from './LogoutButton'
import { setLogOutAvailable } from './logout-availability'
import { ratingPrompt } from '@/lib/rating-prompt'
import { readTypedMentalEffort } from '@/lib/mental-effort'
import MentalEffortModal from '@/components/MentalEffortModal'
import { useParticipantSession, formatExperimentTime } from '../hooks/useParticipantSession'
import { isBaselineDue } from '../baseline'
import { useEventOutbox } from '../hooks/useEventOutbox'
import { formatCaseTime } from '../hooks/useCaseTimer'
import { canChooseDossier, canLogOut, readSession, showsLogOut, suspensionAt, isTimeUpWarningDue, type DossierToOpen, type NasaTlxPlace } from '../participant-session'
import { TRANSLATIONS, type Language } from '@/lib/i18n'
import { canMarkRule, marksFromEvents, nextRuleToMark, type RuleMarkEventInput } from '@/lib/rule-mark-events'
import { playAlertSound, primeAlertSound } from '@/lib/alert-sound'
import { retryUntilDone } from '@/lib/retry'
import type { InterruptionInput } from '@/lib/interruption'

// An interruption recorded on page unload, kept until the reloaded page has re-sent
// it. Storage can be unavailable (private mode, blocked site data): the unload beacon
// still goes out, so losing this copy only reopens the narrow reload race.
const pendingInterruptionKey = (userId: string) => `arstotzka:pending-interruption:${userId}`

function storePendingInterruption(userId: string, interruption: InterruptionInput) {
  try {
    localStorage.setItem(pendingInterruptionKey(userId), JSON.stringify(interruption))
  } catch {
    // see above
  }
}

function readPendingInterruption(userId: string): InterruptionInput | null {
  try {
    const raw = localStorage.getItem(pendingInterruptionKey(userId))
    return raw ? (JSON.parse(raw) as InterruptionInput) : null
  } catch {
    return null
  }
}

function clearPendingInterruption(userId: string) {
  try {
    localStorage.removeItem(pendingInterruptionKey(userId))
  } catch {
    // see above
  }
}

type Attachment = {
  id: string
  label: string
  fileName: string
  filePath: string
  fileType: string
}

type Rule = {
  id: string
  text: string
}

type VisibleField = {
  label: string
  value: string
  fullWidth?: boolean
}

type DossierCase = {
  id: string
  caseNumber: string
  visibleData: VisibleField[]
  attachments: Attachment[]
}

type Dossier = {
  id: string
  name: string
  displayName?: string | null
  description?: string | null
  /** Time budget of the dossier, in s (180). */
  timeLimit: number
  rules: Rule[]
  cases: DossierCase[]
}

type TaskSession = {
  id: string
  dossierId: string | null
  taskType: string
  taskId: string
  currentCaseIndex: number
  remainingTime: number
  elapsedTime: number
  status: string
}

/**
 * The dossier a NASA-TLX is filled in for. Fixed when the questionnaire opens and
 * never derived from whatever dossier is on screen at submission: that is how
 * questionnaires used to be filed under the wrong dossier.
 */
type NasaTlxTarget = { place: NasaTlxPlace; label: string }

/**
 * A case verdict, frozen at the Approve/Reject click: which case it is for, the marks
 * and the timing. The mental-effort rating is attached to it and saved with it, so
 * nothing that changes on screen in between can redirect it to another case.
 */
type PendingVerdict = {
  sessionId: string
  dossierId: string
  caseId: string
  caseNumber: string
  caseIndex: number
  isLastCase: boolean
  decision: 'APPROVE' | 'REJECT'
  ruleMarks: { ruleId: string; mark: 'PASS' | 'DENIED' }[]
  ruleMarkEvents: RuleMarkEventInput[]
  timeSpentSecs: number
  currentSessionTimeMs: number
  lapStartedAt: number | null
  lapEndedAt: number
  remainingTime: number
  elapsedTime: number
}

type DashboardClientProps = {
  initialDossiers: Dossier[]
  initialSession: TaskSession | null
  initialSessions: TaskSession[]
  /** Finished dossiers that still owe their NASA-TLX, most recent first. */
  awaitingNasaTlxDossierIds: string[]
  initialCurrentCaseLapsTotalMs?: number
  initialCurrentCaseLapCount?: number
  initialCurrentCaseMarkEvents?: RuleMarkEventInput[]
  language: Language
  authUserId: string
  /** A reload during the resting baseline, which follows the warmup, shows it again. */
  showBaselineVideo: boolean
  /** Just after the baseline questionnaire: the tutorial opens before the warmup. */
  showTutorialOnStart: boolean
  /** The end of the experiment (finish time and total time) is stored on the server. */
  experimentEndSaved: boolean
}

/** Waits between attempts to save the end of the experiment, until it is stored (#58). */
const SAVE_END_RETRY_DELAYS_MS: [number, ...number[]] = [2_000, 5_000, 10_000, 30_000]

export default function DashboardClient({ initialDossiers, initialSession, initialSessions, awaitingNasaTlxDossierIds, initialCurrentCaseLapsTotalMs, initialCurrentCaseLapCount, initialCurrentCaseMarkEvents, language, authUserId, showBaselineVideo, showTutorialOnStart, experimentEndSaved }: DashboardClientProps) {
  const [dossiers] = useState<Dossier[]>(initialDossiers)
  const [sessions, setSessions] = useState<TaskSession[]>(initialSessions)
  const [selectedDossier, setSelectedDossier] = useState<Dossier | null>(null)
  const [currentSession, setCurrentSession] = useState<TaskSession | null>(initialSession)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const [nasaTlxTarget, setNasaTlxTarget] = useState<NasaTlxTarget | null>(null)
  // The weighting of the last experimental NASA-TLX sent, for the button that loads it in
  // the next one (#79). Only kept in the page: a reload starts again without it.
  const [previousTlxWeighting, setPreviousTlxWeighting] = useState<TlxWeighting | null>(null)
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)
  const [pendingDossierId, setPendingDossierId] = useState<string | null>(null)
  // A confirmation in flight: a second click must not open the dossier twice.
  const confirmingDossierRef = useRef(false)
  // A dossier is being opened: resumed after a reload, or started after a confirmed
  // change. Another one cannot be chosen meanwhile: opening it would drop that choice,
  // and its confirmation would then switch dossier without suspending this one (#56).
  const [openingDossier, setOpeningDossier] = useState(false)
  // The dossier in progress when the page loaded has been reopened.
  const reopenedActiveDossierRef = useRef(false)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [pendingVerdict, setPendingVerdict] = useState<PendingVerdict | null>(null)
  const [typedRating, setTypedRating] = useState('')
  const [ratingError, setRatingError] = useState('')
  const [ruleMarks, setRuleMarks] = useState<Record<string, 'PASS' | 'DENIED'>>({})
  const [showExperimentCompleteModal, setShowExperimentCompleteModal] = useState(false)
  const [isRedirectingToEnd, setIsRedirectingToEnd] = useState(false)
  const [experimentScores, setExperimentScores] = useState<UserScore | null>(null)
  const [isLoadingResults, setIsLoadingResults] = useState(false)
  // Saving the end of the experiment has failed at least once and is being retried.
  const [endSaveFailing, setEndSaveFailing] = useState(false)
  // The end of the experiment is handled once per page, even when React runs effects twice.
  const experimentEndHandledRef = useRef(false)
  const [showTimerExpiredToast, setShowTimerExpiredToast] = useState(false)
  // Every mark made on the case in progress, across all its laps. Persisted when the
  // case is left unfinished and restored when the participant comes back to it.
  const ruleMarkEventsRef = useRef<RuleMarkEventInput[]>([])
  // Stamp state for Task 3 - stamp animation on Approve/Reject
  const [stampDecision, setStampDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
  const stampTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const videoContainerRef = useRef<HTMLDivElement>(null)
  const [baselinePhase, setBaselinePhase] = useState<'counting' | 'ready' | 'done'>(
    showBaselineVideo ? 'counting' : 'done'
  )
  const baselineIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const baselineVideoOverlayRef = useRef<HTMLDivElement>(null)
  const [showTutorial, setShowTutorial] = useState(showTutorialOnStart && !showBaselineVideo)
  const t = TRANSLATIONS[language]
  // The events every action records wait here until the server has stored them.
  const outbox = useEventOutbox(authUserId)
  // The experiment, dossier and case clocks. They are read at render time; the
  // periodic repaint only refreshes what is shown, it never adds time.
  const { session, sessionRef, apply, prepare, applyStep, experimentStatus } = useParticipantSession({
    storageKey: `arstotzka_experiment_timer:${authUserId}`,
    ownerId: authUserId,
    awaitingNasaTlx: awaitingNasaTlxDossierIds.length > 0,
    outbox
  })
  const reading = readSession(session, Date.now())
  const isWorking = session.phase === 'working'
  const currentCaseIndex = reading.case?.index ?? 0
  const remainingTime = reading.dossier?.remainingSecs ?? 0
  const currentLap = reading.case?.lapNumber ?? 1

  /** The NASA-TLX of a dossier: it rates that dossier, after its last case. */
  const nasaTlxTargetFor = (dossierId: string): NasaTlxTarget | null => {
    const dossier = dossiers.find(d => d.id === dossierId)
    if (!dossier) return null
    return {
      place: { dossierId: dossier.id, caseId: dossier.cases.at(-1)?.id ?? null },
      label: dossier.displayName || dossier.name
    }
  }

  /** The internal name of a dossier, which says whether it is a warm-up one. */
  const dossierNameOf = (dossierId: string): string => dossiers.find(d => d.id === dossierId)?.name ?? ''

  /**
   * Shows the marks of the case in progress. A case left unfinished resumes with the
   * marks already made on it; a new case starts with none.
   */
  const showCaseMarks = (events: RuleMarkEventInput[]) => {
    ruleMarkEventsRef.current = [...events]
    setRuleMarks(marksFromEvents(events))
  }

  /**
   * Starts the clocks of a dossier, or resumes them where it was left: its countdown,
   * its case in progress and the time of that case's earlier laps.
   */
  const openDossier = (dossier: Dossier, progress: Omit<DossierToOpen, 'dossierId' | 'caseIds' | 'timeLimitSecs'>) => {
    apply({
      type: 'openDossier',
      dossier: { dossierId: dossier.id, caseIds: dossier.cases.map(c => c.id), timeLimitSecs: dossier.timeLimit, ...progress }
    })
    // A resumption has no call of its own to go with.
    outbox.flush()
  }

  /**
   * What is stored when the dossier in progress is suspended at a given time; null when
   * no lap is in progress. After choosing another dossier, the lap ended at the choice.
   */
  const interruptionAt = (at: number): InterruptionInput | null => {
    const suspension = suspensionAt(sessionRef.current, at)
    if (!currentSession || !selectedDossier || !suspension) return null
    return {
      sessionId: currentSession.id,
      remainingTime: suspension.remainingSecs,
      elapsedTime: suspension.elapsedSecs,
      currentCaseIndex: suspension.caseIndex,
      caseId: selectedDossier.cases[suspension.caseIndex]?.id,
      caseTimeMs: suspension.lapMs,
      // Saved so the marks survive the suspension and come back on resumption.
      ruleMarkEvents: ruleMarkEventsRef.current,
      lapStartedAt: suspension.lapStartedAt,
      lapEndedAt: suspension.lapEndedAt
    }
  }

  const handleRuleMark = (ruleId: string, mark: 'PASS' | 'DENIED') => {
    const at = Date.now()
    const caseInProgress = readSession(sessionRef.current, at).case
    // While logging out the marks are being stored with the suspension (#55).
    if (!caseInProgress || sessionRef.current.phase === 'leaving') return
    // The rules are marked in order: a locked rule takes no mark (ADR 0006).
    if (!canMarkRule(selectedDossier?.rules.map(r => r.id) ?? [], ruleMarks, ruleId)) return
    const previous = ruleMarks[ruleId]
    ruleMarkEventsRef.current.push({
      ruleId,
      mark,
      sequence: ruleMarkEventsRef.current.length + 1,
      elapsedMs: caseInProgress.elapsedMs,
      // Time since the current continuous stretch began. On the first mark of a lap
      // after an interruption this is the resumption lag.
      sinceResumeMs: caseInProgress.lapMs,
      lapNumber: caseInProgress.lapNumber,
      isRevision: previous !== undefined && previous !== mark,
      occurredAt: at
    })
    setRuleMarks(prev => ({ ...prev, [ruleId]: mark }))
  }

  const allRulesMarked = selectedDossier
    ? selectedDossier.rules.every(r => ruleMarks[r.id])
    : false
  const anyDenied = selectedDossier
    ? selectedDossier.rules.some(r => ruleMarks[r.id] === 'DENIED')
    : false
  const canApprove = !!(selectedDossier && allRulesMarked && !anyDenied)
  const canReject = !!(allRulesMarked && anyDenied)

  useEffect(() => {
    // A finished dossier still owes its NASA-TLX (a reload landed on the
    // questionnaire): that is asked first, and no dossier is resumed underneath it.
    // Resuming used to restart the clocks of the finished dossier behind the
    // questionnaire, and a second reload then filed the questionnaire time as a lap.
    if (awaitingNasaTlxDossierIds.length > 0) {
      const pending = readPendingInterruption(authUserId)
      if (pending) {
        saveInterruption(pending)
          .then(() => clearPendingInterruption(authUserId))
          .catch(err => console.error('Could not restore the interruption saved before the reload:', err))
      }
      return
    }

    if (!initialSession) return
    const activeDossier = dossiers.find(d => d.id === initialSession.dossierId)
    if (!activeDossier) return
    let cancelled = false
    setSelectedDossier(activeDossier)
    setOpeningDossier(true)

    const resumeActiveDossier = async () => {
      let state = {
        currentCaseIndex: initialSession.currentCaseIndex,
        elapsedTime: initialSession.elapsedTime || 0,
        lapsTotalMs: initialCurrentCaseLapsTotalMs || 0,
        lapCount: initialCurrentCaseLapCount || 0,
        markEvents: initialCurrentCaseMarkEvents ?? []
      }

      // After a reload, the unload beacon may not have been processed yet when this
      // page was rendered, so the props can predate it. Re-send the copy kept in
      // localStorage (the server ignores it if the beacon got there first) and read
      // the dossier back before resuming.
      const pending = readPendingInterruption(authUserId)
      if (pending) {
        try {
          await saveInterruption(pending)
          const fresh = await getActiveCaseProgress()
          if (fresh && fresh.sessionId === initialSession.id) {
            state = { ...fresh, elapsedTime: fresh.elapsedTime || 0 }
          }
          clearPendingInterruption(authUserId)
        } catch (err) {
          console.error('Could not restore the interruption saved before the reload:', err)
        }
      }
      if (cancelled) return
      setOpeningDossier(false)
      // React runs this effect twice in development: the dossier is reopened, and its
      // resumption recorded, only once.
      if (reopenedActiveDossierRef.current) return
      reopenedActiveDossierRef.current = true

      showCaseMarks(state.markEvents)
      if (initialSession.status === 'IN_PROGRESS' || initialSession.status === 'INTERRUPTED') {
        openDossier(activeDossier, {
          caseIndex: state.currentCaseIndex,
          elapsedSecs: state.elapsedTime,
          previousLapsMs: state.lapsTotalMs,
          previousLapCount: state.lapCount,
          // The dossier was in progress before the page loaded.
          resumed: true
        })
      }
    }

    void resumeActiveDossier()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSession, dossiers])

  // The countdown has reached 0 s while working on the dossier: warn once per dossier,
  // not again on coming back to it or after a reload (#57).
  const timeUpWarningDue = isTimeUpWarningDue(session, Date.now())
  useEffect(() => {
    // The session, not this render, says whether the warning is still due: React runs
    // effects twice in development.
    if (!timeUpWarningDue || !isTimeUpWarningDue(sessionRef.current, Date.now())) return
    setShowTimerExpiredToast(true)
    playAlertSound()
    // The event carries the instant the countdown reached 0, whenever this notices it.
    // Storing it also flags the dossier, so the dataset can flag or exclude it.
    apply({ type: 'timeUp' })
    outbox.flush()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUpWarningDue])

  // Each NASA-TLX that shows is recorded once, even when React runs effects twice.
  const nasaTlxShownRef = useRef<string | null>(null)
  useEffect(() => {
    if (!nasaTlxTarget) {
      nasaTlxShownRef.current = null
      return
    }
    if (nasaTlxShownRef.current === nasaTlxTarget.place.dossierId) return
    // Only once the session is on the questionnaire does the opening count; until then
    // this runs again as the phase changes.
    const { events } = apply({ type: 'openNasaTlx', place: nasaTlxTarget.place })
    if (events.length > 0) nasaTlxShownRef.current = nasaTlxTarget.place.dossierId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nasaTlxTarget, session.phase])

  useEffect(() => {
    if (!showTimerExpiredToast) return
    const id = setTimeout(() => setShowTimerExpiredToast(false), 6000)
    return () => clearTimeout(id)
  }, [showTimerExpiredToast])

  useEffect(() => {
    const handleBeforeUnload = () => {
      // Also with the confirmation of another dossier open: the lap ended at the choice
      // but is not stored yet.
      const suspension = interruptionAt(Date.now())
      if (!suspension) return
      // Queued events go along; without a suspension they stay queued for the next page.
      const delivery = { ...suspension, events: outbox.pending() }
      // The beacon can arrive after the reloaded page is rendered; the stored copy is
      // re-sent by that page so nothing done before the reload is lost.
      storePendingInterruption(authUserId, delivery)
      navigator.sendBeacon('/api/interruption', JSON.stringify(delivery))
    }

    // The reload is recorded only once the page is really leaving: beforeunload also
    // fires when the participant then stays. The next page sends it.
    const handlePageHide = () => { apply({ type: 'reloadPage' }) }

    window.addEventListener('beforeunload', handleBeforeUnload)
    window.addEventListener('pagehide', handlePageHide)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('pagehide', handlePageHide)
    }
    // The clocks are read from the session ref at unload time; only the dossier in
    // progress has to be current here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSession, selectedDossier])

  useEffect(() => {
    return () => {
      if (stampTimeoutRef.current) {
        clearTimeout(stampTimeoutRef.current)
      }
    }
  }, [])

  const toggleFullscreen = useCallback(() => {
    const el = videoContainerRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      el.requestFullscreen()
    }
  }, [])

  // After the 2 min of the baseline, back to the dossier list: the boss's Teams message
  // then assigns the first experimental dossier.
  const handleMinimizeClick = useCallback(() => {
    setBaselinePhase('done')
  }, [])

  const closeTutorial = useCallback(() => {
    setShowTutorial(false)
    // The tutorial after the questionnaire is shown once: a reload does not bring it back.
    if (new URLSearchParams(window.location.search).has('tutorial')) {
      window.history.replaceState({}, '', '/dashboard')
    }
  }, [])

  useEffect(() => {
    const target = awaitingNasaTlxDossierIds.map(nasaTlxTargetFor).find(t => t !== null)
    if (target) setNasaTlxTarget(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (awaitingNasaTlxDossierIds.length > 0) return
    if (showExperimentCompleteModal) return
    const allDossierIds = dossiers.map(d => d.id)
    const allCompleted = allDossierIds.length > 0 &&
      allDossierIds.every(id => initialSessions.some(s => s.dossierId === id && s.status === 'COMPLETED'))
    if (!allCompleted || experimentEndHandledRef.current) return
    experimentEndHandledRef.current = true
    // A reload after the end shows the final window again: its button is the only way
    // on to the closing page. An end already stored is never sent again, so a reload
    // that lost the experiment clock cannot overwrite it; one not stored yet is (#58).
    if (experimentEndSaved) {
      void showExperimentResults()
    } else if (sessionRef.current.phase === 'finished') {
      void (async () => {
        await saveExperimentEnd(readSession(sessionRef.current, Date.now()).experimentMs)
        await showExperimentResults()
      })()
    } else {
      void finalizeExperiment()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (baselinePhase !== 'counting') return

    document.body.style.overflow = 'hidden'

    let secondsLeft = 120
    baselineIntervalRef.current = setInterval(() => {
      secondsLeft--
      if (secondsLeft <= 0) {
        clearInterval(baselineIntervalRef.current!)
        setBaselinePhase('ready')
      }
    }, 1000)

    return () => {
      clearInterval(baselineIntervalRef.current!)
      document.body.style.overflow = ''
    }
  }, [baselinePhase])

  useEffect(() => {
    if (baselinePhase === 'ready') {
      window.history.replaceState({}, '', '/dashboard')
    }
  }, [baselinePhase])

  /**
   * Logging out navigates inside the app: no unload, so nothing would store the case in
   * progress (#55). The click ends its lap and pauses it at once, which also locks the
   * case while the suspension is stored; only once it is stored does the participant
   * log out. If it cannot be stored, the participant stays, in the same lap.
   */
  const handleLogout = async () => {
    // A dossier still opening would start a lap that nothing then suspends.
    if (openingDossier || !canLogOut(sessionRef.current) || !showsLogOut(sessionRef.current)) return
    const loggedOutAt = Date.now()
    const logoutStep = prepare({ type: 'logOut' }, loggedOutAt)
    if (logoutStep.events.some(e => e.type === 'DOSSIER_SUSPENDED')) {
      // Applied before it is stored: its events go along with the call below, or with
      // nothing if it fails, since then the suspension did not happen.
      applyStep(logoutStep, { stored: true })
      const suspension = interruptionAt(loggedOutAt)
      try {
        if (!suspension) throw new Error('No case in progress to suspend')
        await outbox.sendWith(events => saveInterruption({ ...suspension, events }), logoutStep.events)
      } catch (err) {
        console.error('Could not suspend the dossier in progress; not logging out:', err)
        // A time-up the logout noticed did happen: it is recorded all the same.
        outbox.queue(logoutStep.events.filter(e => e.type !== 'DOSSIER_SUSPENDED'))
        apply({ type: 'cancelLogOut' })
        return
      }
    } else {
      outbox.flush()
    }
    try {
      await logoutUser()
    } catch (err) {
      // The dossier left behind is already suspended: reloading resumes from what the
      // server has, as after any reload.
      console.error('Could not log out:', err)
      window.location.reload()
    }
  }

  // The header hides «Cerrar sesión» while a case is in progress or a dossier is opening.
  const logOutShown = showsLogOut(session) && !openingDossier
  useEffect(() => { setLogOutAvailable(logOutShown) }, [logOutShown])
  useEffect(() => () => setLogOutAvailable(true), [])

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault()
      void handleLogout()
    }
    window.addEventListener(LOGOUT_REQUEST_EVENT, handler)
    return () => window.removeEventListener(LOGOUT_REQUEST_EVENT, handler)
    // As on unload: the clocks are read from the session ref at the click; only the
    // dossier in progress, and whether one is opening, have to be current here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSession, selectedDossier, openingDossier])

  useEffect(() => {
    const handler = () => setShowTutorial(true)
    window.addEventListener('arstotzka:tutorial:open', handler)
    return () => window.removeEventListener('arstotzka:tutorial:open', handler)
  }, [])

  const handleSelectDossier = (dossierId: string) => {
    // Not while the verdict is stamped or rated, a dossier is opening, or another change
    // waits for its confirmation: there is no case in progress to pause and suspend (#56).
    if (showExperimentCompleteModal || openingDossier || !canChooseDossier(sessionRef.current)) return

    const chosen = dossiers.find(d => d.id === dossierId)
    if (!chosen) return

    // The dossier and case clocks pause at the choice; the experiment clock goes on.
    // Nothing is suspended yet: only a confirmation suspends the dossier in progress.
    apply({ type: 'chooseDossier', choice: { dossierId: chosen.id, key: chosen.name } })
    outbox.flush()
    setPendingDossierId(dossierId)
    setShowConfirmationModal(true)
  }

  /** A cancelled change: the same dossier and the same lap go on, with nothing stored. */
  const handleCancelDossierChange = () => {
    setShowConfirmationModal(false)
    setPendingDossierId(null)
    apply({ type: 'cancelDossierChange' })
    outbox.flush()
  }

  const handleConfirmDossier = async () => {
    if (!pendingDossierId || confirmingDossierRef.current) return
    confirmingDossierRef.current = true
    setOpeningDossier(true)
    // This click is the user gesture that lets the time-up warning play later on.
    primeAlertSound()

    setShowConfirmationModal(false)
    const dossier = dossiers.find(d => d.id === pendingDossierId)
    if (!dossier) {
      confirmingDossierRef.current = false
      setOpeningDossier(false)
      return
    }

    // The change is applied only once the server has stored what it leads to: the
    // suspension of the dossier left behind, its lap ended at the choice, together with
    // the events that record the confirmation and the suspension.
    const confirmedAt = Date.now()
    const confirmation = prepare({ type: 'confirmDossierChange' }, confirmedAt)
    const suspends = confirmation.events.some(e => e.type === 'DOSSIER_SUSPENDED')
    const suspension = suspends ? interruptionAt(confirmedAt) : null
    if (suspension) {
      try {
        await outbox.sendWith(events => saveInterruption({ ...suspension, events }), confirmation.events)
      } catch (err) {
        // Nothing was stored, so the change did not happen: it ends as a cancelled
        // change and the same lap goes on.
        console.error('Could not suspend the dossier in progress:', err)
        handleCancelDossierChange()
        confirmingDossierRef.current = false
        setOpeningDossier(false)
        return
      }
      applyStep(confirmation, { stored: true })
      const { sessionId, remainingTime, elapsedTime, currentCaseIndex } = suspension
      setSessions(prev => prev.map(s => (s.id === sessionId ? { ...s, status: 'INTERRUPTED', remainingTime, elapsedTime, currentCaseIndex } : s)))
    } else {
      applyStep(confirmation)
      outbox.flush()
    }

    let started: Awaited<ReturnType<typeof startDossier>>
    try {
      started = await startDossier(dossier.id)
    } catch (err) {
      // The dossier left behind is already suspended: reloading resumes from what the
      // server has, as after any reload.
      console.error('Could not start the chosen dossier:', err)
      window.location.reload()
      return
    }
    const { session: newSession, resumed, currentCaseLapCount, currentCaseLapsTotalMs, currentCaseMarkEvents } = started

    // Only now: until the new dossier is open, an unload must still suspend the old one
    // against its own cases.
    setSelectedDossier(dossier)
    setSessions(prev => (prev.some(s => s.id === newSession.id) ? prev.map(s => (s.id === newSession.id ? newSession : s)) : [...prev, newSession]))
    setCurrentSession(newSession)
    // Returning to an interrupted dossier resumes its case in progress instead of
    // restarting it: the time already spent and the marks already made are restored.
    showCaseMarks(currentCaseMarkEvents ?? [])
    openDossier(dossier, {
      caseIndex: newSession.currentCaseIndex,
      elapsedSecs: newSession.elapsedTime || 0,
      previousLapsMs: currentCaseLapsTotalMs || 0,
      previousLapCount: currentCaseLapCount || 0,
      resumed
    })
    setPendingDossierId(null)
    confirmingDossierRef.current = false
    setOpeningDossier(false)
  }

  const openRatingModal = (decision: 'APPROVE' | 'REJECT') => {
    if (stampDecision) return  // already animating, ignore double-clicks
    if (!selectedDossier || sessionRef.current.phase !== 'working' || showExperimentCompleteModal) return
    if (decision === 'APPROVE' && !canApprove) return
    if (decision === 'REJECT' && !canReject) return

    const clickedAt = Date.now()
    const { dossier: dossierClock, case: caseInProgress } = readSession(sessionRef.current, clickedAt)
    const verdictCase = caseInProgress ? selectedDossier.cases[caseInProgress.index] : undefined
    if (!currentSession || !verdictCase || !caseInProgress || !dossierClock) return

    const verdictMarks = selectedDossier.rules.map(r => ({ ruleId: r.id, mark: ruleMarks[r.id] }))
    if (verdictMarks.some(m => !m.mark)) return // the buttons are only enabled with every rule marked

    // The three clocks pause at the click: the rating is not work on the case, and the
    // lap ends here, not when the rating is submitted.
    apply({ type: 'giveVerdict', decision }, clickedAt)

    // The verdict is fixed here, at the click: the rating asked next is saved for this
    // case and with these marks, whatever the screen shows by the time it is confirmed.
    setPendingVerdict({
      sessionId: currentSession.id,
      dossierId: selectedDossier.id,
      caseId: verdictCase.id,
      caseNumber: verdictCase.caseNumber,
      caseIndex: caseInProgress.index,
      isLastCase: caseInProgress.index === selectedDossier.cases.length - 1,
      decision,
      ruleMarks: verdictMarks as PendingVerdict['ruleMarks'],
      ruleMarkEvents: [...ruleMarkEventsRef.current],
      timeSpentSecs: Math.floor(caseInProgress.elapsedMs / 1000),
      currentSessionTimeMs: caseInProgress.lapMs,
      lapStartedAt: caseInProgress.lapStartedAt,
      lapEndedAt: clickedAt,
      remainingTime: dossierClock.remainingSecs,
      elapsedTime: dossierClock.elapsedSecs
    })
    setStampDecision(decision)

    stampTimeoutRef.current = setTimeout(() => {
      setStampDecision(null)
      setTypedRating('')
      setRatingError('')
      setShowRatingModal(true)
      apply({ type: 'openRating' })
    }, 500)
  }

  // Why a typed rating cannot be saved, in the participant's language.
  const ratingProblemText = (problem: 'required' | 'range') =>
    problem === 'required' ? t.dashboardCognitiveLoadErrorRequired : t.dashboardCognitiveLoadErrorRange

  const handleRatingConfirm = async () => {
    const verdict = pendingVerdict
    if (!verdict) return

    const typed = readTypedMentalEffort(typedRating)
    if (typed.problem) {
      setRatingError(ratingProblemText(typed.problem))
      return
    }
    const mentalEffort = typed.rating

    setShowRatingModal(false)
    setRatingError('')
    apply({ type: 'confirmRating', rating: mentalEffort })

    try {
      // The verdict, the rating and anything else still queued go with the verdict.
      await outbox.sendWith(events => submitCaseDecision({
        sessionId: verdict.sessionId,
        caseId: verdict.caseId,
        ruleMarks: verdict.ruleMarks,
        ruleMarkEvents: verdict.ruleMarkEvents,
        timeSpent: verdict.timeSpentSecs,
        currentSessionTimeMs: verdict.currentSessionTimeMs,
        lapStartedAt: verdict.lapStartedAt,
        lapEndedAt: verdict.lapEndedAt,
        mentalEffort,
        remainingTime: verdict.remainingTime,
        elapsedTime: verdict.elapsedTime,
        nextCaseIndex: verdict.isLastCase ? verdict.caseIndex : verdict.caseIndex + 1,
        isDossierComplete: verdict.isLastCase,
        events
      }))
    } catch (err) {
      // Nothing was saved: offer the same verdict again instead of leaving the
      // participant on a case whose buttons no longer respond.
      console.error('Could not save the case verdict:', err)
      setRatingError((err as Error).message)
      setShowRatingModal(true)
      apply({ type: 'openRating' })
      return
    }

    // The verdict is saved: the next case starts from zero, or, after the last one, the
    // dossier is finished and its NASA-TLX follows with the clocks still stopped.
    apply({ type: 'verdictStored' })
    if (verdict.isLastCase) {
      setNasaTlxTarget(nasaTlxTargetFor(verdict.dossierId))
    } else {
      showCaseMarks([])
    }

    setPendingVerdict(null)
    setTypedRating('')
  }

  const finalizeExperiment = async () => {
    const finishedAt = Date.now()
    const { state: finished } = apply({ type: 'finishExperiment' }, finishedAt)
    const totalMs = readSession(finished, finishedAt).experimentMs
    await saveExperimentEnd(totalMs)
    await showExperimentResults()
  }

  /**
   * Stores the end of the experiment, trying again until it is stored (#58): without it
   * the export comes out partial although the participant finished. Meanwhile the final
   * window shows, still loading, so its button cannot take the participant on.
   */
  const saveExperimentEnd = async (totalMs: number) => {
    openFinalWindow()
    await retryUntilDone(() => outbox.sendWith(events => saveExperimentSummary(totalMs, events, Date.now())), {
      delaysMs: SAVE_END_RETRY_DELAYS_MS,
      onFailure: err => {
        console.error('Could not save the end of the experiment; trying again:', err)
        setEndSaveFailing(true)
      }
    })
    setEndSaveFailing(false)
  }

  /** The final window, loading until the results are in. */
  const openFinalWindow = () => {
    setShowCompletionModal(false)
    setShowExperimentCompleteModal(true)
    setIsLoadingResults(true)
  }

  const showExperimentResults = async () => {
    openFinalWindow()

    try {
      const results = await getExperimentResults()
      setExperimentScores(results.scores)

      if (results.csvContent && results.csvFileName) {
        const csvBlob = new Blob([results.csvContent], { type: 'text/csv;charset=utf-8;' })
        const csvUrl = URL.createObjectURL(csvBlob)
        const a = document.createElement('a')
        a.href = csvUrl
        a.download = results.csvFileName
        a.click()
        URL.revokeObjectURL(csvUrl)
      }

      if (results.pdfBase64 && results.pdfFileName) {
        const pdfBytes = Uint8Array.from(atob(results.pdfBase64), c => c.charCodeAt(0))
        const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' })
        const pdfUrl = URL.createObjectURL(pdfBlob)
        const a = document.createElement('a')
        a.href = pdfUrl
        a.download = results.pdfFileName
        a.click()
        URL.revokeObjectURL(pdfUrl)
      }

      if (results.zipBase64 && results.zipFileName) {
        const zipBytes = Uint8Array.from(atob(results.zipBase64), c => c.charCodeAt(0))
        const zipBlob = new Blob([zipBytes], { type: 'application/zip' })
        const zipUrl = URL.createObjectURL(zipBlob)
        const a = document.createElement('a')
        a.href = zipUrl
        a.download = results.zipFileName
        a.click()
        URL.revokeObjectURL(zipUrl)
      }
    } catch (err) {
      console.error('Failed to get experiment results:', err)
    } finally {
      setIsLoadingResults(false)
    }
  }

  const submitNasaTlxFor = (target: NasaTlxTarget) => (answers: NasaTlxAnswers) => {
    apply({ type: 'submitNasaTlx', place: target.place })
    return outbox.sendWith(events => submitNasaTlx({
      taskType: 'DOSSIER',
      taskId: target.place.dossierId,
      taskName: target.label,
      ...answers,
      events
    }))
  }

  const handleNasaTlxComplete = async (target: NasaTlxTarget, progress: NasaTlxProgress, weighting: TlxWeighting) => {
    setNasaTlxTarget(null)
    setPreviousTlxWeighting(prev => previousTlxWeightingAfter(prev, dossierNameOf(target.place.dossierId), weighting))
    setSessions(prev => prev.map(s => (s.dossierId === target.place.dossierId ? { ...s, status: 'COMPLETED' } : s)))

    // The server, not this page's view of the sessions, says what is still owed. A
    // finished dossier without its questionnaire is asked for before anything else,
    // so the experiment can never end with a NASA-TLX missing.
    const next = progress.awaitingNasaTlxDossierIds.map(nasaTlxTargetFor).find(t => t !== null)
    if (next) {
      setNasaTlxTarget(next)
      return
    }

    // The NASA-TLX of the last warmup dossier: the resting baseline follows at once,
    // over the dossier list, with no completion window in between.
    const completedIds = sessions.filter(s => s.status === 'COMPLETED').map(s => s.dossierId)
    if (!progress.allDossiersCompleted && isBaselineDue(dossiers, completedIds, target.place.dossierId)) {
      handleCloseModal()
      setBaselinePhase('counting')
      // A reload during the 2 min shows the video again, from the start.
      window.history.replaceState({}, '', '/dashboard?baselineVideo=1')
      return
    }

    if (!progress.allDossiersCompleted) {
      setShowCompletionModal(true)
      return
    }

    await finalizeExperiment()
  }

  const handleCloseModal = () => {
    setShowCompletionModal(false)
    if (stampTimeoutRef.current) {
      clearTimeout(stampTimeoutRef.current)
      stampTimeoutRef.current = null
    }
    setStampDecision(null)
    setSelectedDossier(null)
    setCurrentSession(null)
    setRuleMarks({})
    ruleMarkEventsRef.current = []
    // Back on the dossier list: only the experiment clock runs.
    apply({ type: 'closeDossier' })
  }

  const handleCloseExperimentCompleteModal = () => {
    setShowExperimentCompleteModal(false)
    if (stampTimeoutRef.current) {
      clearTimeout(stampTimeoutRef.current)
      stampTimeoutRef.current = null
    }
    setStampDecision(null)
    setSelectedDossier(null)
    setCurrentSession(null)
    setRuleMarks({})
    ruleMarkEventsRef.current = []
    window.dispatchEvent(new Event('arstotzka:experiment:complete'))
    setIsRedirectingToEnd(true)
    window.location.href = '/end-questionnaire/thank-you'
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const currentCase = selectedDossier?.cases[currentCaseIndex] || null
  // The panel shows the rules in their stored order, the same in every case and for
  // every participant, and they are marked in that order (ADR 0006).
  const currentRules = useMemo(() => selectedDossier?.rules || [], [selectedDossier?.rules])
  const currentRuleIds = useMemo(() => currentRules.map(r => r.id), [currentRules])
  const ruleToMark = nextRuleToMark(currentRuleIds, ruleMarks)
  const currentVisibleData = currentCase?.visibleData || []
  const currentTaskLabel = selectedDossier?.displayName || selectedDossier?.name
  // The dossier of the verdict being rated, by the code name the participant sees.
  const ratedDossier = pendingVerdict ? dossiers.find(d => d.id === pendingVerdict.dossierId) : undefined
  const ratedDossierName = ratedDossier?.displayName || ratedDossier?.name || ''

  if (isRedirectingToEnd) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-slate-700" />
      </div>
    )
  }

  if (baselinePhase === 'counting' || baselinePhase === 'ready') {
    return (
      <div ref={baselineVideoOverlayRef} className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-900">
        <video
          src="/baseline_fishs.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
        {baselinePhase === 'ready' && (
          <div className="absolute bottom-6 right-6 z-20 flex items-center gap-4">
            <span className="text-amber-100 text-base font-bold bg-amber-600/90 px-5 py-3 rounded-xl backdrop-blur-sm shadow-lg shadow-amber-500/40">
              {t.baselineVideoHint}
            </span>
            <button
              onClick={handleMinimizeClick}
              className="bg-amber-500 hover:bg-amber-400 text-amber-900 rounded-xl p-4 transition-all backdrop-blur-sm animate-pulse ring-4 ring-amber-400/60 shadow-lg shadow-amber-500/50"
              title={t.baselineVideoButton}
              aria-label={t.baselineVideoButton}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex-1 w-full mx-auto p-3 grid grid-cols-1 lg:grid-cols-[380px_1fr_220px] gap-4 items-start h-[calc(100vh-80px)]">
      <div className={`fixed bottom-4 right-4 z-[60] pointer-events-none rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm ${experimentStatus === 'completed' ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900' : experimentStatus === 'paused' ?'bg-amber-50/95 border-amber-200 text-amber-900' : 'bg-white/95 border-slate-200 text-slate-900'}`}>
        <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-500">{t.experimentTimerLabel}</div>
        <div className="mt-1 font-mono text-2xl font-bold tracking-tight">{formatExperimentTime(reading.experimentMs)}</div>
      </div>
      <aside className="bg-white rounded-lg shadow-sm border border-slate-200 h-full flex flex-col overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-800 uppercase tracking-wide text-sm">{t.dashboardPolicy}</h2>
        </div>
        <div className="p-4 flex-1 flex flex-col gap-6 overflow-y-auto">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{t.dashboardActiveDossier}</label>
            <select
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm font-medium"
              value={selectedDossier?.id || ''}
              disabled={openingDossier || !canChooseDossier(session)}
              onChange={(e) => handleSelectDossier(e.target.value)}
            >
              <option value="" disabled>{t.dashboardNoDossier}</option>
              {dossiers.map(d => {
                const s = sessions.find(session => session.dossierId === d.id)
                const isCompleted = s?.status === 'COMPLETED'
                const isInProgress = s?.status === 'IN_PROGRESS' || s?.status === 'INTERRUPTED'
                let labelExtra = ''
                if (isCompleted) labelExtra = ` ${t.dashboardAlreadyCompleted}`
                if (isInProgress) labelExtra = ` ${t.dashboardInProgress}`
                return (
                  <option
                    key={d.id}
                    value={d.id}
                    disabled={isCompleted}
                    style={{
                      backgroundColor: isCompleted ? '#dcfce7' : isInProgress ? '#ffedd5' : undefined,
                      color: '#0f172a'
                    }}
                  >
                    {d.displayName || d.name}{labelExtra}
                  </option>
                )
              })}
            </select>
          </div>

          {selectedDossier && (
            <div className="border-t border-slate-100 pt-4 flex-1">
              <h3 className="font-medium text-slate-900 mb-3">{selectedDossier.displayName || selectedDossier.name} {t.dashboardRules}</h3>
              <p className="mb-3 p-2 bg-amber-50 border border-amber-200 rounded text-sm text-amber-900">
                {t.dashboardRuleEvidenceHint}
              </p>
              <div className="space-y-3">
              {currentRules.map((rule, idx) => (
                  <div
                    key={rule.id}
                    aria-current={rule.id === ruleToMark ? 'step' : undefined}
                    className={`p-3 rounded text-base text-slate-700 shadow-sm ${rule.id === ruleToMark ? 'bg-amber-50 border-2 border-amber-400' : 'bg-blue-50 border border-blue-100'}`}
                  >
                    <strong>{t.dashboardRuleTitle.replace('{n}', String(idx + 1))}</strong> {rule.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      <section className="bg-white rounded-lg shadow-sm border border-slate-200 h-full flex flex-col relative overflow-hidden">
        {!selectedDossier ? (
          <div ref={videoContainerRef} className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-10">
            <video
              src="/baseline_fishs.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <button
              onClick={toggleFullscreen}
              className="absolute bottom-6 right-6 z-20 bg-black/40 hover:bg-black/60 text-white rounded-lg p-3 transition-all backdrop-blur-sm"
              title={language === 'es' ? 'Pantalla completa' : 'Fullscreen'}
              aria-label={language === 'es' ? 'Pantalla completa' : 'Fullscreen'}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>
          </div>
        ) : null}

        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center gap-3">
          
          {currentTaskLabel && <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider">{currentTaskLabel} {t.dashboardCaseActive}</span>}
          <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2.5 py-1 rounded ml-auto">
            {t.dashboardProgress}: {currentCaseIndex + 1} / {selectedDossier?.cases.length || 0}
          </span>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          {selectedDossier && currentCase && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8 animate-in fade-in duration-300">
              {currentVisibleData.map((field, idx) => {
                if (field.fullWidth) {
                  return (
                    <div key={idx} className="md:col-span-2">
                      <div className="flex items-center gap-2 mb-3">
                        <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span className="text-sm font-semibold text-slate-500 uppercase tracking-widest">{field.label}</span>
                      </div>
                      <div
                        className="w-full min-h-[260px] rounded-sm bg-[#FAFAF8] border-t border-r border-b border-slate-300 shadow-[0_2px_8px_rgba(0,0,0,0.10),inset_0_1px_0_rgba(255,255,255,0.8)] px-10 py-8 text-lg leading-relaxed text-slate-800 text-justify border-l-4 border-l-slate-400 relative"
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                      >
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200 rounded-t-sm opacity-60" />
                        <span dangerouslySetInnerHTML={{ __html: field.value }} />
                      </div>
                    </div>
                  )
                }
                // Non-narrative fields are absent from visibleData after the data rewrite; this is a safe guard.
                return null
              })}

              {currentCase.attachments.length > 0 && (
                <div className="md:col-span-2">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{t.dashboardAttachmentsLabel}</h4>
                  <div className="flex flex-wrap gap-2">
                    {currentCase.attachments.map(attachment => (
                      <a
                        key={attachment.id}
                        href={attachment.filePath}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                      >
                        <span>{attachment.label}</span>
                        <span className="text-slate-400">{t.dashboardAttachmentOpen}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="md:col-span-2 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardVerdict}</label>
                  <div className="rounded-lg border border-slate-200 overflow-hidden mx-auto max-w-2xl">
                    <table className="w-full text-base">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                        <tr>
                          <th scope="col" className="text-left px-3 py-2">{t.dashboardRules}</th>
                          <th scope="col" className="text-center px-3 py-2 w-24">{t.dashboardRulePass}</th>
                          <th scope="col" className="text-center px-3 py-2 w-24">{t.dashboardRuleDenied}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentRules.map((rule, idx) => {
                          // Marked in order (ADR 0006): a locked rule keeps its row, with the controls off.
                          const locked = !canMarkRule(currentRuleIds, ruleMarks, rule.id)
                          const isNext = rule.id === ruleToMark
                          return (
                          <tr
                            key={rule.id}
                            aria-current={isNext ? 'step' : undefined}
                            className={`border-t border-slate-100 ${isNext ? 'bg-amber-50 outline outline-2 -outline-offset-2 outline-amber-400' : ''}`}
                          >
                            <td className="px-3 py-3 text-slate-700">
                              <span className="font-semibold mr-2">Req. {idx + 1}</span>
                            </td>
                            <td className="text-center">
                              <input
                                type="radio"
                                name={`rule-${rule.id}`}
                                checked={ruleMarks[rule.id] === 'PASS'}
                                disabled={locked}
                                onChange={() => handleRuleMark(rule.id, 'PASS')}
                                aria-label={`${t.dashboardRulePass} — ${rule.text}`}
                                className="h-6 w-6 text-green-600 focus:ring-green-500 disabled:opacity-30 disabled:cursor-not-allowed"
                              />
                            </td>
                            <td className="text-center">
                              <input
                                type="radio"
                                name={`rule-${rule.id}`}
                                checked={ruleMarks[rule.id] === 'DENIED'}
                                disabled={locked}
                                onChange={() => handleRuleMark(rule.id, 'DENIED')}
                                aria-label={`${t.dashboardRuleDenied} — ${rule.text}`}
                                className="h-6 w-6 text-red-600 focus:ring-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
                              />
                            </td>
                          </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {!allRulesMarked && (
                    <p className="mt-2 text-xs text-slate-500">{t.dashboardMarkAllRules}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-sm font-medium text-slate-500 italic">
          {t.dashboardAwaiting}
        </div>
        {stampDecision && (
          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
            <div className={`animate-stamp-slam border-4 border-dashed px-8 py-4 ${
              stampDecision === 'APPROVE'
                ? 'border-green-600 text-green-700 bg-green-50/80'
                : 'border-red-700 text-red-800 bg-red-50/80'
            }`}>
              <span className="text-4xl font-black uppercase tracking-wider" style={{ fontFamily: "'Courier New', Courier, monospace" }}>
                {stampDecision === 'APPROVE' ? 'APPROVED' : 'REJECTED'}
              </span>
            </div>
          </div>
        )}
      </section>

      <aside className="h-full flex flex-col gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 relative overflow-hidden">
          {!selectedDossier && <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10" />}

          <div className="grid grid-cols-1 gap-4 text-center mb-6">
            <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardTimeRemaining}</span>
              <strong className={`text-4xl font-mono font-bold tracking-tighter ${remainingTime < 30 && isWorking ?'text-red-600 animate-pulse' : 'text-slate-800'}`}>
                {formatTime(remainingTime)}
              </strong>
            </div>
            <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100 mt-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardCaseTime}</span>
              <strong className="text-3xl font-mono font-bold tracking-tighter text-slate-800">
                {formatCaseTime(Math.floor((reading.case?.elapsedMs ?? 0) / 1000))}
              </strong>
              {currentLap > 1 && (
                <span className="text-xs text-slate-400 font-medium mt-1">
                  {t.dashboardLap} {currentLap}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
    <button
              onClick={() => openRatingModal('APPROVE')}
              disabled={!selectedDossier || !isWorking || !canApprove || showExperimentCompleteModal}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-green-500 focus:ring-offset-1 text-lg"
            >
              {t.dashboardApprove}
            </button>
            <button
              onClick={() => openRatingModal('REJECT')}
              disabled={!selectedDossier || !isWorking || !canReject || showExperimentCompleteModal}
              className="w-full bg-red-800 hover:bg-red-900 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-slate-700 focus:ring-offset-1 text-lg"
            >
              {t.dashboardReject}
            </button>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
          <p className="text-sm text-blue-800 leading-relaxed">
            <strong>{t.dashboardGoalLabel}:</strong> {t.dashboardGoalBody}
          </p>
        </div>
      </aside>

      {nasaTlxTarget && (
        // Keyed by dossier: each questionnaire starts empty, so answers given for one
        // dossier can never carry over to another one's.
        <NasaTlxModal
          key={nasaTlxTarget.place.dossierId}
          taskName={nasaTlxTarget.label}
          language={language}
          submit={submitNasaTlxFor(nasaTlxTarget)}
          onComplete={(progress, weighting) => handleNasaTlxComplete(nasaTlxTarget, progress, weighting)}
          offersPreviousWeighting={offersPreviousTlxWeighting(dossierNameOf(nasaTlxTarget.place.dossierId))}
          previousWeighting={previousTlxWeighting}
        />
      )}

      {showCompletionModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.dashboardCompletionTitle}</h2>
            <p className="text-slate-500 mb-8">{t.dashboardCompletionBody}</p>

            <button
              onClick={handleCloseModal}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors"
            >
              {t.dashboardCompletionReturn}
            </button>
          </div>
        </div>
      )}

      {showExperimentCompleteModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-8 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2 text-center">{t.experimentCompleteTitle}</h2>
            <p className="text-slate-500 mb-4 text-center">{t.experimentCompleteBody}</p>
            <p className="text-lg font-semibold text-slate-800 mb-6 text-center">{t.experimentCompleteTime.replace('{time}', formatExperimentTime(reading.experimentMs))}</p>

            {isLoadingResults && (
              <div className="flex items-center justify-center py-4 mb-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
                <span className="ml-3 text-sm text-slate-500">{language === 'es' ? 'Generando informe...' : 'Generating report...'}</span>
              </div>
            )}

            {endSaveFailing && (
              <p className="mb-4 text-sm text-amber-700 text-center">
                {language === 'es'
                  ? 'Aún no se ha podido guardar el final del experimento; se sigue intentando. No cierres esta página y avisa a quien dirige el experimento.'
                  : 'The end of the experiment could not be saved yet; still trying. Please keep this page open and tell the experimenter.'}
              </p>
            )}

            {experimentScores && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3 text-center">{t.resultsBreakdownTitle}</h3>
                {/* ADR 0005: the rules judged correctly and the time on the cases, apart. */}
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-slate-100 text-left text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-xs font-semibold uppercase">{t.resultsColumnDossier}</th>
                      <th className="px-3 py-2 text-xs font-semibold uppercase text-center">{t.resultsColumnCorrectRules}</th>
                      <th className="px-3 py-2 text-xs font-semibold uppercase text-center">{t.resultsColumnTime}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {experimentScores.perDossier.map(d => (
                      <tr key={d.dossierId} className="border-t text-slate-700">
                        <td className="px-3 py-2 text-xs">{d.dossierName}</td>
                        <td className="px-3 py-2 text-center text-xs">{formatRulesOf(t.resultsRulesOf, d.correctRules, d.totalRules)}</td>
                        <td className="px-3 py-2 text-center text-xs font-mono">{formatMinutesSeconds(d.timeMs)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 font-semibold text-slate-800">
                      <td className="px-3 py-2 text-xs">{t.resultsTotalLabel}</td>
                      <td className="px-3 py-2 text-center text-xs">
                        {formatRulesWithShare(t.resultsRulesOf, experimentScores.totalCorrectRules, experimentScores.totalRules)}
                      </td>
                      <td className="px-3 py-2 text-center text-xs font-mono">{formatMinutesSeconds(experimentScores.totalTimeMs)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {!isLoadingResults && (
              <button
                onClick={handleCloseExperimentCompleteModal}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-medium py-3 rounded-md transition-colors"
              >
                {t.experimentCompleteClose}
              </button>
            )}
          </div>
        </div>
      )}

      {showConfirmationModal && pendingDossierId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.dashboardConfirmTitle}</h2>
            <p className="text-slate-600 mb-2">
              {(() => { const foundDossier = dossiers.find(d => d.id === pendingDossierId); return t.dashboardConfirmSelected.replace('{name}', foundDossier?.displayName || foundDossier?.name || ''); })()}
            </p>
            <p className="text-slate-500 text-sm mb-8">{t.dashboardConfirmRemaining}</p>

            <button onClick={handleConfirmDossier} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none">
              {t.dashboardConfirmStart}
            </button>
            <button
              onClick={handleCancelDossierChange}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-slate-200 focus:ring-offset-2 focus:outline-none"
            >
              {t.dashboardConfirmCancel}
            </button>
          </div>
        </div>
      )}

      {showTimerExpiredToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[120] w-full max-w-sm animate-in slide-in-from-top-4 duration-300">
          <div className="bg-red-700 text-white rounded-xl shadow-2xl px-5 py-4 flex items-start gap-3">
            <svg className="w-5 h-5 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <div>
              <p className="font-bold text-sm">{t.dossierTimerExpiredTitle}</p>
              <p className="text-sm text-red-100 mt-0.5">{t.dossierTimerExpiredBody}</p>
            </div>
            <button
              onClick={() => setShowTimerExpiredToast(false)}
              className="ml-auto shrink-0 text-red-200 hover:text-white transition-colors"
              aria-label="Close"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {showRatingModal && pendingVerdict && (
        <MentalEffortModal
          t={t}
          prompt={ratingPrompt(t.dashboardCognitiveLoadPrompt, pendingVerdict.caseIndex, ratedDossierName)}
          value={typedRating}
          error={ratingError || null}
          onChange={(typed) => {
            setTypedRating(typed)
            const { problem } = readTypedMentalEffort(typed)
            setRatingError(problem ? ratingProblemText(problem) : '')
          }}
          onConfirm={handleRatingConfirm}
          onBack={() => {
            setShowRatingModal(false)
            setPendingVerdict(null) // marks can still change: a new verdict is frozen at the next click
            setTypedRating('')
            // Same lap continues: it now ends at the next verdict click.
            apply({ type: 'backFromRating' })
            outbox.flush()
          }}
        />
      )}

      <TutorialModal
        show={showTutorial}
        language={language}
        onClose={closeTutorial}
      />
    </div>
  )
}
