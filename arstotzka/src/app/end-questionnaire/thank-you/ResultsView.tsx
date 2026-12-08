import Link from 'next/link'
import { logoutUser } from '@/app/actions'
import type { UserScore } from '@/lib/scoring'
import type { TRANSLATIONS } from '@/lib/i18n'
import { formatMinutesSeconds, formatRulesOf, formatRulesWithShare } from '@/lib/score-format'

type Translations = Record<keyof typeof TRANSLATIONS['en'], string>

/**
 * The results of a participant who finished (ADR 0005): for each dossier, the rules
 * judged correctly and the time on its cases; below, the same two figures over the
 * experimental dossiers, and the position on the leaderboard.
 */
export default function ResultsView({
  score,
  position,
  translations: t
}: {
  score: UserScore
  position: number
  translations: Translations
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header>
          <h1 className="text-3xl font-semibold text-slate-900">{t.resultsTitle}</h1>
          <p className="mt-2 text-slate-600">{t.resultsThanks}</p>
        </header>

        <section>
          <h2 className="text-lg font-semibold text-slate-800">{t.resultsBreakdownTitle}</h2>
          <table className="mt-4 w-full border-collapse bg-white shadow-sm rounded-md overflow-hidden">
            <thead className="bg-slate-100 text-left text-sm text-slate-700">
              <tr>
                <th className="px-4 py-2">{t.resultsColumnDossier}</th>
                <th className="px-4 py-2">{t.resultsColumnCorrectRules}</th>
                <th className="px-4 py-2">{t.resultsColumnTime}</th>
              </tr>
            </thead>
            <tbody>
              {score.perDossier.map(d => (
                <tr key={d.dossierId} className="border-t text-sm">
                  <td className="px-4 py-2">{d.dossierName}</td>
                  <td className="px-4 py-2">{formatRulesOf(t.resultsRulesOf, d.correctRules, d.totalRules)}</td>
                  <td className="px-4 py-2 font-mono">{formatMinutesSeconds(d.timeMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-md bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">{t.resultsTotalLabel}</h2>
          <dl className="mt-3 space-y-1 text-slate-700">
            <div className="flex justify-between">
              <dt>{t.resultsColumnCorrectRules}</dt>
              <dd className="font-mono font-semibold">
                {formatRulesWithShare(t.resultsRulesOf, score.totalCorrectRules, score.totalRules)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>{t.leaderboardColumnTotalTime}</dt>
              <dd className="font-mono">{formatMinutesSeconds(score.totalTimeMs)}</dd>
            </div>
          </dl>
          {position > 0 && (
            <p className="mt-3 text-slate-600">
              {t.resultsPositionLabel.replace('{n}', String(position))}
            </p>
          )}
        </section>

        <section className="flex items-center gap-4">
          <Link
            href="/leaderboard"
            className="rounded-md bg-slate-900 px-4 py-2 text-white text-sm hover:bg-slate-800 transition-colors"
          >
            {t.resultsLeaderboardCta}
          </Link>
          <form action={logoutUser}>
            <button type="submit" className="text-sm text-slate-600 underline hover:text-slate-900 transition-colors">
              {t.endThankYouLogout}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
