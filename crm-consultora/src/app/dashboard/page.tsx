import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { logoutUser } from '@/app/actions'
import DashboardClient from './components/DashboardClient'
import ResetProgressButton from './components/ResetProgressButton'
import { getExperimentData } from './actions'

export default async function DashboardPage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value

  if (!authUserId) {
    redirect('/')
  }

  const user = await prisma.user.findUnique({
    where: { id: authUserId },
    include: { questionnaire: true }
  })

  if (!user) {
    redirect('/')
  }

  if (!user.questionnaire) {
    redirect('/questionnaire')
  }

  // Load experiment data for the client
  const { dossiers, reports, session, allSessions } = await getExperimentData()

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 flex flex-col">
      {/* Topbar */}
      <header className="bg-white border-b border-slate-200 shadow-sm px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">WellTrackr Experiment</h1>
          <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">University of Seville & University of St Gallen</p>
        </div>
        
        <div className="flex items-center gap-6">
          <ResetProgressButton />
          
          <div className="flex items-center gap-4 border-l border-slate-200 pl-6">
            <span className="text-sm font-medium text-slate-600">User: <span className="text-slate-900">{user.username}</span></span>
            <form action={logoutUser}>
              <button type="submit" className="text-sm text-slate-500 hover:text-red-600 transition-colors font-medium">
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content Layout managed by Client Component for interactivity */}
      <DashboardClient 
        initialDossiers={dossiers} 
        initialReports={reports}
        initialSession={session} 
        initialSessions={allSessions}
        userId={user.id} 
      />
      
    </div>
  )
}
