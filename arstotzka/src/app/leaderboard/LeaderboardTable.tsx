'use client'

import { useEffect, useRef } from 'react'
import type { UserScore } from '@/lib/scoring'
import type { TRANSLATIONS } from '@/lib/i18n'
import { formatMinutesSeconds, formatRulesWithShare } from '@/lib/score-format'

type Translations = Record<keyof typeof TRANSLATIONS['en'], string>

/**
 * The leaderboard, in the order of rankUserScores (ADR 0005): the most correct rules
 * first and, on a tie, the least time on the cases.
 */
export default function LeaderboardTable({
  scores,
  currentUserId,
  translations: t
}: {
  scores: UserScore[]
  currentUserId: string | null
  translations: Translations
}) {
  const myRowRef = useRef<HTMLTableRowElement | null>(null)

  useEffect(() => {
    if (myRowRef.current) {
      myRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [])

  return (
    <section className="mt-4">
      <h1 className="text-2xl font-semibold text-slate-900">{t.leaderboardTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">{t.leaderboardExplanation}</p>

      {scores.length === 0 ? (
        <p className="mt-8 text-slate-500">{t.leaderboardEmpty}</p>
      ) : (
        <table className="mt-6 w-full border-collapse bg-white shadow-sm rounded-md overflow-hidden">
          <thead className="bg-slate-100 text-left text-sm text-slate-700">
            <tr>
              <th className="px-4 py-2">{t.leaderboardColumnRank}</th>
              <th className="px-4 py-2">{t.leaderboardColumnParticipant}</th>
              <th className="px-4 py-2 font-semibold">{t.leaderboardColumnCorrectRules}</th>
              <th className="px-4 py-2">{t.leaderboardColumnTotalTime}</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((s, i) => {
              const isMe = s.userId === currentUserId
              return (
                <tr
                  key={s.userId}
                  ref={isMe ? myRowRef : undefined}
                  className={
                    'border-t text-sm ' +
                    (isMe ? 'bg-amber-100 font-medium' : 'bg-white')
                  }
                >
                  <td className="px-4 py-2">{i + 1}</td>
                  <td className="px-4 py-2">{s.username}</td>
                  <td className="px-4 py-2 font-semibold">{formatRulesWithShare(t.resultsRulesOf, s.totalCorrectRules, s.totalRules)}</td>
                  <td className="px-4 py-2 font-mono">{formatMinutesSeconds(s.totalTimeMs)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
