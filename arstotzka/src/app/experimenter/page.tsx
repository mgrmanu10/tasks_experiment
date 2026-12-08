import Link from 'next/link'
import { cookies } from 'next/headers'
import { EXPERIMENTER_COOKIE, configuredPassword, isValidSessionToken } from '@/lib/experimenter-auth'
import { loginExperimenter, logoutExperimenter, setParticipantVersion } from './actions'
import { loadExperimenterPanel, type ParticipantRow } from './data'
import type { CompletenessGap, Count } from './completeness'

export const dynamic = 'force-dynamic'

/**
 * Experimenter panel: participants, the completeness of their data and the table of
 * code names. Researcher-facing, so in English like the PDF report and the exports.
 */
export default async function ExperimenterPage({ searchParams }: { searchParams: { error?: string; versionError?: string } }) {
  const password = configuredPassword()
  const token = cookies().get(EXPERIMENTER_COOKIE)?.value
  if (!isValidSessionToken(token, password, Date.now())) {
    return <Login configured={Boolean(password)} wrongPassword={searchParams.error === '1'} />
  }

  const { participants, nextSignupVersion, codeNames } = await loadExperimenterPanel()
  const perVersion = (v: 'A' | 'B') => participants.filter(p => p.version === v).length

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 font-sans text-slate-800">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-sm text-slate-600 underline hover:text-slate-900">← Home</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Experimenter panel</h1>
            <p className="mt-1 text-sm text-slate-500">
              {participants.length} participants · version A: {perVersion('A')} · version B: {perVersion('B')}
            </p>
            <p className="mt-1 text-sm text-slate-700">
              Next signup: <span className="font-semibold text-slate-900">version {nextSignupVersion}</span>
              <span className="text-slate-500"> · pass it to messages.py</span>
            </p>
          </div>
          <form action={logoutExperimenter}>
            <button type="submit" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100">
              Log out
            </button>
          </form>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-slate-700">Participants</h2>
          <p className="border-b border-slate-200 px-4 py-2 text-xs text-slate-500">
            Versions alternate A and B by order of signup. Until a participant starts their first experimental
            dossier, their version can be set here: to undo the shift a test signup leaves, or to give a
            replacement the version of the participant excluded.
            {searchParams.versionError === '1' && <span className="ml-1 font-medium text-red-700">That version could not be set: the participant has already started.</span>}
          </p>
          {participants.length === 0
            ? <p className="px-4 py-6 text-sm text-slate-500">No participant has signed up yet.</p>
            : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-2">Participant</th>
                      <th className="px-4 py-2">Signed up (UTC)</th>
                      <th className="px-4 py-2">Version</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2">NASA-TLX</th>
                      <th className="px-4 py-2">Ratings</th>
                      <th className="px-4 py-2">Verdicts</th>
                      <th className="px-4 py-2">Missing</th>
                      <th className="px-4 py-2">Export</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participants.map(p => <ParticipantLine key={p.username} participant={p} />)}
                  </tbody>
                </table>
              </div>
            )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-slate-700">Code names</h2>
          <p className="px-4 pt-3 text-sm text-slate-500">
            A code name identifies a dossier, not a condition. Whether the participant meets it with
            interruptions depends on their version (ADR 0003): version A is interrupted in case set 2,
            version B in case set 1.
          </p>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2">Code name</th>
                  <th className="px-4 py-2">Call</th>
                  <th className="px-4 py-2">Difficulty</th>
                  <th className="px-4 py-2">Case set</th>
                  <th className="px-4 py-2">Interrupted in</th>
                  <th className="px-4 py-2">Internal key</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {codeNames.map(row => (
                  <tr key={row.dossierKey}>
                    <td className="px-4 py-2 font-medium text-slate-900">{row.codeName}</td>
                    <td className="px-4 py-2">{row.callLabel}</td>
                    <td className="px-4 py-2">{row.difficultyLabel} ({row.rulesCount} rules)</td>
                    <td className="px-4 py-2">{row.caseSet}</td>
                    <td className="px-4 py-2">version {row.interruptedIn}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-500">{row.dossierKey}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}

function Login({ configured, wrongPassword }: { configured: boolean; wrongPassword: boolean }) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16 font-sans text-slate-800">
      <div className="mx-auto max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link href="/" className="text-sm text-slate-600 underline hover:text-slate-900">← Home</Link>
        <h1 className="mt-3 text-xl font-semibold text-slate-900">Experimenter panel</h1>
        {configured
          ? (
            <form action={loginExperimenter} className="mt-4 space-y-4">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                autoFocus
                className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {wrongPassword && <p role="alert" className="text-sm text-red-700">Wrong password.</p>}
              <button type="submit" className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800">
                Enter
              </button>
            </form>
          )
          : (
            <p role="alert" className="mt-4 text-sm text-amber-800">
              The panel is closed: set EXPERIMENTER_PASSWORD in the server environment (.env) and restart the app.
            </p>
          )}
      </div>
    </main>
  )
}

const formatUtc = (date: Date) => date.toISOString().slice(0, 16).replace('T', ' ')

function CountCell({ count }: { count: Count }) {
  const full = count.done === count.total
  return (
    <td className={`px-4 py-2 font-mono ${full ? 'text-emerald-700' : 'text-amber-700 font-semibold'}`}>
      {count.done}/{count.total}
    </td>
  )
}

const GAP_LABELS: Record<CompletenessGap['kind'], string> = {
  NASA_TLX: 'NASA-TLX',
  RATING: 'rating',
  VERDICT: 'verdict'
}

/** The gaps of a participant, dossier by dossier: what each dossier and each of its cases lacks. */
function groupGaps(gaps: CompletenessGap[]) {
  const dossiers = new Map<string, { dossierName: string; dossierKey: string; lines: Map<string, string[]> }>()
  for (const gap of gaps) {
    const dossier = dossiers.get(gap.dossierKey)
      ?? { dossierName: gap.dossierName, dossierKey: gap.dossierKey, lines: new Map<string, string[]>() }
    dossiers.set(gap.dossierKey, dossier)
    const where = gap.caseNumber ? `case ${gap.caseNumber}` : 'dossier'
    dossier.lines.set(where, [...(dossier.lines.get(where) ?? []), GAP_LABELS[gap.kind]])
  }
  return [...dossiers.values()]
}

/** The version, with a form to set it while no experimental dossier is started. */
function VersionCell({ participant: p }: { participant: ParticipantRow }) {
  if (!p.versionEditable) return <td className="px-4 py-2">{p.version}</td>
  return (
    <td className="px-4 py-2">
      <form action={setParticipantVersion} className="flex items-center gap-1">
        <input type="hidden" name="username" value={p.username} />
        <select name="version" defaultValue={p.version} className="rounded border border-slate-300 px-1 py-0.5 text-sm">
          <option value="A">A</option>
          <option value="B">B</option>
        </select>
        <button type="submit" className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium hover:bg-slate-100">Set</button>
      </form>
    </td>
  )
}

function ParticipantLine({ participant: p }: { participant: ParticipantRow }) {
  const { completeness } = p
  return (
    <tr className="align-top">
      <td className="px-4 py-2 font-medium text-slate-900">{p.username}</td>
      <td className="px-4 py-2 whitespace-nowrap">{formatUtc(p.signedUpAt)}</td>
      <VersionCell participant={p} />
      <td className="px-4 py-2 whitespace-nowrap">
        {p.finishedAt
          ? <span className="text-emerald-700">Finished {formatUtc(p.finishedAt)}</span>
          : <span className="text-amber-700">In progress{p.hasBaseline ? '' : ' (no baseline yet)'}</span>}
      </td>
      <CountCell count={completeness.nasaTlx} />
      <CountCell count={completeness.ratings} />
      <CountCell count={completeness.verdicts} />
      <td className="px-4 py-2">
        {completeness.complete
          ? <span className="text-slate-400">nothing</span>
          : (
            <details>
              <summary className="cursor-pointer text-amber-800">{completeness.gaps.length} items</summary>
              <ul className="mt-2 space-y-2 text-xs">
                {groupGaps(completeness.gaps).map(d => (
                  <li key={d.dossierKey}>
                    <span className="font-medium text-slate-900">{d.dossierName}</span>
                    <ul className="ml-3 list-disc pl-3 text-slate-600">
                      {[...d.lines.entries()].map(([where, kinds]) => (
                        <li key={where}>{where}: {kinds.join(', ')}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </details>
          )}
      </td>
      <td className="px-4 py-2 whitespace-nowrap">
        <Downloads participant={p} />
      </td>
    </tr>
  )
}

/**
 * CSV, PDF and ZIP of a participant. Each download regenerates the export from the
 * database and rewrites the participant's folder; an unfinished participant's goes to
 * a separate partial folder.
 */
function Downloads({ participant: p }: { participant: ParticipantRow }) {
  if (!p.hasBaseline) return <span className="text-slate-400">nothing yet</span>
  const href = (file: 'csv' | 'pdf' | 'zip') =>
    `/experimenter/download?participant=${encodeURIComponent(p.username)}&file=${file}`
  return (
    <div className="flex items-center gap-2">
      {(['csv', 'pdf', 'zip'] as const).map(file => (
        <a
          key={file}
          href={href(file)}
          download
          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium uppercase hover:bg-slate-100"
        >
          {file}
        </a>
      ))}
      {!p.finishedAt && <span className="text-xs text-amber-700">partial</span>}
    </div>
  )
}
