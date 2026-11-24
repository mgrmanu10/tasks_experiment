'use client'

import { useState } from 'react'
import type { submitNasaTlx } from '../actions'
import { TRANSLATIONS, type Language } from '@/lib/i18n'
import { TLX_PAIRS, isTlxWeightingComplete, loadPreviousTlxWeighting, tlxWeights, type TlxSubscale, type TlxWeighting } from '@/lib/tlx-weighting'


type TlxTranslationKey =
  | 'tlxMental'
  | 'tlxPhysical'
  | 'tlxTemporal'
  | 'tlxPerformance'
  | 'tlxEffort'
  | 'tlxFrustration'
  | 'tlxMentalDesc'
  | 'tlxPhysicalDesc'
  | 'tlxTemporalDesc'
  | 'tlxPerformanceDesc'
  | 'tlxEffortDesc'
  | 'tlxFrustrationDesc'

const RATING_KEYS = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration'] as const

const DIMENSIONS: { id: TlxSubscale; labelKey: TlxTranslationKey; descKey: TlxTranslationKey }[] = [
  { id: 'mental', labelKey: 'tlxMental', descKey: 'tlxMentalDesc' },
  { id: 'physical', labelKey: 'tlxPhysical', descKey: 'tlxPhysicalDesc' },
  { id: 'temporal', labelKey: 'tlxTemporal', descKey: 'tlxTemporalDesc' },
  { id: 'performance', labelKey: 'tlxPerformance', descKey: 'tlxPerformanceDesc' },
  { id: 'effort', labelKey: 'tlxEffort', descKey: 'tlxEffortDesc' },
  { id: 'frustration', labelKey: 'tlxFrustration', descKey: 'tlxFrustrationDesc' }
]

/** What is still owed once a questionnaire is stored, as the server sees it. */
export type NasaTlxProgress = {
  awaitingNasaTlxDossierIds: string[]
  allDossiersCompleted: boolean
}

/** The answers of a NASA-TLX. */
export type NasaTlxAnswers = Pick<Parameters<typeof submitNasaTlx>[0], 'ratings' | 'weights' | 'overallScore'>

type NasaTlxModalProps = {
  taskName: string
  language: Language
  /**
   * Sends the answers. The dashboard knows which dossier they rate, and records the
   * submission and sends its events along.
   */
  submit: (answers: NasaTlxAnswers) => ReturnType<typeof submitNasaTlx>
  /** Called once the questionnaire is stored, with the weighting that was sent. */
  onComplete: (progress: NasaTlxProgress, weighting: TlxWeighting) => void
  /** Whether Part 2 has the button that loads the previous weighting (not in the warm-up). */
  offersPreviousWeighting: boolean
  /** The weighting of the last experimental NASA-TLX sent in this page; null disables the button. */
  previousWeighting: TlxWeighting | null
}

