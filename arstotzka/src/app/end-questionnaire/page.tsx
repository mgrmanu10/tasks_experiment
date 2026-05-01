import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { TRANSLATIONS } from '@/lib/i18n'
import EndQuestionnaireClient from './components/EndQuestionnaireClient'

export default async function EndQuestionnairePage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value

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

  const language = (user.language === 'es' ? 'es' : 'en') as 'en' | 'es'
  const t = TRANSLATIONS[language]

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
