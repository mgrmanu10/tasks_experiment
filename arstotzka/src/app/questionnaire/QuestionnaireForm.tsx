'use client'

import { useEffect, useRef, useState } from 'react'
import type { TranslationKey } from '@/lib/i18n'
import {
  GENDER_OPTIONS, GENDER_TRANSLATION_KEYS,
  STUDIES_OPTIONS, STUDIES_TRANSLATION_KEYS,
  COMPUTER_USE_OPTIONS, COMPUTER_USE_TRANSLATION_KEYS,
  DOMINANT_HAND_OPTIONS, DOMINANT_HAND_TRANSLATION_KEYS,
  WEAR_GLASSES_OPTIONS, WEAR_GLASSES_TRANSLATION_KEYS,
  DROWSINESS_OPTIONS, DROWSINESS_TRANSLATION_KEYS,
  HUNGER_OPTIONS, HUNGER_TRANSLATION_KEYS,
  ACTIVITY_INTERVAL_OPTIONS,
} from './schema'

type QuestionnaireFormProps = {
  action: (formData: FormData) => void | Promise<void>
  t: Record<TranslationKey, string>
  currentDate: string
  currentTime: string
  username: string
}

const READY_CONFIRMATIONS = ['estoy preparado', 'i am ready']

function normalizeReadyText(value: string) {
  return value.trim().toLowerCase()
}

export default function QuestionnaireForm({ action, t, currentDate, currentTime, username }: QuestionnaireFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const readyRef = useRef<HTMLInputElement>(null)
  const [canSubmit, setCanSubmit] = useState(false)

  const handleChange = () => {
    const input = readyRef.current
    if (input) {
      const normalized = normalizeReadyText(input.value)
      const isReady = READY_CONFIRMATIONS.includes(normalized)
      input.setCustomValidity(isReady || normalized === '' ? '' : t.questionnaireReadyValidation)
    }

    setCanSubmit(Boolean(formRef.current?.checkValidity()))
  }

  useEffect(() => {
    const input = readyRef.current
    if (input) {
      const normalized = normalizeReadyText(input.value)
      const isReady = READY_CONFIRMATIONS.includes(normalized)
      input.setCustomValidity(isReady || normalized === '' ? '' : t.questionnaireReadyValidation)
    }

    setCanSubmit(Boolean(formRef.current?.checkValidity()))
  }, [t.questionnaireReadyValidation])

  return (
    <form ref={formRef} action={action} className="px-8 py-6 space-y-8" onChange={handleChange} onInput={handleChange}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 p-4 rounded-md border border-slate-200">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.questionnaireDate}</label>
          <div className="text-sm font-medium text-slate-900">{currentDate}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.questionnaireTime}</label>
          <div className="text-sm font-medium text-slate-900">{currentTime}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.questionnaireParticipant}</label>
          <div className="text-sm font-medium text-slate-900">{username}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="age" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireAge}</label>
          <input type="number" id="age" name="age" required min="18" max="100" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
        </div>
        <div>
          <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireGender}</label>
          <select id="gender" name="gender" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
            <option value="">{t.questionnaireComputerPlaceholder}</option>
            {GENDER_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{t[GENDER_TRANSLATION_KEYS[opt]]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="study" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireStudy}</label>
          <select id="study" name="study" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
            <option value="">{t.questionnaireComputerPlaceholder}</option>
            {STUDIES_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{t[STUDIES_TRANSLATION_KEYS[opt]]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="work" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireWork}</label>
          <input type="text" id="work" name="work" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
        </div>
      </div>

      <div className="border-t border-slate-200 pt-6">
        <h2 className="text-lg font-medium text-slate-900 mb-4">{t.questionnaireHabits}</h2>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireComputerUse}</label>
            <select name="computerUse" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
              <option value="">{t.questionnaireComputerPlaceholder}</option>
              {COMPUTER_USE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{t[COMPUTER_USE_TRANSLATION_KEYS[opt]]}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHand}</label>
              <select name="dominantHand" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                <option value="">{t.questionnaireComputerPlaceholder}</option>
                {DOMINANT_HAND_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{t[DOMINANT_HAND_TRANSLATION_KEYS[opt]]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireGlasses}</label>
              <select name="wearGlasses" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                <option value="">{t.questionnaireComputerPlaceholder}</option>
                {WEAR_GLASSES_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{t[WEAR_GLASSES_TRANSLATION_KEYS[opt]]}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireDrowsiness}</label>
            <select name="drowsiness" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
              <option value="">{t.questionnaireComputerPlaceholder}</option>
              {DROWSINESS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{t[DROWSINESS_TRANSLATION_KEYS[opt]]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHunger}</label>
            <select name="hunger" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
              <option value="">{t.questionnaireComputerPlaceholder}</option>
              {HUNGER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{t[HUNGER_TRANSLATION_KEYS[opt]]}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-6">
        <h2 className="text-lg font-medium text-slate-900 mb-4">{t.questionnaireActivityTitle}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-medium">{t.questionnaireActivity}</th>
                <th className="px-2 py-3 font-medium text-center">{t.questionnaireIntervalLess15}</th>
                <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval15To30}</th>
                <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval30To60}</th>
                <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval1To2}</th>
                <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval2To3}</th>
                <th className="px-2 py-3 font-medium text-center">{t.questionnaireIntervalMore3}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {[
                { id: 'timeSinceSmoke', label: t.questionnaireActivitySmoke },
                { id: 'timeSinceCaffeine', label: t.questionnaireActivityCaffeine },
                { id: 'timeSinceAlcohol', label: t.questionnaireActivityAlcohol },
                { id: 'timeSinceActivity', label: t.questionnaireActivityExercise },
                { id: 'timeSinceStress', label: t.questionnaireActivityStress },
              ].map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-4 font-medium text-slate-900">{item.label}</td>
                  {ACTIVITY_INTERVAL_OPTIONS.map((opt) => (
                    <td key={opt} className="px-2 py-4 text-center">
                      <input type="radio" name={item.id} value={opt} required className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-6">
        <h2 className="text-lg font-medium text-slate-900 mb-4">{t.questionnaireMedTitle}</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHeartDisease}</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2"><input type="radio" name="heartDisease" value="Yes" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireYes}</label>
              <label className="flex items-center gap-2"><input type="radio" name="heartDisease" value="No" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireNo}</label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHeartMedicine}</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2"><input type="radio" name="heartMedicine" value="Yes" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireYes}</label>
              <label className="flex items-center gap-2"><input type="radio" name="heartMedicine" value="No" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireNo}</label>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-6">
        <label htmlFor="readyConfirmation" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireReadyLabel}</label>
        <input
          ref={readyRef}
          type="text"
          id="readyConfirmation"
          name="readyConfirmation"
          required
          autoComplete="off"
          placeholder={t.questionnaireReadyPlaceholder}
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
        />
        <p className="mt-2 text-sm text-slate-500">{t.questionnaireReadyHelp}</p>
      </div>

      <div className="pt-6">
        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
        >
          {t.questionnaireSave}
        </button>
      </div>
    </form>
  )
}
