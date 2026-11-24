import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import logoImg from '@/assets/logo.png'
import prisma from '@/lib/prisma'
import DashboardClient from './components/DashboardClient'
import LogoutButton from './components/LogoutButton'
import TutorialButton from './components/TutorialButton'
import { getExperimentData } from './actions'
import { TRANSLATIONS, normalizeLanguage } from '@/lib/i18n'

export default async function DashboardPage({ searchParams }: { searchParams: { baselineVideo?: string; tutorial?: string } }) {
  const showBaselineVideo = searchParams.baselineVideo === '1'
  const showTutorialOnStart = searchParams.tutorial === '1'
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value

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

  const language = normalizeLanguage(user.language)
  const t = TRANSLATIONS[language]

  // Load experiment data for the client
  const { dossiers, session, allSessions, awaitingNasaTlxDossierIds, currentCaseLapsTotalMs, currentCaseLapCount, currentCaseMarkEvents } = await getExperimentData(language)

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 flex flex-col">
      {/* Topbar */}
      <header className="bg-white border-b border-slate-200 shadow-sm px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Image src={logoImg} alt="Arstotzka Logo" className="h-12 w-auto" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{t.dashboardTitle}</h1>
            <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">{t.dashboardSubtitle}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <TutorialButton />
          {/* <ResetProgressButton language={language} /> */}
          
          <div className="flex items-center gap-4 border-l border-slate-200 pl-6">
            <span className="text-sm font-medium text-slate-600">{t.dashboardUser}: <span className="text-slate-900">{user.username}</span></span>
            <LogoutButton label={t.dashboardLogout} />
          </div>
        </div>
      </header>

      {/* Main Content Layout managed by Client Component for interactivity */}
      <DashboardClient 
        initialDossiers={dossiers} 
        initialSession={session} 
        initialSessions={allSessions}
        awaitingNasaTlxDossierIds={awaitingNasaTlxDossierIds}
        initialCurrentCaseLapsTotalMs={currentCaseLapsTotalMs}
        initialCurrentCaseLapCount={currentCaseLapCount}
        initialCurrentCaseMarkEvents={currentCaseMarkEvents}
        language={language}
        authUserId={authUserId}
        showBaselineVideo={showBaselineVideo}
        showTutorialOnStart={showTutorialOnStart}
        experimentEndSaved={user.experimentFinishedAt !== null}
      />
      
    </div>
  )
}
