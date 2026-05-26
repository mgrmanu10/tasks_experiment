import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { submitQuestionnaire } from '@/app/actions'
import { TRANSLATIONS, normalizeLanguage, type TranslationKey, type Language } from '@/lib/i18n'
import QuestionnaireForm from './QuestionnaireForm'

export default async function QuestionnairePage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value

  if (!authUserId) {
    redirect('/')
  }

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    select: { language: true, baselineQuestionnaire: true, username: true }
  })

  if (!user) {
    redirect('/')
  }

  const language = normalizeLanguage(user.language)
  const t = TRANSLATIONS[language] as Record<TranslationKey, string>

  if (user.baselineQuestionnaire) {
    redirect('/dashboard') // Already filled
  }

  const currentDate = new Date().toLocaleDateString()
  const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-slate-200">
        
        <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 rounded-t-lg">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t.questionnaireTitle}</h1>
          <p className="text-sm text-slate-500 mt-2">{t.questionnaireIntro}</p>
        </div>

        <QuestionnaireForm action={submitQuestionnaire} t={t} currentDate={currentDate} currentTime={currentTime} username={user.username} />
      </div>
    </div>
  )
}
