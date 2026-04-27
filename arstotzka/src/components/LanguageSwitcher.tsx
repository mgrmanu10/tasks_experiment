'use client'

import { useRouter } from 'next/navigation'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, SUPPORTED_LANGUAGES, TRANSLATIONS, type Language } from '@/lib/i18n'

type LanguageSwitcherProps = {
  currentLanguage: Language
}

export default function LanguageSwitcher({ currentLanguage }: LanguageSwitcherProps) {
  const router = useRouter()

  const handleChange = (language: Language) => {
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${language}; path=/; max-age=31536000`
    router.refresh()
  }

  return (
    <div className="flex items-center justify-center gap-3 text-sm">
      <span className="text-slate-500 uppercase tracking-wide font-semibold">
        {TRANSLATIONS[currentLanguage].languageLabel}
      </span>
      <div className="inline-flex rounded-full border border-slate-300 bg-white p-1 shadow-sm">
        {SUPPORTED_LANGUAGES.map(language => (
          <button
            key={language}
            type="button"
            onClick={() => handleChange(language)}
            className={`px-4 py-1.5 rounded-full transition-colors font-medium ${language === currentLanguage ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {TRANSLATIONS[currentLanguage][language === 'en' ? 'languageEnglish' : 'languageSpanish']}
          </button>
        ))}
      </div>
      {currentLanguage !== DEFAULT_LANGUAGE && (
        <button
          type="button"
          onClick={() => handleChange(DEFAULT_LANGUAGE)}
          className="sr-only"
        >
          Reset language
        </button>
      )}
    </div>
  )
}
