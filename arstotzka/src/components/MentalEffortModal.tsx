'use client'

import { mentalEffortLabels, type MentalEffortLabelKey } from '@/lib/mental-effort'

type MentalEffortTexts = Record<
  | MentalEffortLabelKey
  | 'dashboardConfirmDecision'
  | 'dashboardCognitiveLoadLabel'
  | 'dashboardCognitiveLoadPlaceholder'
  | 'dashboardCognitiveLoadSubmit'
  | 'dashboardCognitiveLoadBack',
  string
>

type MentalEffortModalProps = {
  /** The texts of the participant's language. */
  t: MentalEffortTexts
  /** The question, already naming the case and its dossier. */
  prompt: string
  /** What the participant has typed so far: digits only. */
  value: string
  /** Why the typed value cannot be saved, or nothing. */
  error: string | null
  onChange: (typed: string) => void
  onConfirm: () => void
  onBack: () => void
}

/**
 * The window that asks for the mental effort of a case on the 9-point rating scale of
 * Paas (1992): the nine points, each with its label, beside the field where the
 * participant types the number. It starts no clock and applies nothing to the session:
 * whoever opens it decides what confirming and going back do.
 */
export default function MentalEffortModal({ t, prompt, value, error, onChange, onConfirm, onBack }: MentalEffortModalProps) {
  const labels = mentalEffortLabels(t)

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v1a3 3 0 003 3 3 3 0 003-3v-1c0-1.657-1.343-3-3-3zm0 0V5m0 13v-2"></path></svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">{t.dashboardConfirmDecision}</h2>
        <p className="text-slate-600 text-center mb-6 text-sm">{prompt}</p>

        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <ol className="rounded-md border border-slate-200 divide-y divide-slate-100 text-sm">
            {labels.map((label, index) => (
              <li key={label} className="flex items-baseline gap-3 px-3 py-1">
                <span className="w-4 shrink-0 text-right font-semibold tabular-nums text-slate-900">{index + 1}</span>
                <span className="text-slate-700">{label}</span>
              </li>
            ))}
          </ol>

          <div>
            <label htmlFor="mental-effort-rating" className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardCognitiveLoadLabel}</label>
            <input
              id="mental-effort-rating"
              type="text"
              inputMode="numeric"
              pattern="[1-9]"
              autoComplete="off"
              value={value}
              onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => {
                if (['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault()
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 mb-6"
              placeholder={t.dashboardCognitiveLoadPlaceholder}
            />
            {error && <p className="text-sm text-red-600 font-medium mb-4">{error}</p>}

            <button onClick={onConfirm} className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium py-3 rounded-md transition-colors">
              {t.dashboardCognitiveLoadSubmit}
            </button>
            <button
              onClick={onBack}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
            >
              {t.dashboardCognitiveLoadBack}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
