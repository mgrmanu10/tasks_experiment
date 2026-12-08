/**
 * How the seed (prisma/seed/seed.ts) writes the material of dossiers.json to the
 * database: the rules of a dossier, and the note, breach types and chain solutions of a
 * case, each one as JSON text.
 */
import type { ChainSolution } from './item-properties'

type MaterialCase = {
  caseNumber: string
  visibleData: unknown[]
  correctDecision: string
  failedRules?: string[]
  failedRule?: string | null
  breachTypes?: Record<string, string>
  /** The solution of each inherited value, by value id. */
  chainSolutions?: Record<string, ChainSolution>
}

type MaterialDossier = {
  name: string
  displayName?: string
  description: string
  orderIndex: number
  rules: unknown[]
}

export function storedDossier(d: MaterialDossier) {
  return {
    name: d.name,
    displayName: d.displayName || null,
    description: d.description,
    rules: JSON.stringify(d.rules),
    orderIndex: d.orderIndex,
    timeLimit: 180
  }
}

/** A case at `index` (from 0) of its dossier. A case without breach types or a chain stores null. */
export function storedCase(c: MaterialCase, index: number) {
  return {
    orderIndex: index + 1,
    caseNumber: c.caseNumber,
    visibleData: JSON.stringify(c.visibleData),
    correctDecision: c.correctDecision,
    failedRule: Array.isArray(c.failedRules)
      ? (c.failedRules.length > 0 ? c.failedRules.join(', ') : null)
      : c.failedRule ?? null,
    breachTypes: c.breachTypes ? JSON.stringify(c.breachTypes) : null,
    chainSolutions: c.chainSolutions ? JSON.stringify(c.chainSolutions) : null
  }
}
