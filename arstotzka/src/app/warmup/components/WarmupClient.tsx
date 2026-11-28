'use client'

import { useMemo, useState, useEffect } from 'react'
import Link from 'next/link'
import type { Language } from '@/lib/i18n'
import { TRANSLATIONS } from '@/lib/i18n'
import type { WarmupDossier, WarmupCase } from '../data'
import WarmupNasaTlxModal from './WarmupNasaTlxModal'
import { useCaseTimer, formatCaseTime } from '../../dashboard/hooks/useCaseTimer'
import { ratingPrompt } from '@/lib/rating-prompt'
import { readTypedMentalEffort } from '@/lib/mental-effort'
import MentalEffortModal from '@/components/MentalEffortModal'
import { canMarkRule, nextRuleToMark } from '@/lib/rule-mark-events'

type Labels = Record<keyof typeof TRANSLATIONS['en'], string>

type WarmupClientProps = {
  language: Language
  labels: Labels
  dossiers: WarmupDossier[]
}

type CaseDecision = {
  caseNumber: string
  decision: 'APPROVE' | 'REJECT'
  ruleMarks: Record<string, 'PASS' | 'DENIED'>
  mentalEffort: number
}

type DossierState = {
  decisions: CaseDecision[]
  currentCaseIndex: number
  completed: boolean
}

