import { cookies } from 'next/headers'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'
import { getWarmupDossiers } from './data'
import WarmupClient from './components/WarmupClient'

export default function WarmupPage() {
  const language = getLanguageFromCookie(cookies().get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]
  const dossiers = getWarmupDossiers(language)

  return (
    <WarmupClient
      language={language}
      labels={t as unknown as Record<keyof typeof TRANSLATIONS['en'], string>}
      dossiers={dossiers}
    />
  )
}
