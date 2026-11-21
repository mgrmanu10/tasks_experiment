'use client'

import { useMemo, useState, useEffect } from 'react'
import Link from 'next/link'
import type { Language } from '@/lib/i18n'
import { TRANSLATIONS } from '@/lib/i18n'
import type { WarmupDossier, WarmupCase } from '../data'
import WarmupNasaTlxModal from './WarmupNasaTlxModal'
import { useCaseTimer, formatCaseTime } from '../../dashboard/hooks/useCaseTimer'
import { ratingPrompt } from '@/lib/rating-prompt'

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
  likert: number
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
  const [pendingLikert, setPendingLikert] = useState<string>('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [showLikertModal, setShowLikertModal] = useState(false)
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
    setPendingLikert('')
    setValidationError(null)
  }

  const handleRuleMark = (ruleId: string, mark: 'PASS' | 'DENIED') => {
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
                  <div key={rule.id} className="p-3 bg-blue-50 border border-blue-100 rounded text-base text-slate-700 shadow-sm">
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
                      {activeDossier.rules.map((rule, idx) => (
                        <tr key={rule.id} className="border-t border-slate-100">
                          <td className="px-3 py-3 text-slate-700">
                            <span className="font-semibold mr-2">{idx + 1}.</span>{rule.text}
                          </td>
                          <td className="text-center">
                            <input
                              type="radio"
                              name={`rule-${rule.id}`}
                              checked={ruleMarks[rule.id] === 'PASS'}
                              onChange={() => handleRuleMark(rule.id, 'PASS')}
                              aria-label={`${t.dashboardRulePass} — ${rule.text}`}
                              className="h-6 w-6 text-green-600 focus:ring-green-500"
                            />
                          </td>
                          <td className="text-center">
                            <input
                              type="radio"
                              name={`rule-${rule.id}`}
                              checked={ruleMarks[rule.id] === 'DENIED'}
                              onChange={() => handleRuleMark(rule.id, 'DENIED')}
                              aria-label={`${t.dashboardRuleDenied} — ${rule.text}`}
                              className="h-6 w-6 text-red-600 focus:ring-red-500"
                            />
                          </td>
                        </tr>
                      ))}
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
                   setShowLikertModal(true)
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
                   setShowLikertModal(true)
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

      {showLikertModal && pendingDecision && activeCase && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v1a3 3 0 003 3 3 3 0 003-3v-1c0-1.657-1.343-3-3-3zm0 0V5m0 13v-2"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">{t.dashboardConfirmDecision}</h2>
            <p className="text-slate-600 text-center mb-6 text-sm">{ratingPrompt(t.dashboardCognitiveLoadPrompt, activeState?.currentCaseIndex ?? 0, activeDossier?.displayName || activeDossier?.name || '')}</p>

            <label className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardCognitiveLoadLabel}</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={pendingLikert}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '')
                setPendingLikert(value)
                if (value === '') {
                  setValidationError(language === 'es' ? 'Por favor, introduzca un valor entre 0 y 10.' : 'Please enter a value between 0 and 10.')
                  return
                }
                if (Number(value) > 10) {
                  setValidationError(language === 'es' ? 'El valor debe estar entre 0 y 10.' : 'The value must be between 0 and 10.')
                  return
                }
                setValidationError(null)
              }}
              onKeyDown={(e) => {
                if (['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault()
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 mb-6"
              placeholder={t.dashboardCognitiveLoadPlaceholder}
            />
            {validationError && <p className="text-sm text-red-600 font-medium mb-4">{validationError}</p>}

            <button
              onClick={() => {
                if (!activeDossier || !activeCase || !activeState) return
                const likertValue = Number(pendingLikert)
                if (pendingLikert === '') {
                  setValidationError(language === 'es' ? 'Por favor, introduzca un valor entre 0 y 10.' : 'Please enter a value between 0 and 10.')
                  return
                }
                if (!Number.isInteger(likertValue) || likertValue < 0 || likertValue > 10) {
                  setValidationError(language === 'es' ? 'El valor debe estar entre 0 y 10.' : 'The value must be between 0 and 10.')
                  return
                }

                const newDecision: CaseDecision = {
                  caseNumber: activeCase.caseNumber,
                  decision: pendingDecision!,
                  ruleMarks: { ...ruleMarks },
                  likert: likertValue
                }

                const updatedState: DossierState = {
                  ...activeState,
                  decisions: [...activeState.decisions, newDecision],
                  currentCaseIndex: activeState.currentCaseIndex + 1
                }

                const isLastCase = updatedState.currentCaseIndex >= activeDossier.cases.length

                setDossierStates(prev => ({ ...prev, [activeDossier.orderIndex]: updatedState }))
                setShowLikertModal(false)
                setPendingDecision(null)
                setPendingLikert('')
                setValidationError(null)
                setRuleMarks({})
                caseTimer.reset()
                caseTimer.start()

                if (isLastCase) {
                  setShowNasaTlx(true)
                }
              }}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors"
            >
              {t.dashboardCognitiveLoadSubmit}
            </button>
            <button
              onClick={() => {
                setShowLikertModal(false)
                setPendingDecision(null)
                setPendingLikert('')
                setValidationError(null)
                caseTimer.start()
              }}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
            >
              {t.dashboardCognitiveLoadBack}
            </button>
          </div>
        </div>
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
