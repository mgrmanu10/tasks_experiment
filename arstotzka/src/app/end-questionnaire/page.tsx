import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'
import EndQuestionnaireClient from './components/EndQuestionnaireClient'

export default async function EndQuestionnairePage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value
  const language = getLanguageFromCookie(cookieStore.get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]

  if (!authUserId) {
    redirect('/')
  }

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    include: { baselineQuestionnaire: true, endQuestionnaire: true }
  })

  if (!user) {
    redirect('/')
  }

  if (!user.baselineQuestionnaire) {
    redirect('/questionnaire')
  }

  if (user.endQuestionnaire) {
    redirect('/end-questionnaire/thank-you')
  }

  return (
    <EndQuestionnaireClient
      language={language}
      participantId={user.username}
      labels={t as unknown as Record<keyof typeof TRANSLATIONS['en'], string>}
    />
  )
}
