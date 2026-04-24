import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { submitQuestionnaire } from '@/app/actions'

export default async function QuestionnairePage() {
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

  if (user.baselineQuestionnaire) {
    redirect('/dashboard') // Already filled
  }

  const currentDate = new Date().toLocaleDateString()
  const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-slate-200">
        
        <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 rounded-t-lg">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Baseline Questionnaire - Start</h1>
          <p className="text-sm text-slate-500 mt-2">Please complete this initial assessment before starting the dossier validation.</p>
        </div>

        <form action={submitQuestionnaire} className="px-8 py-6 space-y-8">
          
          {/* Header Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 p-4 rounded-md border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Date</label>
              <div className="text-sm font-medium text-slate-900">{currentDate}</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Time</label>
              <div className="text-sm font-medium text-slate-900">{currentTime}</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Nº Participant</label>
              <div className="text-sm font-medium text-slate-900">{user.username}</div>
            </div>
          </div>

          {/* Demographics & Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="age" className="block text-sm font-medium text-slate-700 mb-1">Age</label>
              <input type="number" id="age" name="age" required min="18" max="100" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
              <input type="text" id="gender" name="gender" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="study" className="block text-sm font-medium text-slate-700 mb-1">Study</label>
              <input type="text" id="study" name="study" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="work" className="block text-sm font-medium text-slate-700 mb-1">Current Work</label>
              <input type="text" id="work" name="work" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-4">Habits & State</h2>
            <div className="space-y-6">
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Use of the computer during daily work:</label>
                <select name="computerUse" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                  <option value="">Select an option</option>
                  <option value="Rarely">Rarely</option>
                  <option value="Occasionally">Occasionally</option>
                  <option value="Sometimes">Sometimes</option>
                  <option value="Frequently">Frequently</option>
                  <option value="Usually">Usually</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Which is your dominant hand?</label>
                  <select name="dominantHand" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                    <option value="">Select an option</option>
                    <option value="Right">Right</option>
                    <option value="Left">Left</option>
                    <option value="Ambidextrous">Ambidextrous</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Do you wear glasses during the experiment?</label>
                  <select name="wearGlasses" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                    <option value="">Select an option</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">How drowsy do you feel at the moment?</label>
                <select name="drowsiness" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                  <option value="">Select an option</option>
                  <option value="Not Drowsy">Not Drowsy</option>
                  <option value="Slightly Drowsy">Slightly Drowsy</option>
                  <option value="Moderately Drowsy">Moderately Drowsy</option>
                  <option value="Significantly Drowsy">Significantly Drowsy</option>
                  <option value="Extremely Drowsy">Extremely Drowsy</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">How hungry do you feel at the moment?</label>
                <select name="hunger" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                  <option value="">Select an option</option>
                  <option value="Not Hungry">Not Hungry</option>
                  <option value="Slightly Hungry">Slightly Hungry</option>
                  <option value="Moderately Hungry">Moderately Hungry</option>
                  <option value="Significantly Hungry">Significantly Hungry</option>
                  <option value="Extremely Hungry">Extremely Hungry</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-4">How long ago did you...</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">Activity</th>
                    <th className="px-2 py-3 font-medium text-center">&lt; 15 min</th>
                    <th className="px-2 py-3 font-medium text-center">15-30 min</th>
                    <th className="px-2 py-3 font-medium text-center">30-60 min</th>
                    <th className="px-2 py-3 font-medium text-center">1-2 hours</th>
                    <th className="px-2 py-3 font-medium text-center">2-3 hours</th>
                    <th className="px-2 py-3 font-medium text-center">&gt;3 hours / never</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    { id: 'timeSinceSmoke', label: '..smoke a cigarette?' },
                    { id: 'timeSinceCaffeine', label: '..drink coffee or something with caffeine?' },
                    { id: 'timeSinceAlcohol', label: '..drink alcohol?' },
                    { id: 'timeSinceActivity', label: '..be moderately/heavily physically active?' },
                    { id: 'timeSinceStress', label: '..experience stress?' },
                  ].map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-4 font-medium text-slate-900">{item.label}</td>
                      {['< 15 min', '15-30 min', '30-60 min', '1-2 hours', '2-3 hours', '>3 hours/never'].map((val) => (
                        <td key={val} className="px-2 py-4 text-center">
                          <input type="radio" name={item.id} value={val} required className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-4">Medical Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Do you have a heart disease?</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2"><input type="radio" name="heartDisease" value="Yes" required className="text-blue-600 focus:ring-blue-500" /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="heartDisease" value="No" required className="text-blue-600 focus:ring-blue-500" /> No</label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Do you take medicine that is of influence on your heart?</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2"><input type="radio" name="heartMedicine" value="Yes" required className="text-blue-600 focus:ring-blue-500" /> Yes</label>
                  <label className="flex items-center gap-2"><input type="radio" name="heartMedicine" value="No" required className="text-blue-600 focus:ring-blue-500" /> No</label>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6">
            <button
              type="submit"
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
            >
              Submit and Continue to Dossier
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
