'use client'

import { useEffect, useRef } from 'react'
import type { UserScore } from '@/lib/scoring'
import type { TRANSLATIONS } from '@/lib/i18n'

type Translations = Record<keyof typeof TRANSLATIONS['en'], string>

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function formatAccuracy(a: number): string {
  return `${(a * 100).toFixed(1)}%`
}

function formatPerformance(p: number): string {
  return p.toFixed(4)
}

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
              <th className="px-4 py-2">{t.leaderboardColumnGlobalAccuracy}</th>
              <th className="px-4 py-2">{t.leaderboardColumnTotalTime}</th>
              <th className="px-4 py-2 font-semibold">{t.leaderboardColumnGlobalPerformance}</th>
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
                  <td className="px-4 py-2">{formatAccuracy(s.globalAccuracy)}</td>
                  <td className="px-4 py-2">{formatSeconds(s.totalTimeSeconds)}</td>
                  <td className="px-4 py-2 font-semibold">{formatPerformance(s.globalPerformance)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
