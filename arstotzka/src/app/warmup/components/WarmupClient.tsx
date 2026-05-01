'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { Language } from '@/lib/i18n'
import { TRANSLATIONS } from '@/lib/i18n'
import type { WarmupDossier, WarmupCase } from '../data'
import WarmupNasaTlxModal from './WarmupNasaTlxModal'
import { useCaseTimer, formatCaseTime } from '../../dashboard/hooks/useCaseTimer'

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
  const [ruleMarks, setRuleMarks] = useState<Record<string, 'PASS' | 'DENIED'>>({})

  const caseTimer = useCaseTimer()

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
  }

  const resetPendingForm = () => {
    setPendingDecision(null)
    setPendingLikert('')
    setValidationError(null)
  }

  const handleRuleMark = (ruleId: string, mark: 'PASS' | 'DENIED') => {
    setRuleMarks(prev => ({ ...prev, [ruleId]: mark }))
  }

  const handleSubmitCase = () => {
    if (!activeDossier || !activeCase || !activeState) return
    if (!pendingDecision) {
      setValidationError(language === 'es' ? 'Selecciona una decisión.' : 'Select a decision.')
      return
    }
    if (!allRulesMarked) {
      setValidationError(language === 'es' ? 'Marca todas las reglas.' : 'Mark all rules.')
      return
    }
    const likertNum = Number(pendingLikert)
    if (pendingLikert === '' || Number.isNaN(likertNum) || likertNum < 0 || likertNum > 10) {
      setValidationError(language === 'es' ? 'Introduce un valor entre 0 y 10.' : 'Enter a value between 0 and 10.')
      return
    }

    const newDecision: CaseDecision = {
      caseNumber: activeCase.caseNumber,
      decision: pendingDecision,
      ruleMarks: { ...ruleMarks },
      likert: likertNum
    }

    const updatedState: DossierState = {
      ...activeState,
      decisions: [...activeState.decisions, newDecision],
      currentCaseIndex: activeState.currentCaseIndex + 1
    }

    const isLastCase = updatedState.currentCaseIndex >= activeDossier.cases.length

    setDossierStates(prev => ({ ...prev, [activeDossier.orderIndex]: updatedState }))
    resetPendingForm()
    setRuleMarks({})
    caseTimer.reset()
    caseTimer.start()

    if (isLastCase) {
      setShowNasaTlx(true)
    }
  }

  const handleNasaTlxComplete = () => {
    if (!activeDossier) return
    setShowNasaTlx(false)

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

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        {/* Left panel: dossier list */}
        <aside className="bg-white border border-slate-200 rounded-lg p-4">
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
                <p className="text-sm text-slate-600 mt-1">{activeDossier.description}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {t.dashboardProgress}: {activeState.currentCaseIndex + 1} / {activeDossier.cases.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {t.dashboardCaseTime}: {formatCaseTime(caseTimer.elapsedSeconds)}
                </p>
              </header>

              <section>
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">{t.dashboardRules}</h2>
                <ol className="list-decimal pl-6 space-y-1 text-sm text-slate-700">
                  {activeDossier.rules.map(r => <li key={r.id}>{r.text}</li>)}
                </ol>
              </section>

              <section className="border-t border-slate-200 pt-4">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Case {activeCase.caseNumber}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeCase.visibleData.map((field, idx) => (
                    <div key={idx} className={`bg-slate-50 border border-slate-200 rounded-md px-3 py-2 ${field.fullWidth ? 'md:col-span-2' : ''}`}>
                      <div className="text-xs font-semibold text-slate-500 uppercase">{field.label}</div>
                      <div className="text-sm text-slate-800 mt-1 whitespace-pre-wrap">{field.value}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="border-t border-slate-200 pt-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{t.dashboardVerdict}</h2>
                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <table className="w-full text-sm">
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
                              className="h-4 w-4 text-green-600 focus:ring-green-500"
                            />
                          </td>
                          <td className="text-center">
                            <input
                              type="radio"
                              name={`rule-${rule.id}`}
                              checked={ruleMarks[rule.id] === 'DENIED'}
                              onChange={() => handleRuleMark(rule.id, 'DENIED')}
                              aria-label={`${t.dashboardRuleDenied} — ${rule.text}`}
                              className="h-4 w-4 text-red-600 focus:ring-red-500"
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

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setPendingDecision('APPROVE'); }}
                    disabled={!canApprove}
                    className={`flex-1 px-4 py-2 rounded-md border text-sm font-medium ${
                      canApprove
                        ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                        : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    {t.dashboardApprove}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPendingDecision('REJECT'); }}
                    disabled={!canReject}
                    className={`flex-1 px-4 py-2 rounded-md border text-sm font-medium ${
                      canReject
                        ? 'bg-red-800 text-white border-red-900 hover:bg-red-900'
                        : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    {t.dashboardReject}
                  </button>
                </div>

                {pendingDecision && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">{t.dashboardCognitiveLoadLabel}</label>
                    <input
                      type="number" min={0} max={10} step={1}
                      value={pendingLikert}
                      onChange={e => setPendingLikert(e.target.value)}
                      placeholder={t.dashboardCognitiveLoadPlaceholder}
                      className="w-32 px-3 py-2 border border-slate-300 rounded-md"
                    />
                  </div>
                )}

                {validationError && <p className="text-sm text-red-600">{validationError}</p>}

                <button
                  type="button"
                  onClick={handleSubmitCase}
                  disabled={!pendingDecision || !allRulesMarked}
                  className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium px-4 py-2 rounded-md"
                >
                  {t.dashboardCognitiveLoadSubmit}
                </button>
              </section>
            </div>
          )}
        </main>
      </div>

      {showNasaTlx && activeDossier && (
        <WarmupNasaTlxModal
          taskName={activeDossier.name}
          labels={t}
          onComplete={handleNasaTlxComplete}
        />
      )}
    </div>
  )
}
