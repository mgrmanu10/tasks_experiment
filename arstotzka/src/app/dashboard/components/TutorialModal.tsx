'use client'

import { useState, useEffect, useCallback } from 'react'
import { TRANSLATIONS, type Language } from '@/lib/i18n'
import { tutorialStepBlocks } from '@/lib/tutorial-step'
// PROTOTIPO (#108): versiones del paso 3, en ?variant=A|B|C|actual. No se fusiona.
import PrototypeSwitcher from '@/components/PrototypeSwitcher'
import { STEP3_VARIANTS, step3Variant, variantWords, type Step3Variant } from './prototype-paso-3/variants'

function StepText({ text }: { text: string }) {
  return (
    <>
      {tutorialStepBlocks(text).map((block, i) =>
        block.kind === 'paragraph'
          ? <p key={i}>{block.text}</p>
          : (
            <ul key={i} className="list-disc pl-6 space-y-1">
              {block.items.map((item, j) => <li key={j}>{item}</li>)}
            </ul>
          )
      )}
    </>
  )
}

/** Las páginas del tutorial: el paso 3 de la variante ocupa una o varias. */
function tutorialPages(t: Record<string, unknown>, variant: Step3Variant | null) {
  const pages: { image: number; text: string; folds?: Step3Variant['folds']; step3Page?: number }[] = []
  for (let n = 1; n <= 10; n++) {
    if (n === 3 && variant) variant.pages.forEach((text, i) => pages.push({ image: 3, text, folds: variant.folds, step3Page: i }))
    else pages.push({ image: n, text: t[`tutorialStep${n}`] as string })
  }
  return pages
}

type TutorialModalProps = {
  show: boolean
  language: Language
  onClose: () => void
}

export default function TutorialModal({ show, language, onClose }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const t = TRANSLATIONS[language]
  const [variantKey, setVariantKey] = useState<string | null>(null)
  const variant = process.env.NODE_ENV === 'production' ? null : step3Variant(variantKey)
  const pages = tutorialPages(t as Record<string, unknown>, variant)
  const totalSteps = pages.length

  useEffect(() => {
    setVariantKey(new URLSearchParams(window.location.search).get('variant'))
  }, [])

  // Con una variante, el tutorial abre en el paso 3.
  useEffect(() => {
    setCurrentStep(variant ? 2 : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, variantKey])

  const changeVariant = useCallback((key: string) => {
    setVariantKey(key)
    const params = new URLSearchParams(window.location.search)
    params.set('variant', key)
    params.set('tutorial', '1')
    window.history.replaceState({}, '', `/dashboard?${params}`)
  }, [])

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
  }, [currentStep, totalSteps, onClose])

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }, [currentStep])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.shiftKey && e.key.startsWith('Arrow')) return // Mayús+flecha cambia de variante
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

  const stepIndex = Math.min(currentStep, totalSteps - 1)
  const page = pages[stepIndex]
  const indicator = (t.tutorialStepIndicator as string)
    .replace('{current}', String(stepIndex + 1))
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
            <StepText text={page.text} />
            {page.folds?.map((fold, i) => (
              <details key={i} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2">
                <summary className="cursor-pointer font-semibold text-slate-800">{fold.title}</summary>
                <div className="mt-2 space-y-3"><StepText text={fold.text} /></div>
              </details>
            ))}
          </div>

          <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/tutorial/step_${page.image}.png`}
              alt={`Tutorial step ${page.image}`}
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
                  i === stepIndex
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

      {variant && (
        <PrototypeSwitcher variants={STEP3_VARIANTS} current={variant.key} onChange={changeVariant}>
          <p>{variant.summary}</p>
          <p>
            Palabras del paso 3: {variantWords(variant).visible.join(' + ')}
            {variant.folds ? ` a la vista, ${variantWords(variant).folded} plegadas` : ''}. Los otros pasos: de 23 a 53.
          </p>
          {page.step3Page === undefined && (
            <button onClick={() => setCurrentStep(2)} className="underline">Ir al paso 3</button>
          )}
        </PrototypeSwitcher>
      )}
    </div>
  )
}