export default function WarmupClient({ language, labels: t, dossiers }: WarmupClientProps) {
  const [activeDossierIndex, setActiveDossierIndex] = useState<number | null>(null)
  const [dossierStates, setDossierStates] = useState<Record<number, DossierState>>(
    () => Object.fromEntries(dossiers.map(d => [d.orderIndex, { decisions: [], currentCaseIndex: 0, completed: false }]))
  )
  const [showNasaTlx, setShowNasaTlx] = useState(false)
  const [allCompleted, setAllCompleted] = useState(false)

  // Per-case form state
  const [pendingDecision, setPendingDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
  const [typedRating, setTypedRating] = useState<string>('')
  const [validationError, setValidationError] = useState<string | null>(null)
  // Why a typed rating cannot be saved, in the participant's language.
  const ratingProblemText = (problem: 'required' | 'range') =>
    problem === 'required' ? t.dashboardCognitiveLoadErrorRequired : t.dashboardCognitiveLoadErrorRange
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ruleMarks, setRuleMarks] = useState<Record<string, 'PASS' | 'DENIED'>>({})
  const [dossierTimer, setDossierTimer] = useState(180) // 3 minutes in seconds
  const [isDossierTimerRunning, setIsDossierTimerRunning] = useState(false)

  const caseTimer = useCaseTimer()

  useEffect(() => {
    if (!isDossierTimerRunning) return
    const interval = setInterval(() => {
      setDossierTimer(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          setIsDossierTimerRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isDossierTimerRunning])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const activeDossier = useMemo(
    () => activeDossierIndex !== null ? dossiers.find(d => d.orderIndex === activeDossierIndex) ?? null : null,
    [activeDossierIndex, dossiers]
  )
  const activeState = activeDossier ? dossierStates[activeDossier.orderIndex] : null
  const activeCase: WarmupCase | null = activeDossier && activeState
    ? activeDossier.cases[activeState.currentCaseIndex] ?? null
    : null

  const activeRuleIds = useMemo(() => activeDossier?.rules.map(r => r.id) ?? [], [activeDossier])
  const ruleToMark = nextRuleToMark(activeRuleIds, ruleMarks)

  const allRulesMarked = activeDossier
    ? activeDossier.rules.every(r => ruleMarks[r.id])
    : false
  const anyDenied = activeDossier
    ? activeDossier.rules.some(r => ruleMarks[r.id] === 'DENIED')
    : false
  const canApprove = !!(activeDossier && allRulesMarked && !anyDenied)
  const canReject = !!(allRulesMarked && anyDenied)

  const handleSelectDossier = (orderIndex: number) => {
    if (dossierStates[orderIndex]?.completed) return
    setActiveDossierIndex(orderIndex)
    resetPendingForm()
    setRuleMarks({})
    caseTimer.reset()
    caseTimer.start()
    setDossierTimer(180)
    setIsDossierTimerRunning(true)
  }

  const resetPendingForm = () => {
    setPendingDecision(null)
    setTypedRating('')
    setValidationError(null)
  }

  const handleRuleMark = (ruleId: string, mark: 'PASS' | 'DENIED') => {
    // Marked in order, as in the experimental dossiers (ADR 0006).
    if (!canMarkRule(activeRuleIds, ruleMarks, ruleId)) return
    setRuleMarks(prev => ({ ...prev, [ruleId]: mark }))
  }



  const handleNasaTlxComplete = () => {
    if (!activeDossier) return
    setShowNasaTlx(false)
    setIsDossierTimerRunning(false)

    setDossierStates(prev => ({
      ...prev,
      [activeDossier.orderIndex]: { ...prev[activeDossier.orderIndex], completed: true }
    }))

    const allDone = dossiers.every(d => d.orderIndex === activeDossier.orderIndex || dossierStates[d.orderIndex]?.completed)
    if (allDone) {
      setAllCompleted(true)
    } else {
      setActiveDossierIndex(null)
    }
  }

  // ----- Render -----
  if (allCompleted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg shadow-sm p-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">{t.warmupCompletedTitle}</h1>
          <p className="text-sm text-slate-600 mt-3">{t.warmupCompletedBody}</p>
          <Link href="/" className="inline-block mt-6 bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 px-6 rounded-md">
            {t.warmupReturnHome}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Banner */}
      <div className="bg-amber-100 border-b-2 border-amber-300 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-amber-900">⚠ {t.warmupBannerTitle}</p>
            <p className="text-xs text-amber-800 mt-1">{t.warmupBannerBody}</p>
          </div>
          <Link href="/" className="text-sm text-amber-900 underline whitespace-nowrap">{t.warmupExitButton}</Link>
        </div>
      </div>

      <div className="max-w-[1600px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[360px_1fr_280px] gap-6 items-start h-[calc(100vh-80px)]">
        {/* Left panel: dossier list + rules */}
        <aside className="h-full flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3">{t.dashboardActiveDossier}</h2>
            <ul className="space-y-2">
              {dossiers.map(d => {
                const state = dossierStates[d.orderIndex]
                const isActive = activeDossier?.orderIndex === d.orderIndex
                const isCompleted = state?.completed
                return (
                  <li key={d.orderIndex}>
                    <button
                      type="button"
                      onClick={() => handleSelectDossier(d.orderIndex)}
                      disabled={isCompleted}
                      className={`w-full text-left px-3 py-2 rounded-md border text-sm ${
                        isActive ? 'bg-blue-50 border-blue-300 text-blue-900' :
                        isCompleted ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' :
                        'bg-white border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-medium">{d.name}</div>
                      {isCompleted && <div className="text-xs mt-1">{t.dashboardAlreadyCompleted}</div>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          {activeDossier && (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 flex-1 overflow-y-auto">
              <h3 className="font-medium text-slate-900 mb-3">{activeDossier.name} {t.dashboardRules}</h3>
              <div className="space-y-3">
                {activeDossier.rules.map((rule, idx) => (
                  <div
                    key={rule.id}
                    aria-current={rule.id === ruleToMark ? 'step' : undefined}
                    className={`p-3 rounded text-base text-slate-700 shadow-sm ${rule.id === ruleToMark ? 'bg-amber-50 border-2 border-amber-400' : 'bg-blue-50 border border-blue-100'}`}
                  >
                    <strong>{t.dashboardRules} {idx + 1}:</strong> {rule.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right: case area */}
        <main className="bg-white border border-slate-200 rounded-lg p-6">
          {!activeDossier && (
            <div className="text-sm text-slate-600">
              <p className="font-medium text-slate-800">{t.dashboardNeedDossier}</p>
              <p className="mt-2">{t.dashboardNeedDossierBody}</p>
            </div>
          )}

          {activeDossier && activeCase && activeState && (
            <div className="space-y-6">
              <header>
                <h1 className="text-xl font-bold text-slate-900">{activeDossier.name}</h1>
                <p className="text-base text-slate-600 mt-1">{activeDossier.description}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {t.dashboardProgress}: {activeState.currentCaseIndex + 1} / {activeDossier.cases.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {t.dashboardCaseTime}: {formatCaseTime(caseTimer.elapsedSeconds)}
                </p>
              </header>


              <section className="border-t border-slate-200 pt-4">
                <h2 className="text-base font-semibold text-slate-700 uppercase tracking-wide mb-2">Case {activeCase.caseNumber}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeCase.visibleData.map((field, idx) => (
                    <div key={idx} className={`bg-slate-50 border border-slate-200 rounded-md px-3 py-2 ${field.fullWidth ? 'md:col-span-2' : ''}`}>
                      <div className="text-sm font-semibold text-slate-500 uppercase">{field.label}</div>
                      <div className="text-lg text-slate-800 mt-1 whitespace-pre-wrap">{field.value}</div>
                    </div>
                  ))}
                </div>
              </section>
              <section className="border-t border-slate-200 pt-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{t.dashboardVerdict}</h2>
                <div className="rounded-lg border border-slate-200 overflow-hidden mx-auto max-w-2xl">
                  <table className="w-full text-lg">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                      <tr>
                        <th scope="col" className="text-left px-3 py-2">{t.dashboardRules}</th>
                        <th scope="col" className="text-center px-3 py-2 w-24">{t.dashboardRulePass}</th>
                        <th scope="col" className="text-center px-3 py-2 w-24">{t.dashboardRuleDenied}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeDossier.rules.map((rule, idx) => {
                        // Marked in order (ADR 0006): a locked rule keeps its row, with the controls off.
                        const locked = !canMarkRule(activeRuleIds, ruleMarks, rule.id)
                        const isNext = rule.id === ruleToMark
                        return (
                        <tr
                          key={rule.id}
                          aria-current={isNext ? 'step' : undefined}
                          className={`border-t border-slate-100 ${isNext ? 'bg-amber-50 outline outline-2 -outline-offset-2 outline-amber-400' : ''}`}
                        >
                          <td className="px-3 py-3 text-slate-700">
                            <span className="font-semibold mr-2">{idx + 1}.</span>{rule.text}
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
                  <p className="text-xs text-slate-500">{t.dashboardMarkAllRules}</p>
                )}
              </section>


            </div>
          )}
         </main>
         <aside className="h-full flex flex-col gap-6">
           <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 relative overflow-hidden">
             {!activeDossier && <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10" />}

             <div className="grid grid-cols-1 gap-4 text-center mb-6">
               <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100">
                 <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                   {t.dashboardTimeRemaining}
                 </span>
                 <strong className={`text-4xl font-mono font-bold tracking-tighter ${dossierTimer < 30 && isDossierTimerRunning ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
                   {formatTime(dossierTimer)}
                 </strong>
               </div>
               <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100 mt-3">
                 <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardCaseTime}</span>
                 <strong className="text-3xl font-mono font-bold tracking-tighter text-slate-800">
                   {formatCaseTime(caseTimer.elapsedSeconds)}
                 </strong>
               </div>
             </div>

             <div className="flex flex-col gap-4">
               <button
                 onClick={() => {
                   if (!canApprove) return
                   setPendingDecision('APPROVE')
                   caseTimer.pause()
                   setShowRatingModal(true)
                 }}
                 disabled={!activeDossier || !isDossierTimerRunning || !canApprove}
                 className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-green-500 focus:ring-offset-1 text-lg"
               >
                 {t.dashboardApprove}
               </button>
               <button
                 onClick={() => {
                   if (!canReject) return
                   setPendingDecision('REJECT')
                   caseTimer.pause()
                   setShowRatingModal(true)
                 }}
                 disabled={!activeDossier || !isDossierTimerRunning || !canReject}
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
       </div>

      {showRatingModal && pendingDecision && activeCase && (
        <MentalEffortModal
          t={t}
          prompt={ratingPrompt(t.dashboardCognitiveLoadPrompt, activeState?.currentCaseIndex ?? 0, activeDossier?.displayName || activeDossier?.name || '')}
          value={typedRating}
          error={validationError}
          onChange={(typed) => {
            setTypedRating(typed)
            const { problem } = readTypedMentalEffort(typed)
            setValidationError(problem ? ratingProblemText(problem) : null)
          }}
          onConfirm={() => {
            if (!activeDossier || !activeCase || !activeState) return
            const typed = readTypedMentalEffort(typedRating)
            if (typed.problem) {
              setValidationError(ratingProblemText(typed.problem))
              return
            }

            const newDecision: CaseDecision = {
              caseNumber: activeCase.caseNumber,
              decision: pendingDecision!,
              ruleMarks: { ...ruleMarks },
              mentalEffort: typed.rating
            }

            const updatedState: DossierState = {
              ...activeState,
              decisions: [...activeState.decisions, newDecision],
              currentCaseIndex: activeState.currentCaseIndex + 1
            }

            const isLastCase = updatedState.currentCaseIndex >= activeDossier.cases.length

            setDossierStates(prev => ({ ...prev, [activeDossier.orderIndex]: updatedState }))
            setShowRatingModal(false)
            setPendingDecision(null)
            setTypedRating('')
            setValidationError(null)
            setRuleMarks({})
            caseTimer.reset()
            caseTimer.start()

            if (isLastCase) {
              setShowNasaTlx(true)
            }
          }}
          onBack={() => {
            setShowRatingModal(false)
            setPendingDecision(null)
            setTypedRating('')
            setValidationError(null)
            caseTimer.start()
          }}
        />
      )}

      {showNasaTlx && activeDossier && (
        <WarmupNasaTlxModal
          taskName={activeDossier.name}
          language={language}
          onComplete={handleNasaTlxComplete}
        />
      )}
    </div>
  )
}
