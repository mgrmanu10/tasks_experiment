'use client'

import { useState, useEffect, useCallback } from 'react'
import { TRANSLATIONS, type Language } from '@/lib/i18n'
import { tutorialStepBlocks } from '@/lib/tutorial-step'

type TutorialModalProps = {
  show: boolean
  language: Language
  onClose: () => void
}

export default function TutorialModal({ show, language, onClose }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const t = TRANSLATIONS[language]
  const totalSteps = 10

  useEffect(() => {
    setCurrentStep(0)
  }, [show])

  useEffect(() => {
    if (!show) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [show])

  const handleNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(prev => prev + 1)
    } else {
      onClose()
    }
  }, [currentStep, onClose])

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }, [currentStep])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') handleNext()
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') handleBack()
    if (e.key === 'Escape') onClose()
  }, [handleNext, handleBack, onClose])

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }
  }, [show, handleKeyDown])

  if (!show) return null

  const stepKey = `tutorialStep${currentStep + 1}` as keyof typeof t
  const stepText = t[stepKey] as string
  const indicator = (t.tutorialStepIndicator as string)
    .replace('{current}', String(currentStep + 1))
    .replace('{total}', String(totalSteps))

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl md:max-w-5xl w-full mx-4 max-h-[95vh] flex flex-col animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">{t.tutorialTitle as string}</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {indicator}
            </span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors p-1"
              aria-label={t.tutorialClose as string}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="text-slate-700 text-base leading-relaxed mb-6 space-y-3">
            {tutorialStepBlocks(stepText).map((block, i) =>
              block.kind === 'paragraph'
                ? <p key={i}>{block.text}</p>
                : (
                  <ul key={i} className="list-disc pl-6 space-y-1">
                    {block.items.map((item, j) => <li key={j}>{item}</li>)}
                  </ul>
                )
            )}
          </div>

          <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/tutorial/step_${currentStep + 1}.png`}
              alt={`Tutorial step ${currentStep + 1}`}
              className="w-full h-auto"
              onError={(e) => {
                const target = e.currentTarget
                target.style.display = 'none'
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors rounded-lg hover:bg-slate-200"
          >
            ← {t.tutorialBack as string}
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentStep(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === currentStep
                    ? 'bg-slate-700 w-4'
                    : 'bg-slate-300 hover:bg-slate-400'
                }`}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>

          <button
            onClick={handleNext}
            className="px-5 py-2 text-sm font-semibold text-white bg-slate-700 hover:bg-slate-800 rounded-lg transition-colors"
          >
            {currentStep === totalSteps - 1
              ? (t.tutorialClose as string)
              : `${t.tutorialNext as string} →`}
          </button>
        </div>
      </div>
    </div>
  )
}
