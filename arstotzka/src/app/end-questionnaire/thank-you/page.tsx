import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { logoutUser } from '@/app/actions'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'

export default async function EndQuestionnaireThankYouPage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value
  const language = getLanguageFromCookie(cookieStore.get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]

  if (!authUserId) {
    redirect('/')
  }

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    include: { endQuestionnaire: true }
  })

  if (!user) {
    redirect('/')
  }

  if (!user.endQuestionnaire) {
    redirect('/end-questionnaire')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{t.endThankYouTitle}</h1>
        <p className="text-sm text-slate-600 mt-3">{t.endThankYouBody}</p>

        <form action={logoutUser} className="mt-8">
          <button
            type="submit"
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-medium py-3 rounded-md transition-colors"
          >
            {t.endThankYouLogout}
          </button>
        </form>
      </div>
    </div>
  )
}
