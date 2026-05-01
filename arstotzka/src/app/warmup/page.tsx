import { cookies } from 'next/headers'
import { DEFAULT_LANGUAGE, TRANSLATIONS, type Language } from '@/lib/i18n'
import prisma from '@/lib/prisma'
import { getWarmupDossiers } from './data'
import WarmupClient from './components/WarmupClient'

export default async function WarmupPage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value

  let language: Language = DEFAULT_LANGUAGE
  if (authUserId) {
    const user = await prisma.user.findUnique({ where: { id: authUserId }, select: { language: true } })
    language = (user?.language === 'es' ? 'es' : 'en') as Language
  }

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
