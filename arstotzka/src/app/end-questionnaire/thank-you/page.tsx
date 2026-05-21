import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { computeUserScore, computeLeaderboard } from '@/lib/scoring'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'
import ResultsView from './ResultsView'

export const dynamic = 'force-dynamic'

export default async function EndQuestionnaireThankYouPage() {
  const cookieStore = cookies()
  const authUserId = cookieStore.get('auth_user_id')?.value
  const language = getLanguageFromCookie(cookieStore.get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language] as unknown as Record<keyof typeof TRANSLATIONS['en'], string>

  if (!authUserId) redirect('/')

  const user = await prisma.user.findUnique({
    where: { id: authUserId }
  })

  if (!user) redirect('/')

  const score = await computeUserScore(authUserId)
  if (!score) redirect('/dashboard')

  const leaderboard = await computeLeaderboard()
  const position = leaderboard.findIndex(s => s.userId === authUserId) + 1

  return <ResultsView score={score} position={position} translations={t} />
}
