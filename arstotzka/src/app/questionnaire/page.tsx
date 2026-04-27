import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { submitQuestionnaire } from '@/app/actions'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'

export default async function QuestionnairePage() {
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

        <form action={submitQuestionnaire} className="px-8 py-6 space-y-8">
          
          {/* Header Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 p-4 rounded-md border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.questionnaireDate}</label>
              <div className="text-sm font-medium text-slate-900">{currentDate}</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.questionnaireTime}</label>
              <div className="text-sm font-medium text-slate-900">{currentTime}</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{t.questionnaireParticipant}</label>
              <div className="text-sm font-medium text-slate-900">{user.username}</div>
            </div>
          </div>

          {/* Demographics & Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="age" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireAge}</label>
              <input type="number" id="age" name="age" required min="18" max="100" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireGender}</label>
              <input type="text" id="gender" name="gender" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="study" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireStudy}</label>
              <input type="text" id="study" name="study" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="work" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireWork}</label>
              <input type="text" id="work" name="work" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-4">{t.questionnaireHabits}</h2>
            <div className="space-y-6">
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireComputerUse}</label>
                <select name="computerUse" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                  <option value="">{t.questionnaireComputerPlaceholder}</option>
                  <option value="Rarely">{t.questionnaireRarely}</option>
                  <option value="Occasionally">{t.questionnaireOccasionally}</option>
                  <option value="Sometimes">{t.questionnaireSometimes}</option>
                  <option value="Frequently">{t.questionnaireFrequently}</option>
                  <option value="Usually">{t.questionnaireUsually}</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHand}</label>
                  <select name="dominantHand" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                    <option value="">{t.questionnaireComputerPlaceholder}</option>
                    <option value="Right">{t.questionnaireRight}</option>
                    <option value="Left">{t.questionnaireLeft}</option>
                    <option value="Ambidextrous">{t.questionnaireAmbidextrous}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireGlasses}</label>
                  <select name="wearGlasses" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                    <option value="">{t.questionnaireComputerPlaceholder}</option>
                    <option value="Yes">{t.questionnaireYes}</option>
                    <option value="No">{t.questionnaireNo}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireDrowsiness}</label>
                <select name="drowsiness" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                  <option value="">{t.questionnaireComputerPlaceholder}</option>
                  <option value="Not Drowsy">{t.questionnaireNotDrowsy}</option>
                  <option value="Slightly Drowsy">{t.questionnaireSlightlyDrowsy}</option>
                  <option value="Moderately Drowsy">{t.questionnaireModeratelyDrowsy}</option>
                  <option value="Significantly Drowsy">{t.questionnaireSignificantlyDrowsy}</option>
                  <option value="Extremely Drowsy">{t.questionnaireExtremelyDrowsy}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHunger}</label>
                <select name="hunger" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
                  <option value="">{t.questionnaireComputerPlaceholder}</option>
                  <option value="Not Hungry">{t.questionnaireNotHungry}</option>
                  <option value="Slightly Hungry">{t.questionnaireSlightlyHungry}</option>
                  <option value="Moderately Hungry">{t.questionnaireModeratelyHungry}</option>
                  <option value="Significantly Hungry">{t.questionnaireSignificantlyHungry}</option>
                  <option value="Extremely Hungry">{t.questionnaireExtremelyHungry}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h2 className="text-lg font-medium text-slate-900 mb-4">{t.questionnaireActivityTitle}</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">{t.questionnaireActivity}</th>
                    <th className="px-2 py-3 font-medium text-center">{t.questionnaireIntervalLess15}</th>
                    <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval15To30}</th>
                    <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval30To60}</th>
                    <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval1To2}</th>
                    <th className="px-2 py-3 font-medium text-center">{t.questionnaireInterval2To3}</th>
                    <th className="px-2 py-3 font-medium text-center">{t.questionnaireIntervalMore3}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    { id: 'timeSinceSmoke', label: t.questionnaireActivitySmoke },
                    { id: 'timeSinceCaffeine', label: t.questionnaireActivityCaffeine },
                    { id: 'timeSinceAlcohol', label: t.questionnaireActivityAlcohol },
                    { id: 'timeSinceActivity', label: t.questionnaireActivityExercise },
                    { id: 'timeSinceStress', label: t.questionnaireActivityStress },
                  ].map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-4 font-medium text-slate-900">{item.label}</td>
                        {[t.questionnaireIntervalLess15, t.questionnaireInterval15To30, t.questionnaireInterval30To60, t.questionnaireInterval1To2, t.questionnaireInterval2To3, t.questionnaireIntervalMore3].map((val) => (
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
            <h2 className="text-lg font-medium text-slate-900 mb-4">{t.questionnaireMedTitle}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHeartDisease}</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2"><input type="radio" name="heartDisease" value="Yes" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireYes}</label>
                  <label className="flex items-center gap-2"><input type="radio" name="heartDisease" value="No" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireNo}</label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t.questionnaireHeartMedicine}</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2"><input type="radio" name="heartMedicine" value="Yes" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireYes}</label>
                  <label className="flex items-center gap-2"><input type="radio" name="heartMedicine" value="No" required className="text-blue-600 focus:ring-blue-500" /> {t.questionnaireNo}</label>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6">
            <button
              type="submit"
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
            >
              {t.questionnaireSave}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