export default function NasaTlxModal({ taskName, language, submit, onComplete, offersPreviousWeighting, previousWeighting }: NasaTlxModalProps) {
  const [phase, setPhase] = useState<1 | 2>(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const t = TRANSLATIONS[language]
  
  // Fase 1: Puntuaciones (0 a 10)
  const [ratings, setRatings] = useState<Record<TlxSubscale, number>>({
    mental: 5, physical: 5, temporal: 5, performance: 5, effort: 5, frustration: 5
  })

  // Fase 2: Ponderaciones (Qué dimensión fue más importante en cada uno de los 15 pares)
  // Guardaremos el ID de la dimensión ganadora para cada índice (0 al 14)
  const [comparisons, setComparisons] = useState<TlxWeighting>({})

  const handleRatingChange = (dim: TlxSubscale, value: number) => {
    setRatings(prev => ({ ...prev, [dim]: value }))
  }

  const handleComparisonChange = (index: number, winner: TlxSubscale) => {
    setComparisons(prev => ({ ...prev, [index]: winner }))
  }

  const handleNextPhase = () => {
    setPhase(2)
    // Scroll modal to top
    document.getElementById('nasa-modal-content')?.scrollTo(0, 0)
  }

  const handleSubmit = async () => {
    // 1. Validate all pairwise comparisons answered
    if (!isTlxWeightingComplete(comparisons)) {
      alert(t.tlxAlertAll)
      return
    }

    // 2. Validate all ratings are finite numbers in [0, 10]
    const allRatingsValid = RATING_KEYS.every(k =>
      Number.isFinite(ratings[k]) && ratings[k] >= 0 && ratings[k] <= 10
    )
    if (!allRatingsValid) {
      console.error('[NasaTlxModal] invalid ratings detected before submit', ratings)
      alert(t.tlxValidationRatings)
      return
    }

    setIsSubmitting(true)

    // 3. Compute weights (each in [0, 5], sum must be 15)
    const weights = tlxWeights(comparisons)

    // 4. Compute Overall Workload Score (0–100)
    //    formula: Σ(rating_0_100 × weight) / 15
    const ratingsTo100: Record<TlxSubscale, number> = {
      mental: ratings.mental * 10,
      physical: ratings.physical * 10,
      temporal: ratings.temporal * 10,
      performance: (10 - ratings.performance) * 10,
      effort: ratings.effort * 10,
      frustration: ratings.frustration * 10,
    }
    const totalWeighted = RATING_KEYS.reduce(
      (sum, k) => sum + ratingsTo100[k] * weights[k],
      0
    )
    const overallWorkloadScore = totalWeighted / 15

    try {
      // 4. Enviar al Backend
      const response = await submit({
        ratings,
        weights,
        overallScore: overallWorkloadScore
      })
      console.log('NASA-TLX submission response:', response)

      // 5. Descargar CSV localmente (como fallback o respaldo principal)
      if (response?.csvContent && response?.fileName) {
        try {
          const blob = new Blob([response.csvContent], { type: 'text/csv;charset=utf-8;' })
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.setAttribute('href', url)
          link.setAttribute('download', response.fileName)
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        } catch (err) {
          console.error('Error downloading CSV:', err)
        }
      }

      setIsSubmitting(false)
      onComplete({
        awaitingNasaTlxDossierIds: response?.awaitingNasaTlxDossierIds ?? [],
        allDossiersCompleted: response?.allDossiersCompleted ?? false
      }, comparisons)
    } catch (error) {
      console.error('Error submitting NASA-TLX:', error)
      alert(t.tlxSubmitError + ' ' + (error as Error).message)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div 
        id="nasa-modal-content"
        className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-200"
      >
        <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 sticky top-0 z-10 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{t.tlxTitle}</h2>
                <p className="text-sm text-slate-500 mt-1">{t.tlxPleaseEvaluate.replace('{taskName}', taskName)}</p>
          </div>
          <div className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider flex-shrink-0 ml-4">
            {t.tlxStep} {phase} {t.tlxOf} 2
          </div>
        </div>

        <div className="p-8">
          {phase === 1 && (
            <div className="space-y-8">
              <p className="text-slate-600 mb-6 border-b border-slate-100 pb-4">
                <strong>{t.tlxPart1}</strong> {t.tlxPart1Body}
              </p>
              
              {DIMENSIONS.map(dim => (
                <div key={dim.id} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="flex justify-between items-baseline mb-2">
                    <label className="font-semibold text-slate-800">{t[dim.labelKey]}</label>
                    <span className="font-mono bg-white px-2 py-1 rounded border border-slate-200 text-sm font-bold text-blue-700">
                      {ratings[dim.id]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">{t[dim.descKey]}</p>

                  <div className="flex items-center gap-4">
                    <span className="text-xs font-medium text-slate-400 uppercase">{t.tlxLow}</span>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="1"
                      value={ratings[dim.id]}
                      onChange={(e) => {
                        const raw = Number(e.target.value)
                        const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(10, Math.round(raw))) : 5
                        handleRatingChange(dim.id, clamped)
                      }}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <span className="text-xs font-medium text-slate-400 uppercase">{t.tlxHigh}</span>
                  </div>
                </div>
              ))}

              <div className="pt-6 border-t border-slate-200">
                <button 
                  onClick={handleNextPhase}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors"
                >
                  {t.tlxContinue}
                </button>
              </div>
            </div>
          )}

          {phase === 2 && (
            <div className="space-y-8">
              <p className="text-slate-600 mb-6 border-b border-slate-100 pb-4">
                <strong>{t.tlxPart2}</strong> {t.tlxPart2Body}
              </p>

              {offersPreviousWeighting && (
                <button
                  type="button"
                  onClick={() => previousWeighting && setComparisons(loadPreviousTlxWeighting(previousWeighting))}
                  disabled={!previousWeighting}
                  className="w-full bg-white hover:bg-blue-50 text-blue-700 border border-blue-300 font-medium py-2.5 rounded-md transition-colors disabled:opacity-50 disabled:hover:bg-white disabled:cursor-not-allowed"
                >
                  {t.tlxLoadPreviousWeighting}
                </button>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {TLX_PAIRS.map((pair, index) => {
                  const dimA = DIMENSIONS.find(d => d.id === pair[0])!
                  const dimB = DIMENSIONS.find(d => d.id === pair[1])!
                  const selected = comparisons[index]

                  return (
                    <div key={index} className="flex flex-col bg-slate-50 p-3 rounded-lg border border-slate-200 gap-2">
                      <p className="text-xs text-center text-slate-500 mb-1">{t.tlxWhichMoreImportant}</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleComparisonChange(index, dimA.id)}
                          className={`flex-1 py-2 px-2 text-sm font-medium rounded transition-colors ${selected === dimA.id ? 'bg-blue-600 text-white border border-blue-700 shadow-inner' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'}`}
                        >
                          {t[dimA.labelKey]}
                        </button>
                        <button
                          onClick={() => handleComparisonChange(index, dimB.id)}
                          className={`flex-1 py-2 px-2 text-sm font-medium rounded transition-colors ${selected === dimB.id ? 'bg-blue-600 text-white border border-blue-700 shadow-inner' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'}`}
                        >
                          {t[dimB.labelKey]}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="pt-6 border-t border-slate-200 flex flex-col gap-4">
                <div className="flex gap-4">
                  <button 
                    onClick={() => setPhase(1)}
                    className="w-1/3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
                  >
                    {t.tlxBack}
                  </button>
                  <button 
                    onClick={handleSubmit}
                    disabled={isSubmitting || !isTlxWeightingComplete(comparisons)}
                    className="w-2/3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-3 rounded-md transition-colors"
                  >
                    {isSubmitting ? t.tlxSaving : t.tlxSubmit}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
