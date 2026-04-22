/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
'use client'

import { useState, useEffect, useRef } from 'react'
import { startDossier, startReport, submitCaseDecision, submitReportCaseResponse, saveInterruption } from '../actions'
import NasaTlxModal from './NasaTlxModal'

type DashboardClientProps = {
  initialDossiers: any[]
  initialReports: any[]
  initialSession: any | null
  initialSessions: any[]
  userId: string
}

export default function DashboardClient({ initialDossiers, initialReports, initialSession, initialSessions, userId }: DashboardClientProps) {
  const [dossiers] = useState(initialDossiers)
  const [reports] = useState(initialReports)
  const [sessions, setSessions] = useState<any[]>(initialSessions)
  const [selectedDossier, setSelectedDossier] = useState<any | null>(null)
  const [selectedReport, setSelectedReport] = useState<any | null>(null)
  const [currentSession, setCurrentSession] = useState<any | null>(initialSession)
  const [currentCaseIndex, setCurrentCaseIndex] = useState(0)
  const [remainingTime, setRemainingTime] = useState(0)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const [showNasaTlx, setShowNasaTlx] = useState(false)
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)
  const [pendingDossierId, setPendingDossierId] = useState<string | null>(null)
  const [pendingReportId, setPendingReportId] = useState<string | null>(null)
  const [timeSpentOnCase, setTimeSpentOnCase] = useState(0)
  const [showLikertModal, setShowLikertModal] = useState(false)
  const [pendingDecision, setPendingDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
  const [likertScaleCase10, setLikertScaleCase10] = useState('')
  const [likertError, setLikertError] = useState('')
  const [verdictText, setVerdictText] = useState('')
  const [reportTicketText, setReportTicketText] = useState('')
  const [showReportLikertModal, setShowReportLikertModal] = useState(false)
  const [pendingReportCaseId, setPendingReportCaseId] = useState<string | null>(null)
  const [pendingReportCaseIndex, setPendingReportCaseIndex] = useState(0)

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const caseTimerRef = useRef<NodeJS.Timeout | null>(null)

  const parseMaybeJson = (value: unknown) => {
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

  // Initialization: If we have an active session, load it automatically
  useEffect(() => {
    if (initialSession) {
      const activeDossier = dossiers.find(d => d.id === initialSession.dossierId)
      if (activeDossier) {
        setSelectedDossier(activeDossier)
        setCurrentCaseIndex(initialSession.currentCaseIndex)
        setRemainingTime(initialSession.remainingTime)
        setElapsedTime(initialSession.elapsedTime || 0)
        setIsTimerRunning(true)
      }
    }
  }, [initialSession, dossiers])

  useEffect(() => {
    if (initialSession?.taskType === 'REPORT') {
      const activeReport = reports.find(r => r.id === initialSession.taskId)
      if (activeReport) {
        setSelectedReport(activeReport)
        setCurrentCaseIndex(initialSession.currentCaseIndex)
        setRemainingTime(initialSession.remainingTime)
        setElapsedTime(initialSession.elapsedTime || 0)
        setIsTimerRunning(true)
      }
    }
  }, [initialSession, reports])

  // Handle global countdown timer and elapsed time
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setTimeout(() => {
        setRemainingTime(r => (r > 0 ? r - 1 : 0)) // Stop at 0 visually, but keep counting elapsed
        setElapsedTime(e => e + 1)
      }, 1000)
    }
    return () => clearTimeout(timerRef.current!)
  }, [isTimerRunning, remainingTime, elapsedTime])

  // Handle case-specific timer (for metrics)
  useEffect(() => {
    if (isTimerRunning) {
      caseTimerRef.current = setTimeout(() => setTimeSpentOnCase(t => t + 1), 1000)
    }
    return () => clearTimeout(caseTimerRef.current!)
  }, [isTimerRunning, timeSpentOnCase])


  // Interruption Handling (Beacon / beforeunload)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (currentSession && isTimerRunning) {
        // Send a synchronous request or use beacon to save state before leaving
        const data = JSON.stringify({
          sessionId: currentSession.id,
          remainingTime,
          elapsedTime,
          currentCaseIndex
        })
        navigator.sendBeacon('/api/interruption', data) // We'd need to create this route, or simply rely on regular auto-saves
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [currentSession, isTimerRunning, remainingTime, elapsedTime, currentCaseIndex])

  const handleSelectDossier = async (dossierId: string) => {
    if (currentSession && isTimerRunning) {
      // If switching mid-dossier, pause timer and save interruption state
      setIsTimerRunning(false)
      await saveInterruption(currentSession.id, remainingTime, elapsedTime, currentCaseIndex)
      
      // Update local sessions state to reflect interruption
      setSessions(prev => prev.map(s => 
        s.id === currentSession.id 
          ? { ...s, status: 'INTERRUPTED', remainingTime, elapsedTime, currentCaseIndex }
          : s
      ))
    }

    setPendingDossierId(dossierId)
    setPendingReportId(null)
    setShowConfirmationModal(true)
  }

  const handleSelectReport = async (reportId: string) => {
    if (currentSession && isTimerRunning) {
      setIsTimerRunning(false)
      await saveInterruption(currentSession.id, remainingTime, elapsedTime, currentCaseIndex)
      setSessions(prev => prev.map(s => s.id === currentSession.id ? { ...s, status: 'INTERRUPTED', remainingTime, elapsedTime, currentCaseIndex } : s))
    }

    setPendingReportId(reportId)
    setPendingDossierId(null)
    setShowConfirmationModal(true)
  }

  const handleConfirmDossier = async () => {
    if (!pendingDossierId) return
    
    // Close the modal immediately so user doesn't wait for server response
    setShowConfirmationModal(false)
    const dossier = dossiers.find(d => d.id === pendingDossierId)
    setSelectedDossier(dossier)
    
    // Server action to create/resume session
    const newSession = await startDossier(dossier.id)
    
    // Update our local tracking of all sessions
    setSessions(prev => {
      const exists = prev.some(s => s.id === newSession.id)
      if (exists) {
        return prev.map(s => s.id === newSession.id ? newSession : s)
      } else {
        return [...prev, newSession]
      }
    })

    setCurrentSession(newSession)
    setSelectedReport(null)
    setCurrentCaseIndex(newSession.currentCaseIndex)
    setRemainingTime(newSession.remainingTime)
    setElapsedTime(newSession.elapsedTime || 0)
    setTimeSpentOnCase(0)
    setVerdictText('')
    setIsTimerRunning(true)
    setPendingDossierId(null)
  }

  const handleConfirmReport = async () => {
    if (!pendingReportId) return
    setShowConfirmationModal(false)
    const report = reports.find(r => r.id === pendingReportId)
    setSelectedReport(report)
    setSelectedDossier(null)
    const newSession = await startReport(report.id)
    setSessions(prev => {
      const exists = prev.some(s => s.id === newSession.id)
      return exists ? prev.map(s => s.id === newSession.id ? newSession : s) : [...prev, newSession]
    })
    setCurrentSession(newSession)
    setSelectedDossier(null)
    setCurrentCaseIndex(newSession.currentCaseIndex)
    setRemainingTime(newSession.remainingTime)
    setElapsedTime(newSession.elapsedTime || 0)
    setReportTicketText('')
    setTimeSpentOnCase(0)
    setIsTimerRunning(true)
    setPendingReportId(null)
  }

  const openLikertModal = (decision: 'APPROVE' | 'REJECT') => {
    if (!selectedDossier || !currentSession || !isTimerRunning || !verdictText.trim()) return
    setPendingDecision(decision)
    setLikertScaleCase10('')
    setLikertError('')
    setIsTimerRunning(false)
    setShowLikertModal(true)
  }

  const openReportLikertModal = () => {
    if (!selectedReport || !currentSession || !isTimerRunning || !reportTicketText.trim()) return
    setPendingReportCaseId(selectedReport.cases[currentCaseIndex].id)
    setPendingReportCaseIndex(currentCaseIndex)
    setLikertScaleCase10('')
    setLikertError('')
    setIsTimerRunning(false)
    setShowReportLikertModal(true)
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
      setSessions(prev => prev.map(s => 
        s.id === currentSession.id ? { ...s, status: 'COMPLETED' } : s
      ))
      // En lugar del Modal de finalización, lanzamos el NASA TLX
      setShowNasaTlx(true)
    } else {
      // Move to next case
      setCurrentCaseIndex(prev => prev + 1)
      setTimeSpentOnCase(0)
      setVerdictText('')
      setIsTimerRunning(true)
    }

    setPendingDecision(null)
    setLikertScaleCase10('')
  }

  const handleReportLikertConfirm = async () => {
    if (!selectedReport || !currentSession || !pendingReportCaseId) return
    const likertValue = Number(likertScaleCase10)
    if (likertScaleCase10 === '') {
      setLikertError('Debes escribir un valor entre 0 y 10.')
      return
    }
    if (!Number.isInteger(likertValue) || likertValue < 0 || likertValue > 10) {
      setLikertError('El valor debe estar entre 0 y 10.')
      return
    }

    const currentReportCase = selectedReport.cases[pendingReportCaseIndex]
    const isLastCase = pendingReportCaseIndex === selectedReport.cases.length - 1
    setShowReportLikertModal(false)
    setLikertError('')

    await submitReportCaseResponse({
      sessionId: currentSession.id,
      reportCaseId: pendingReportCaseId,
      ticketText: reportTicketText.trim(),
      timeSpent: timeSpentOnCase,
      likertScaleCase10: likertValue,
      remainingTime,
      elapsedTime,
      nextCaseIndex: isLastCase ? pendingReportCaseIndex : pendingReportCaseIndex + 1,
      isReportComplete: isLastCase
    })

    if (isLastCase) {
      setSessions(prev => prev.map(s => s.id === currentSession.id ? { ...s, status: 'COMPLETED' } : s))
      setShowNasaTlx(true)
    } else {
      setCurrentCaseIndex(prev => prev + 1)
      setTimeSpentOnCase(0)
      setReportTicketText('')
      setIsTimerRunning(true)
    }

    setPendingReportCaseId(null)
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
    setIsTimerRunning(false)
    setVerdictText('')
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const currentCase = selectedDossier?.cases[currentCaseIndex] || selectedReport?.cases[currentCaseIndex]
  const currentRules = parseMaybeJson(selectedDossier?.rules)
  const currentVisibleData = parseMaybeJson(currentCase?.visibleData)
  const currentTaskLabel = selectedDossier?.name || selectedReport?.name

  return (
    <div className="flex-1 max-w-[1600px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[300px_1fr_280px] gap-6 items-start h-[calc(100vh-80px)]">
      
      {/* Left Panel: Dossier Selection & Rules */}
      <aside className="bg-white rounded-lg shadow-sm border border-slate-200 h-full flex flex-col overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-800 uppercase tracking-wide text-sm">Policy Manual</h2>
        </div>
        <div className="p-4 flex-1 flex flex-col gap-6 overflow-y-auto">
          
          {/* Dossier Selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Active Dossier</label>
            <select 
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm font-medium"
              value={selectedDossier?.id || ''}
              onChange={(e) => handleSelectDossier(e.target.value)}
            >
              <option value="" disabled>-- Select a Dossier --</option>
              {dossiers.map(d => {
                const s = sessions.find(session => session.dossierId === d.id)
                let labelExtra = ''
                let bgClass = ''
                let style = {}

                if (s?.status === 'COMPLETED') {
                  labelExtra = ' (Already completed)'
                  bgClass = 'bg-green-100 text-green-900'
                  style = { backgroundColor: '#dcfce7', color: '#14532d' }
                } else if (s?.status === 'IN_PROGRESS' || s?.status === 'INTERRUPTED') {
                  labelExtra = ' (In progress)'
                  bgClass = 'bg-orange-100 text-orange-900'
                  style = { backgroundColor: '#ffedd5', color: '#7c2d12' }
                }

                return (
                  <option 
                    key={d.id} 
                    value={d.id} 
                    className={bgClass}
                    style={style}
                  >
                    {d.name}{labelExtra}
                  </option>
                )
              })}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Active Report</label>
            <select
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm font-medium"
              value={selectedReport?.id || ''}
              onChange={(e) => handleSelectReport(e.target.value)}
            >
              <option value="" disabled>-- Select a Report --</option>
              {reports.map(r => {
                const s = sessions.find(session => session.taskType === 'REPORT' && session.taskId === r.id)
                const labelExtra = s?.status === 'COMPLETED' ? ' (Already completed)' : s?.status === 'IN_PROGRESS' || s?.status === 'INTERRUPTED' ? ' (In progress)' : ''
                return <option key={r.id} value={r.id}>{r.name}{labelExtra}</option>
              })}
            </select>
          </div>

          {/* Dynamic Rules */}
          {selectedDossier && (
            <div className="border-t border-slate-100 pt-4 flex-1">
              <h3 className="font-medium text-slate-900 mb-3">{selectedDossier.name} Rules</h3>
              <div className="space-y-3">
                {currentRules.map((rule: string, idx: number) => (
                  <div key={idx} className="p-3 bg-blue-50 border border-blue-100 rounded text-sm text-slate-700 shadow-sm">
                    <strong>Rule {idx + 1}:</strong> {rule}
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedReport && (
            <div className="border-t border-slate-100 pt-4 flex-1">
              <h3 className="font-medium text-slate-900 mb-3">{selectedReport.name}</h3>
              <p className="text-sm text-slate-600">{selectedReport.description}</p>
            </div>
          )}
        </div>
      </aside>

      {/* Center Panel: Case Data */}
      <section className="bg-white rounded-lg shadow-sm border border-slate-200 h-full flex flex-col relative overflow-hidden">
        {!selectedDossier && !selectedReport ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-50/50 backdrop-blur-sm z-10">
            <div className="text-center p-8 bg-white border border-slate-200 shadow-lg rounded-xl max-w-md">
              <h3 className="text-xl font-bold text-slate-800 mb-2">Please wait patiently until you receive the email containing your task instructions.</h3>
              <p className="text-slate-500 text-sm">The timer will not start until a task is selected from the left panel and confirmed.</p>
            </div>
          </div>
        ) : null}

        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center gap-3">
          {currentCase && <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider">{currentCase.caseNumber}</span>}
          {currentTaskLabel && <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider">{currentTaskLabel} ACTIVE</span>}
            <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2.5 py-1 rounded ml-auto">
            Progress: {currentCaseIndex + 1} / {(selectedDossier?.cases.length || selectedReport?.cases.length || 5)}
            </span>
          </div>

        <div className="p-6 flex-1 overflow-y-auto">
          {(selectedDossier || selectedReport) && currentCase && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8 animate-in fade-in duration-300">
              {currentVisibleData.map((field: any, idx: number) => (
                <div key={idx} className={`flex flex-col ${field.fullWidth ? 'md:col-span-2' : ''}`}>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{field.label}</label>
                  <div className="text-sm font-medium text-slate-900 px-3 py-2 rounded border bg-slate-50 border-slate-200 whitespace-pre-wrap">
                    {field.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedReport && currentCase && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-slate-100 rounded-lg p-4 font-mono text-sm whitespace-pre-wrap">
                {currentVisibleData.map((field: any) => `${field.label}: ${field.value}`).join('\n\n')}
              </div>
              <textarea
                value={reportTicketText}
                onChange={(e) => setReportTicketText(e.target.value)}
                rows={8}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="Redacta un ticket formal para el departamento de soporte técnico resumiendo el problema e incluyendo los datos técnicos relevantes"
              />
            </div>
          )}
        </div>

        <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-sm font-medium text-slate-500 italic">
          Awaiting decision...
        </div>
      </section>

      {/* Right Panel: Actions & Timer */}
      <aside className="h-full flex flex-col gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 relative overflow-hidden">
          
          {!selectedDossier && <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10" />}

          <div className="grid grid-cols-1 gap-4 text-center mb-6">
            <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Time Remaining</span>
              <strong className={`text-4xl font-mono font-bold tracking-tighter ${remainingTime < 30 && isTimerRunning ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
                {formatTime(remainingTime)}
              </strong>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 text-left">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Verdict</label>
              <textarea
                value={verdictText}
                onChange={(e) => setVerdictText(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm resize-none"
                placeholder="Write your verdict here before choosing approve or reject"
              />
            </div>
            {selectedDossier && (
              <>
                <button 
                  onClick={() => openLikertModal('APPROVE')}
                  disabled={!selectedDossier || !isTimerRunning || !verdictText.trim()}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-green-500 focus:ring-offset-1 text-lg"
                >
                  Approve / Save
                </button>
                <button 
                  onClick={() => openLikertModal('REJECT')}
                  disabled={!selectedDossier || !isTimerRunning || !verdictText.trim()}
                  className="w-full bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-slate-700 focus:ring-offset-1 text-lg"
                >
                  Reject / Delete
                </button>
              </>
            )}
            {selectedReport && (
              <button
                onClick={openReportLikertModal}
                disabled={!selectedReport || !isTimerRunning || !reportTicketText.trim()}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-green-500 focus:ring-offset-1 text-lg"
              >
                Send Ticket
              </button>
            )}
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
          <p className="text-sm text-blue-800 leading-relaxed">
            <strong>Goal:</strong> apply the internal rules as quickly as possible without making mistakes. Timer runs continuously while dossier is active.
          </p>
        </div>
      </aside>

      {/* NASA TLX Assessment Modal */}
      {showNasaTlx && selectedDossier && (
        <NasaTlxModal 
          taskId={selectedDossier.id}
          taskType="DOSSIER"
          taskName={selectedDossier.name}
          onComplete={handleNasaTlxComplete}
        />
      )}

      {showNasaTlx && selectedReport && (
        <NasaTlxModal 
          taskId={selectedReport.id}
          taskType="REPORT"
          taskName={selectedReport.name}
          onComplete={handleNasaTlxComplete}
        />
      )}

      {/* Completion Modal */}
      {showCompletionModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Dossier Completed</h2>
            <p className="text-slate-500 mb-8">You can continue with your previous dossier or wait for the next email with new instructions.</p>
            
            <button 
              onClick={handleCloseModal}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors"
            >
              Return to the Dashboard
            </button>
          </div>
        </div>
      )}
      {/* Confirmation Modal */}
      {showConfirmationModal && pendingDossierId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Confirm Dossier</h2>
            <p className="text-slate-600 mb-2">
              You have selected <strong>{dossiers.find(d => d.id === pendingDossierId)?.name}</strong>.
            </p>
            <p className="text-slate-500 text-sm mb-8">
              The remaining time will start running once you confirm.
            </p>
            
            <button 
              onClick={handleConfirmDossier}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
            >
              Confirm and Start
            </button>
            <button 
              onClick={() => {
                setShowConfirmationModal(false)
                setPendingDossierId(null)
              }}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-slate-200 focus:ring-offset-2 focus:outline-none"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showConfirmationModal && pendingReportId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Confirm Report</h2>
            <p className="text-slate-600 mb-2">
              You have selected <strong>{reports.find(r => r.id === pendingReportId)?.name}</strong>.
            </p>
            <p className="text-slate-500 text-sm mb-8">
              The remaining time will start running once you confirm.
            </p>
            <button
              onClick={handleConfirmReport}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
            >
              Confirm and Start
            </button>
            <button
              onClick={() => {
                setShowConfirmationModal(false)
                setPendingReportId(null)
              }}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-slate-200 focus:ring-offset-2 focus:outline-none"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Likert Confirmation Modal */}
      {showLikertModal && pendingDecision && selectedDossier && currentCase && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v1a3 3 0 003 3 3 3 0 003-3v-1c0-1.657-1.343-3-3-3zm0 0V5m0 13v-2"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Confirm decision</h2>
            <p className="text-slate-600 text-center mb-6 text-sm">
              Please rate the cognitive load required for {currentCase.caseNumber} on a scale of 0 (none) to 10 (extreme) before saving.
            </p>

            <label className="block text-sm font-medium text-slate-700 mb-2">Cognitive Load Rating</label>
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
                  setLikertError('Debes escribir un valor entre 0 y 10.')
                  return
                }
                if (Number(value) > 10) {
                  setLikertError('El valor debe estar entre 0 y 10.')
                  return
                }
                setLikertError('')
              }}
              onKeyDown={(e) => {
                if (['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(e.key)) {
                  e.preventDefault()
                }
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 mb-6"
              placeholder="Type a number between 0 and 10"
            />
            {likertError && (
              <p className="text-sm text-red-600 font-medium mb-4">{likertError}</p>
            )}

            <button
              onClick={handleLikertConfirm}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium py-3 rounded-md transition-colors"
            >
              Confirm and save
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
              Go back
            </button>
          </div>
        </div>
      )}

      {showReportLikertModal && selectedReport && currentCase && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v1a3 3 0 003 3 3 3 0 003-3v-1c0-1.657-1.343-3-3-3zm0 0V5m0 13v-2"></path></svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Confirm report ticket</h2>
            <p className="text-slate-600 text-center mb-6 text-sm">
              Rate the cognitive load for {currentCase.caseNumber} on a scale of 0 (none) to 10 (extreme) before submitting.
            </p>

            <label className="block text-sm font-medium text-slate-700 mb-2">Cognitive Load Rating</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={likertScaleCase10}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '')
                setLikertScaleCase10(value)
                if (value === '') { setLikertError('Debes escribir un valor entre 0 y 10.'); return }
                if (Number(value) > 10) { setLikertError('El valor debe estar entre 0 y 10.'); return }
                setLikertError('')
              }}
              onKeyDown={(e) => { if (['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault() }}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 mb-6"
              placeholder="Type a number between 0 and 10"
            />
            {likertError && <p className="text-sm text-red-600 font-medium mb-4">{likertError}</p>}

            <button
              onClick={handleReportLikertConfirm}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium py-3 rounded-md transition-colors"
            >
              Confirm and save
            </button>
            <button
              onClick={() => { setShowReportLikertModal(false); setLikertScaleCase10(''); setLikertError(''); setIsTimerRunning(true) }}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
            >
              Go back
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
