'use client'

import { useState } from 'react'
import { resetUserProgress } from '../actions'
import { TRANSLATIONS, type Language } from '@/lib/i18n'

type ResetProgressButtonProps = {
  language: Language
}

export default function ResetProgressButton({ language }: ResetProgressButtonProps) {
  const [showModal, setShowModal] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const t = TRANSLATIONS[language]

  const handleReset = async () => {
    setIsResetting(true)
    await resetUserProgress()
    // We do a hard reload to completely clear the client component state (timer, selected dossier, etc.)
    window.location.reload()
  }

  return (
    <>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-red-50 border border-red-200 text-red-700 px-4 py-1.5 rounded-md text-sm font-semibold tracking-wide hover:bg-red-100 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
        >
        {t.resetProgress}
        </button>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
              </svg>
            </div>
            
            <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.resetTitle}</h2>
            <p className="text-slate-600 mb-6 text-sm">{t.resetBody}</p>
            
            <button 
              onClick={handleReset}
              disabled={isResetting}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:outline-none disabled:opacity-50"
            >
              {isResetting ? 'Resetting...' : t.resetConfirm}
            </button>
            <button 
              onClick={() => setShowModal(false)}
              disabled={isResetting}
              className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors focus:ring-2 focus:ring-slate-200 focus:ring-offset-2 focus:outline-none disabled:opacity-50"
            >
              {t.resetCancel}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
