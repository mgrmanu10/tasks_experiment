'use client'

import { useRouter } from 'next/navigation'
import { LANGUAGE_COOKIE_NAME, TRANSLATIONS, SUPPORTED_LANGUAGES, type Language, type TranslationKey } from '@/lib/i18n'
import Image from 'next/image'
import gbFlag from '@/app/gb.png'
import esFlag from '@/app/es.png'
import deFlag from '@/app/de.png'
import itFlag from '@/app/it.png'
import frFlag from '@/app/fr.png'

type Props = { currentLanguage: Language }

const FLAGS: Record<Language, { src: string; width: number; height: number }> = {
  en: gbFlag,
  es: esFlag,
  de: deFlag,
  it: itFlag,
  fr: frFlag,
}

const SWITCH_LABELS: Record<Language, TranslationKey> = {
  en: 'languageSwitchToEnglish',
  es: 'languageSwitchToSpanish',
  de: 'languageSwitchToGerman',
  it: 'languageSwitchToItalian',
  fr: 'languageSwitchToFrench',
}

export default function LanguageSwitcher({ currentLanguage }: Props) {
  const router = useRouter()

  const handleChange = (language: Language) => {
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${language}; path=/; max-age=31536000`
    router.refresh()
  }

  const t = TRANSLATIONS[currentLanguage] as Record<TranslationKey, string>

  return (
    <div className="inline-flex rounded-full border border-slate-300 bg-white p-1 shadow-sm">
      {SUPPORTED_LANGUAGES.map(lang => (
        <button
          key={lang}
          type="button"
          onClick={() => handleChange(lang)}
          aria-label={t[SWITCH_LABELS[lang]]}
          title={t[SWITCH_LABELS[lang]]}
          className={`px-3 py-1.5 rounded-full transition-colors ${
            lang === currentLanguage
              ? 'bg-slate-900 ring-2 ring-slate-900 ring-offset-1'
              : 'hover:bg-slate-100'
          }`}
        >
          <Image
            src={FLAGS[lang].src}
            alt={t[SWITCH_LABELS[lang]]}
            width={20}
            height={20}
            className="rounded-full"
          />
        </button>
      ))}
    </div>
  )
}
