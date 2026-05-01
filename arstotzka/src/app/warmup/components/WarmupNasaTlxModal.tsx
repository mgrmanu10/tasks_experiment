'use client'

import { useState } from 'react'
import { TRANSLATIONS } from '@/lib/i18n'

type Labels = Record<keyof typeof TRANSLATIONS['en'], string>

type Props = {
  taskName: string
  labels: Labels
  onComplete: () => void
}

const DIMENSIONS = [
  { key: 'mental', labelKey: 'tlxMental', descKey: 'tlxMentalDesc' },
  { key: 'physical', labelKey: 'tlxPhysical', descKey: 'tlxPhysicalDesc' },
  { key: 'temporal', labelKey: 'tlxTemporal', descKey: 'tlxTemporalDesc' },
  { key: 'performance', labelKey: 'tlxPerformance', descKey: 'tlxPerformanceDesc' },
  { key: 'effort', labelKey: 'tlxEffort', descKey: 'tlxEffortDesc' },
  { key: 'frustration', labelKey: 'tlxFrustration', descKey: 'tlxFrustrationDesc' }
] as const

export default function WarmupNasaTlxModal({ taskName, labels: t, onComplete }: Props) {
  const [ratings, setRatings] = useState<Record<string, number>>(
    () => Object.fromEntries(DIMENSIONS.map(d => [d.key, 5]))
  )

  const handleSubmit = () => {
    // No persistence — just close and signal completion
    onComplete()
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4 py-8 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full my-auto">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-slate-900">{t.tlxTitle}</h2>
          <p className="text-sm text-slate-600 mt-1">{t.tlxPleaseEvaluate.replace('{taskName}', taskName)}</p>
        </div>

        <div className="px-6 py-4 space-y-5 max-h-[60vh] overflow-y-auto">
          <div>
            <p className="text-sm font-semibold text-slate-800">{t.tlxPart1}</p>
            <p className="text-xs text-slate-600">{t.tlxPart1Body}</p>
          </div>

          {DIMENSIONS.map(d => (
            <div key={d.key} className="border border-slate-200 rounded-md px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">{t[d.labelKey as keyof Labels]}</p>
                <span className="text-sm font-bold text-blue-700">{ratings[d.key]}</span>
              </div>
              <p className="text-xs text-slate-600 mb-2">{t[d.descKey as keyof Labels]}</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{t.tlxLow}</span>
                <input
                  type="range" min={0} max={10} step={1}
                  value={ratings[d.key]}
                  onChange={e => setRatings(r => ({ ...r, [d.key]: Number(e.target.value) }))}
                  className="flex-1"
                />
                <span className="text-xs text-slate-500">{t.tlxHigh}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 px-6 py-4 flex justify-end">
          <button type="button" onClick={handleSubmit}
            className="bg-blue-700 hover:bg-blue-800 text-white font-medium px-6 py-2 rounded-md">
            {t.tlxSubmit}
          </button>
        </div>
      </div>
    </div>
  )
}
