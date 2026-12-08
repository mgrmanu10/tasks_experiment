/**
 * How the two figures of a result are written (ADR 0005): the rules judged correctly and
 * the time on the cases. The results screens, the leaderboard and the PDF all write
 * them this way, so they read the same. No imports: the leaderboard is a client component.
 */

/**
 * A time in milliseconds as minutes and seconds, to the nearest second: 127440 is "2:07".
 * Rounding, not truncating: cut down, the 12 dossiers of a participant added up to 9 s
 * less than their total, which was cut only once.
 */
export function formatMinutesSeconds(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/** A time in milliseconds as seconds with one decimal, as the PDF gives each case: 41480 is "41.5s". */
export function formatSecondsOneDecimal(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`
}

/** The rules judged correctly out of the rules, in the words of `template`: "{correct} of {total}" gives "7 of 9". */
export function formatRulesOf(template: string, correct: number, total: number): string {
  return template.replace('{correct}', String(correct)).replace('{total}', String(total))
}

/** The same with their share, as a total is written: "{correct} of {total}" gives "140 of 162 (86.4%)". */
export function formatRulesWithShare(template: string, correct: number, total: number): string {
  const share = total > 0 ? correct / total : 0
  return `${formatRulesOf(template, correct, total)} (${(share * 100).toFixed(1)}%)`
}
