/**
 * Deterministic shuffling helpers.
 *
 * Used to randomise the order of the rules panel per (participant, case) so that
 * participants cannot build a positional mapping between the rules panel and the
 * order in which the evidence appears in the case text.
 *
 * The seed MUST be derived from stable identifiers (never Math.random): a
 * participant leaves and resumes a case during interleaved blocks, and the panel
 * has to come back in exactly the same order after a refresh or an interruption.
 */

/** FNV-1a: stable string -> positive 31-bit integer. */
export function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // Keep it strictly positive and inside the Lehmer modulus.
  return (h >>> 1) % 2147483646 + 1
}

/** Fisher-Yates driven by a Lehmer PRNG. Same shape as generate_dossiers.js. */
export function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const a = [...arr]
  let s = ((seed % 2147483646) + 2147483646) % 2147483646 + 1
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647
    const j = s % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
