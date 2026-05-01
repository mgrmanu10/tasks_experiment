'use client'

import { useRouter } from 'next/navigation'
import { LANGUAGE_COOKIE_NAME, TRANSLATIONS, type Language } from '@/lib/i18n'
import Image from 'next/image'
import gbFlag from '@/app/gb.png'
import esFlag from '@/app/es.png'

type Props = { currentLanguage: Language }

const FLAGS: Record<Language, { src: string, width: number, height: number }> = {
  en: gbFlag,
  es: esFlag,
}
const LANGUAGES: Language[] = ['en', 'es']

export default function LanguageSwitcher({ currentLanguage }: Props) {
  const router = useRouter()

  const handleChange = (language: Language) => {
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${language}; path=/; max-age=31536000`
    router.refresh()
  }

  const t = TRANSLATIONS[currentLanguage]

  return (
    <div className="inline-flex rounded-full border border-slate-300 bg-white p-1 shadow-sm">
      {LANGUAGES.map(lang => (
        <button
          key={lang}
          type="button"
          onClick={() => handleChange(lang)}
          aria-label={lang === 'en' ? t.languageSwitchToEnglish : t.languageSwitchToSpanish}
          title={lang === 'en' ? t.languageSwitchToEnglish : t.languageSwitchToSpanish}
          className={`px-3 py-1.5 rounded-full transition-colors ${
            lang === currentLanguage
              ? 'bg-slate-900 ring-2 ring-slate-900 ring-offset-1'
              : 'hover:bg-slate-100'
          }`}
        >
          <Image
            src={FLAGS[lang].src}
            alt={lang === 'en' ? t.languageSwitchToEnglish : t.languageSwitchToSpanish}
            width={20}
            height={20}
            className="rounded-full"
          />
        </button>
      ))}
    </div>
  )
}
