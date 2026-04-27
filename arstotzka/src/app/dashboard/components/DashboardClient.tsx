'use client'

import { useEffect, useRef, useState } from 'react'
import { saveInterruption, startDossier, submitCaseDecision } from '../actions'
import NasaTlxModal from './NasaTlxModal'
import { TRANSLATIONS, type Language } from '@/lib/i18n'

type DossierCase = {
  id: string
  caseNumber: string
  visibleData: unknown
}

type Dossier = {
  id: string
  name: string
  description?: string | null
  rules: unknown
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

type DashboardClientProps = {
  initialDossiers: Dossier[]
  initialSession: TaskSession | null
  initialSessions: TaskSession[]
  language: Language
}

export default function DashboardClient({ initialDossiers, initialSession, initialSessions, language }: DashboardClientProps) {
  const [dossiers] = useState<Dossier[]>(initialDossiers)
  const [sessions, setSessions] = useState<TaskSession[]>(initialSessions)
  const [selectedDossier, setSelectedDossier] = useState<Dossier | null>(null)
  const [currentSession, setCurrentSession] = useState<TaskSession | null>(initialSession)
  const [currentCaseIndex, setCurrentCaseIndex] = useState(0)
  const [remainingTime, setRemainingTime] = useState(0)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const [showNasaTlx, setShowNasaTlx] = useState(false)
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)
  const [pendingDossierId, setPendingDossierId] = useState<string | null>(null)
  const [timeSpentOnCase, setTimeSpentOnCase] = useState(0)
  const [showLikertModal, setShowLikertModal] = useState(false)
  const [pendingDecision, setPendingDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
  const [likertScaleCase10, setLikertScaleCase10] = useState('')
  const [likertError, setLikertError] = useState('')
  const [verdictText, setVerdictText] = useState('')
  const t = TRANSLATIONS[language]

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const caseTimerRef = useRef<NodeJS.Timeout | null>(null)

  const parseRules = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.map(v => String(v))
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value)
        return Array.isArray(parsed) ? parsed.map((v: unknown) => String(v)) : []
      } catch {
        return []
      }
    }
    return []
  }

  const parseVisibleData = (value: unknown): { label: string; value: string; fullWidth?: boolean }[] => {
    if (Array.isArray(value)) return value
    if (typeof value === 'string') {
      try {
        return JSON.parse(value)
      } catch {
        return []
      }
    }
    return []
  }

  useEffect(() => {
    if (!initialSession) return
    const activeDossier = dossiers.find(d => d.id === initialSession.dossierId)
    if (!activeDossier) return

    setSelectedDossier(activeDossier)
    setCurrentCaseIndex(initialSession.currentCaseIndex)
    setRemainingTime(initialSession.remainingTime)
    setElapsedTime(initialSession.elapsedTime || 0)
    setIsTimerRunning(true)
  }, [initialSession, dossiers])

  useEffect(() => {
    if (!isTimerRunning) return
    timerRef.current = setTimeout(() => {
      setRemainingTime(r => (r > 0 ? r - 1 : 0))
      setElapsedTime(e => e + 1)
    }, 1000)
    return () => clearTimeout(timerRef.current!)
  }, [isTimerRunning, remainingTime, elapsedTime])

  useEffect(() => {
    if (!isTimerRunning) return
    caseTimerRef.current = setTimeout(() => setTimeSpentOnCase(t => t + 1), 1000)
    return () => clearTimeout(caseTimerRef.current!)
  }, [isTimerRunning, timeSpentOnCase])

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (currentSession && isTimerRunning) {
        navigator.sendBeacon('/api/interruption', JSON.stringify({
          sessionId: currentSession.id,
          remainingTime,
          elapsedTime,
          currentCaseIndex
        }))
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [currentSession, isTimerRunning, remainingTime, elapsedTime, currentCaseIndex])

  const handleSelectDossier = async (dossierId: string) => {
    if (currentSession && isTimerRunning) {
      setIsTimerRunning(false)
      await saveInterruption(currentSession.id, remainingTime, elapsedTime, currentCaseIndex)
      setSessions(prev => prev.map(s => (s.id === currentSession.id ? { ...s, status: 'INTERRUPTED', remainingTime, elapsedTime, currentCaseIndex } : s)))
    }

    setPendingDossierId(dossierId)
    setShowConfirmationModal(true)
  }

  const handleConfirmDossier = async () => {
    if (!pendingDossierId) return

    setShowConfirmationModal(false)
    const dossier = dossiers.find(d => d.id === pendingDossierId)
    if (!dossier) return

    setSelectedDossier(dossier)
    const newSession = await startDossier(dossier.id)

    setSessions(prev => (prev.some(s => s.id === newSession.id) ? prev.map(s => (s.id === newSession.id ? newSession : s)) : [...prev, newSession]))
    setCurrentSession(newSession)
    setCurrentCaseIndex(newSession.currentCaseIndex)
    setRemainingTime(newSession.remainingTime)
    setElapsedTime(newSession.elapsedTime || 0)
    setTimeSpentOnCase(0)
    setVerdictText('')
    setIsTimerRunning(true)
    setPendingDossierId(null)
  }

  const openLikertModal = (decision: 'APPROVE' | 'REJECT') => {
    if (!selectedDossier || !currentSession || !isTimerRunning || !verdictText.trim()) return
    setPendingDecision(decision)
    setLikertScaleCase10('')
    setLikertError('')
    setIsTimerRunning(false)
    setShowLikertModal(true)
  }

  const handleLikertConfirm = async () => {
    if (!selectedDossier || !currentSession || !pendingDecision) return

    const likertValue = Number(likertScaleCase10)
    if (likertScaleCase10 === '') {
      setLikertError('Debes escribir un valor entre 0 y 10.')
      return
    }
    if (!Number.isInteger(likertValue) || likertValue < 0 || likertValue > 10) {
      setLikertError('El valor debe estar entre 0 y 10.')
      return
    }

    const currentCase = selectedDossier.cases[currentCaseIndex]
    const isLastCase = currentCaseIndex === selectedDossier.cases.length - 1

    setShowLikertModal(false)
    setLikertError('')

    await submitCaseDecision({
      sessionId: currentSession.id,
      caseId: currentCase.id,
      decision: pendingDecision,
      timeSpent: timeSpentOnCase,
      verdictText: verdictText.trim(),
      likertScaleCase10: likertValue,
      remainingTime,
      elapsedTime,
      nextCaseIndex: isLastCase ? currentCaseIndex : currentCaseIndex + 1,
      isDossierComplete: isLastCase
    })

    if (isLastCase) {
      setSessions(prev => prev.map(s => (s.id === currentSession.id ? { ...s, status: 'COMPLETED' } : s)))
      setShowNasaTlx(true)
    } else {
      setCurrentCaseIndex(prev => prev + 1)
      setTimeSpentOnCase(0)
      setVerdictText('')
      setIsTimerRunning(true)
    }

    setPendingDecision(null)
    setLikertScaleCase10('')
  }

  const handleNasaTlxComplete = () => {
    setShowNasaTlx(false)
    setShowCompletionModal(true)
  }

  const handleCloseModal = () => {
    setShowCompletionModal(false)
    setSelectedDossier(null)
    setCurrentSession(null)
    setCurrentCaseIndex(0)
    setRemainingTime(0)
    setElapsedTime(0)
    setIsTimerRunning(false)
    setVerdictText('')
    setTimeSpentOnCase(0)
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const currentCase = selectedDossier?.cases[currentCaseIndex] || null
  const currentRules = parseRules(selectedDossier?.rules)
  const currentVisibleData = parseVisibleData(currentCase?.visibleData)
  const currentTaskLabel = selectedDossier?.name

  return (
    <div className="flex-1 max-w-[1600px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[300px_1fr_280px] gap-6 items-start h-[calc(100vh-80px)]">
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
              onChange={(e) => handleSelectDossier(e.target.value)}
            >
              <option value="" disabled>{t.dashboardNoDossier}</option>
              {dossiers.map(d => {
                const s = sessions.find(session => session.dossierId === d.id)
                let labelExtra = ''
                if (s?.status === 'COMPLETED') labelExtra = ` ${t.dashboardAlreadyCompleted}`
                if (s?.status === 'IN_PROGRESS' || s?.status === 'INTERRUPTED') labelExtra = ` ${t.dashboardInProgress}`
                return <option key={d.id} value={d.id}>{d.name}{labelExtra}</option>
              })}
            </select>
          </div>

          {selectedDossier && (
            <div className="border-t border-slate-100 pt-4 flex-1">
              <h3 className="font-medium text-slate-900 mb-3">{selectedDossier.name} {t.dashboardRules}</h3>
              <div className="space-y-3">
              {currentRules.map((rule, idx) => (
                  <div key={idx} className="p-3 bg-blue-50 border border-blue-100 rounded text-sm text-slate-700 shadow-sm">
                    <strong>{t.dashboardRules} {idx + 1}:</strong> {rule}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      <section className="bg-white rounded-lg shadow-sm border border-slate-200 h-full flex flex-col relative overflow-hidden">
        {!selectedDossier ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-50/50 backdrop-blur-sm z-10">
            <div className="text-center p-8 bg-white border border-slate-200 shadow-lg rounded-xl max-w-md">
              <h3 className="text-xl font-bold text-slate-800 mb-2">{t.dashboardNeedDossier}</h3>
              <p className="text-slate-500 text-sm">{t.dashboardNeedDossierBody}</p>
            </div>
          </div>
        ) : null}

        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center gap-3">
          {currentCase && <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider">{currentCase.caseNumber}</span>}
          {currentTaskLabel && <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider">{currentTaskLabel} {t.dashboardCaseActive}</span>}
          <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2.5 py-1 rounded ml-auto">
            {t.dashboardProgress}: {currentCaseIndex + 1} / {selectedDossier?.cases.length || 0}
          </span>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          {selectedDossier && currentCase && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8 animate-in fade-in duration-300">
              {currentVisibleData.map((field, idx) => (
                <div key={idx} className={`flex flex-col ${field.fullWidth ? 'md:col-span-2' : ''}`}>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{field.label}</label>
                  <div className="text-sm font-medium text-slate-900 px-3 py-2 rounded border bg-slate-50 border-slate-200 whitespace-pre-wrap">
                    {field.value}
                  </div>
                </div>
              ))}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardVerdict}</label>
                <textarea
                  value={verdictText}
                  onChange={(e) => setVerdictText(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                  placeholder={t.dashboardVerdictPlaceholder}
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-sm font-medium text-slate-500 italic">
          {t.dashboardAwaiting}
        </div>
      </section>

      <aside className="h-full flex flex-col gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 relative overflow-hidden">
          {!selectedDossier && <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10" />}

          <div className="grid grid-cols-1 gap-4 text-center mb-6">
            <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardTimeRemaining}</span>
              <strong className={`text-4xl font-mono font-bold tracking-tighter ${remainingTime < 30 && isTimerRunning ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
                {formatTime(remainingTime)}
              </strong>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <button
              onClick={() => openLikertModal('APPROVE')}
              disabled={!selectedDossier || !isTimerRunning || !verdictText.trim()}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-green-500 focus:ring-offset-1 text-lg"
            >
              {t.dashboardApprove}
            </button>
            <button
              onClick={() => openLikertModal('REJECT')}
              disabled={!selectedDossier || !isTimerRunning || !verdictText.trim()}
              className="w-full bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-slate-700 focus:ring-offset-1 text-lg"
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

      {showNasaTlx && selectedDossier && (
        <NasaTlxModal
          taskId={selectedDossier.id}
          taskType="DOSSIER"
          taskName={selectedDossier.name}
          language={language}
          onComplete={handleNasaTlxComplete}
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

      {showConfirmationModal && pendingDossierId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.dashboardConfirmTitle}</h2>
            <p className="text-slate-600 mb-2">
              {t.dashboardConfirmSelectedPrefix} <strong>{dossiers.find(d => d.id === pendingDossierId)?.name}</strong>
            </p>
            <p className="text-slate-500 text-sm mb-8">{t.dashboardConfirmRemaining}</p>

            <button onClick={handleConfirmDossier} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none">
              {t.dashboardConfirmStart}
            </button>
            <button
              onClick={() => {
                setShowConfirmationModal(false)
                setPendingDossierId(null)
              }}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-slate-200 focus:ring-offset-2 focus:outline-none"
            >
              {t.dashboardConfirmCancel}
            </button>
          </div>
        </div>
      )}

      {showLikertModal && pendingDecision && selectedDossier && currentCase && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v1a3 3 0 003 3 3 3 0 003-3v-1c0-1.657-1.343-3-3-3zm0 0V5m0 13v-2"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">{t.dashboardConfirmDecision}</h2>
            <p className="text-slate-600 text-center mb-6 text-sm">{t.dashboardCognitiveLoadPrompt.replace('{caseNumber}', currentCase.caseNumber)}</p>

            <label className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardCognitiveLoadLabel}</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={likertScaleCase10}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '')
                setLikertScaleCase10(value)
                if (value === '') {
                  setLikertError(t.dashboardCognitiveLoadErrorRequired)
                  return
                }
                if (Number(value) > 10) {
                  setLikertError(t.dashboardCognitiveLoadErrorRange)
                  return
                }
                setLikertError('')
              }}
              onKeyDown={(e) => {
                if (['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault()
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 mb-6"
              placeholder={t.dashboardCognitiveLoadPlaceholder}
            />
            {likertError && <p className="text-sm text-red-600 font-medium mb-4">{likertError}</p>}

            <button onClick={handleLikertConfirm} className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium py-3 rounded-md transition-colors">
              {t.dashboardCognitiveLoadSubmit}
            </button>
            <button
              onClick={() => {
                setShowLikertModal(false)
                setPendingDecision(null)
                setLikertScaleCase10('')
                setIsTimerRunning(true)
              }}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
            >
              {t.dashboardCognitiveLoadBack}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
