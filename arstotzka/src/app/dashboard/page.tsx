import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import logoImg from '@/assets/logo.png'
import prisma from '@/lib/prisma'
import { logoutUser } from '@/app/actions'
import DashboardClient from './components/DashboardClient'
import { getExperimentData } from './actions'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'

export default async function DashboardPage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value
  const language = getLanguageFromCookie(cookieStore.get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]

  if (!authUserId) {
    redirect('/')
  }

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    include: { baselineQuestionnaire: true }
  })

  if (!user) {
    redirect('/')
  }

  if (!user.baselineQuestionnaire) {
    redirect('/questionnaire')
  }

  // Load experiment data for the client
  const { dossiers, session, allSessions } = await getExperimentData()

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 flex flex-col">
      {/* Topbar */}
      <header className="bg-white border-b border-slate-200 shadow-sm px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <Image src={logoImg} alt="Arstotzka Logo" className="h-10 w-auto mr-4" priority />
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">{t.dashboardTitle}</h1>
          <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">{t.dashboardSubtitle}</p>
        </div>
        
        <div className="flex items-center gap-6">
          {/* <ResetProgressButton language={language} /> */}
          
          <div className="flex items-center gap-4 border-l border-slate-200 pl-6">
            <span className="text-sm font-medium text-slate-600">{t.dashboardUser}: <span className="text-slate-900">{user.username}</span></span>
            <form action={logoutUser}>
              <button type="submit" className="text-sm text-slate-500 hover:text-red-600 transition-colors font-medium">
                {t.dashboardLogout}
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content Layout managed by Client Component for interactivity */}
      <DashboardClient 
        initialDossiers={dossiers} 
        initialSession={session} 
        initialSessions={allSessions}
        language={language}
        authUserId={authUserId}
      />
      
    </div>
  )
}
