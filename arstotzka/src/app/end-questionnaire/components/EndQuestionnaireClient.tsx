'use client'

import { useMemo, useState } from 'react'
import { TRANSLATIONS, type Language } from '@/lib/i18n'
import {
  EXPERTISE_OPTIONS,
  WILLINGNESS_OPTIONS,
  LEARNING_OPTIONS,
  STRESS_OPTIONS,
  TASK_DELEGATED_OPTIONS,
  STRESSFUL_FEATURE_OPTIONS,
  LOCUS_OPTIONS,
  INTERNAL_CONTROL_ITEMS,
  INTERNAL_CONTROL_ITEMS_ES,
  LOCUS_OPTION_LABELS,
  LOCUS_OPTION_LABELS_ES
} from '../schema'
import { submitEndQuestionnaire, getFullExperimentDownload } from '../actions'

type Labels = Record<keyof typeof TRANSLATIONS['en'], string>

type EndQuestionnaireClientProps = {
  language: Language
  participantId: string
  labels: Labels
}

export default function EndQuestionnaireClient({ language, participantId, labels: t }: EndQuestionnaireClientProps) {
  const currentDate = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const currentTime = useMemo(() => new Date().toTimeString().slice(0, 5), [])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const locusItems = language === 'es' ? INTERNAL_CONTROL_ITEMS_ES : INTERNAL_CONTROL_ITEMS
  const locusOptionLabels = language === 'es' ? LOCUS_OPTION_LABELS_ES : LOCUS_OPTION_LABELS

  const expertiseLabel = (option: string) => {
    switch (option) {
      case 'Never':
        return t.endExpertiseNever
      case 'Rarely':
        return t.endExpertiseRarely
      case 'Occasionally':
        return t.endExpertiseOccasionally
      case 'Sometimes':
        return t.endExpertiseSometimes
      case 'Frequently':
        return t.endExpertiseFrequently
      case 'Usually':
        return t.endExpertiseUsually
      default:
        return option
    }
  }

  const learningLabel = (option: string) => {
    switch (option) {
      case 'Not at All':
        return t.endLearningNotAtAll
      case 'Probably Not':
        return t.endLearningProbablyNot
      case "I Don't Know":
        return t.endLearningIDontKnow
      case 'Probably yes':
        return t.endLearningProbablyYes
      case 'Totally Sure':
        return t.endLearningTotallySure
      default:
        return option
    }
  }

  const taskDelegatedDescription = (option: string) => {
    switch (option) {
      case 'Support':
        return t.endTaskDelegatedSupport
      case 'Communication':
        return t.endTaskDelegatedCommunication
      case 'Intellectual':
        return t.endTaskDelegatedIntellectual
      default:
        return option
    }
  }

  const stressfulFeatureLabel = (option: string) => {
    switch (option) {
      case 'Task difficulty per se':
        return t.endStressfulFeatureDifficulty
      case 'Interruptions':
        return t.endStressfulFeatureInterruptions
      case 'Time Pressure':
        return t.endStressfulFeatureTimePressure
      default:
        return option
    }
  }

  const handleSubmit = async (formData: FormData) => {
    setError(null)
    setIsSubmitting(true)
    try {
      // Trigger local download of the CSV before submission completes the redirect
      try {
        const download = await getFullExperimentDownload()
        if (download.csvContent && download.csvFileName) {
          const blob = new Blob([download.csvContent], { type: 'text/csv;charset=utf-8;' })
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.setAttribute('href', url)
          link.setAttribute('download', download.csvFileName)
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        }
      } catch (downloadError) {
        // Local download failure should not block submission
        console.warn('Could not preview CSV download:', downloadError)
      }

      await submitEndQuestionnaire(formData)
    } catch (err) {
      console.error(err)
      setError(t.endValidationRequired)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-slate-200">
        <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 rounded-t-lg">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.endTitle}</h1>
          <p className="text-sm text-slate-500 mt-2">{t.endIntro}</p>
        </div>

        <form action={handleSubmit} className="px-8 py-6 space-y-8">
          {/* Header info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 p-4 rounded-md border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.endHeaderDate}</label>
              <input type="text" name="date" defaultValue={currentDate} required className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-sm font-medium" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.endHeaderTime}</label>
              <input type="text" name="time" defaultValue={currentTime} required className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-sm font-medium" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.endHeaderParticipant}</label>
              <input type="text" name="participantNumber" defaultValue={participantId} required className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-sm font-medium" />
            </div>
          </div>

          {/* Expertise */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endExpertiseTitle}</h2>
            <p className="text-sm text-slate-600 mb-3">{t.endExpertiseQuestion}</p>
            <select name="expertiseFrequency" required defaultValue="" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
              <option value="" disabled>--</option>
              {EXPERTISE_OPTIONS.map(option => (
                <option key={option} value={option}>{expertiseLabel(option)}</option>
              ))}
            </select>
          </section>

          {/* Willingness */}
          <section className="border-t border-slate-200 pt-6 space-y-6">
            <h2 className="text-lg font-medium text-slate-900">{t.endWillingnessTitle}</h2>
            <div>
              <p className="text-sm text-slate-600 mb-3">{t.endWillingnessRepetitive}</p>
              <div className="flex flex-wrap gap-3">
                {WILLINGNESS_OPTIONS.map(option => (
                  <label key={option} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-md bg-white">
                    <input type="radio" name="willingnessRepetitiveTasks" value={option} required className="w-6 h-6 text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium">{option}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-600 mb-3">{t.endWillingnessDifferent}</p>
              <div className="flex flex-wrap gap-3">
                {WILLINGNESS_OPTIONS.map(option => (
                  <label key={option} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-md bg-white">
                    <input type="radio" name="willingnessDifferentTasks" value={option} required className="w-6 h-6 text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Learning */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endLearningTitle}</h2>
            <p className="text-sm text-slate-600 mb-3">{t.endLearningQuestion}</p>
            <select name="learningImprovement" required defaultValue="" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
              <option value="" disabled>--</option>
              {LEARNING_OPTIONS.map(option => (
                <option key={option} value={option}>{learningLabel(option)}</option>
              ))}
            </select>
          </section>

          {/* Stress */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endStressTitle}</h2>
            <p className="text-sm text-slate-600 mb-3">{t.endStressQuestion}</p>
            <div className="flex flex-wrap gap-3">
              {STRESS_OPTIONS.map(option => (
                <label key={option} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-md bg-white">
                  <input type="radio" name="stressSelfFeeling" value={option} required className="w-6 h-6 text-blue-600 focus:ring-blue-500" />
                  <span className="text-sm font-medium">{option}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Task delegated preference */}
          <section className="border-t border-slate-200 pt-6 space-y-3">
            <h2 className="text-lg font-medium text-slate-900">{t.endTaskDelegatedTitle}</h2>
            <p className="text-sm text-slate-600">{t.endTaskDelegatedQuestion}</p>
            <div className="space-y-3">
              {TASK_DELEGATED_OPTIONS.map(option => (
                <label key={option} className="flex gap-3 p-3 border border-slate-300 rounded-md bg-white">
                  <input type="radio" name="taskDelegatedPreference" value={option} required className="mt-1 w-6 h-6 text-blue-600 focus:ring-blue-500" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{option}</div>
                    <div className="text-xs text-slate-600 mt-1">{taskDelegatedDescription(option)}</div>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Stressful feature */}
          <section className="border-t border-slate-200 pt-6 space-y-3">
            <h2 className="text-lg font-medium text-slate-900">{t.endStressfulFeatureTitle}</h2>
            <p className="text-sm text-slate-600">{t.endStressfulFeatureQuestion}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {STRESSFUL_FEATURE_OPTIONS.map(option => (
                <label key={option} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-md bg-white">
                  <input type="radio" name="stressfulFeature" value={option} required className="w-6 h-6 text-blue-600 focus:ring-blue-500" />
                  <span className="text-sm font-medium">{stressfulFeatureLabel(option)}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Internal locus */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endLocusTitle}</h2>

            {/* Intro block */}
            <div className="mb-5 space-y-3">
              <div className="bg-blue-50 border border-blue-200 rounded-md px-4 py-3">
                <p className="text-sm font-semibold text-blue-900 mb-1">{t.endLocusIntroTitle}</p>
                <p className="text-sm text-blue-800">{t.endLocusIntroPurpose}</p>
              </div>
              <div className="bg-amber-50 border border-amber-300 rounded-md px-4 py-3">
                <p className="text-sm font-semibold text-amber-900 mb-1">⚠ {language === 'es' ? 'Importante' : 'Important'}</p>
                <p className="text-sm text-amber-800">{t.endLocusIntroSincerity}</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-3">{t.endLocusInstructions}</p>
            <div className="flex flex-wrap gap-3 mb-4 text-xs text-slate-500">
              {LOCUS_OPTIONS.map(option => (
                <span key={option} className="px-2 py-1 rounded bg-slate-100 border border-slate-200">{locusOptionLabels[option]}</span>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-slate-200">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-2 text-left">#</th>
                    <th className="px-3 py-2 text-left">{t.endLocusItemHeader}</th>
                    {LOCUS_OPTIONS.map(option => (
                      <th key={option} className="px-2 py-2 text-center">{option}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {locusItems.map(item => (
                    <tr key={item.id}>
                      <td className="px-3 py-2 font-semibold text-slate-700 align-top">{item.id}</td>
                      <td className="px-3 py-2 text-slate-700 align-top">{item.text}</td>
                      {LOCUS_OPTIONS.map(option => (
                        <td key={option} className="px-2 py-2 text-center">
                          <input type="radio" name={`internalControl_${item.id}`} value={option} required className="w-6 h-6 text-blue-600 focus:ring-blue-500" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Comments */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endCommentsTitle}</h2>
            <textarea name="comments" rows={4} placeholder={t.endCommentsPlaceholder} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
          </section>

          {/* Email */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endEmailTitle}</h2>
            <input
              type="email"
              name="email"
              placeholder={t.endEmailPlaceholder}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-xs text-slate-500 mt-2">{t.endEmailHelper}</p>
          </section>

          {/* Certificate note */}
          <div className="border-t border-slate-200 pt-6">
            <h3 className="text-sm font-semibold text-slate-700">{t.endCertificateTitle}</h3>
            <p className="text-sm text-slate-600 mt-1">{t.endCertificateBody}</p>
          </div>

          {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

          <div className="pt-6">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
            >
              {t.endSubmit}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
