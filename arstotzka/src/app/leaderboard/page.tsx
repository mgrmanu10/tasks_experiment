import Link from 'next/link'
import { cookies } from 'next/headers'
import { computeLeaderboard } from '@/lib/scoring'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'
import LeaderboardTable from './LeaderboardTable'

export const dynamic = 'force-dynamic'

export default async function LeaderboardPage() {
  const language = getLanguageFromCookie(cookies().get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]
  const scores = await computeLeaderboard()
  const currentUserId = cookies().get('auth_user_id')?.value ?? null

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-sm text-slate-600 underline hover:text-slate-900 transition-colors">
          ← {t.leaderboardBackButton}
        </Link>
        <LeaderboardTable
          scores={scores}
          currentUserId={currentUserId}
          translations={t as unknown as Record<keyof typeof TRANSLATIONS['en'], string>}
        />
      </div>
    </main>
  )
}
