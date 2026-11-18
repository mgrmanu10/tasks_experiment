import type { RawVisibleField } from './dossier-localization'

/** Logical form of a rule: each triad is a conjunction, a disjunction and a negation. */
export type LogicalForm = 'CONJUNCTION' | 'DISJUNCTION' | 'NEGATION' | 'ATOMIC'

/**
 * How a breached rule is breached in a case: the note says nothing that makes it hold
 * (omission), or it says something against it (contradiction).
 */
export type BreachType = 'OMISSION' | 'CONTRADICTION'

/** A case as the database stores it: the rules of its dossier, its note and its breach types, as JSON text. */
export type StoredCase = {
  rules: string
  visibleData: string
  breachTypes: string | null
}

export type CaseItemProperties = {
  /** Logical form of each rule of the dossier, by rule id. */
  logicalForms: Record<string, LogicalForm>
  /** Breach type of each rule the case breaches, by rule id. */
  breachTypes: Record<string, BreachType>
  /** The rule the akin noise sentence of the Spanish note points to. */
  akinRuleId: string | undefined
  akinRuleLogicalForm: LogicalForm | undefined
}

const parse = <T>(json: string | null, fallback: T): T => {
  if (!json) return fallback
  try {
    return (JSON.parse(json) as T) ?? fallback
  } catch {
    return fallback
  }
}

/**
 * The properties of each item of a case, for the analysis (#49). Material stored
 * without them (older seeds, the baseline dossier) gives none: the export leaves the
 * columns empty rather than failing.
 */
export function caseItemProperties(stored: StoredCase): CaseItemProperties {
  const rules = parse<{ id: string; logicalForm?: LogicalForm }[]>(stored.rules, [])
  const logicalForms: Record<string, LogicalForm> = {}
  for (const r of Array.isArray(rules) ? rules : []) {
    if (r.logicalForm) logicalForms[r.id] = r.logicalForm
  }

  const fields = parse<RawVisibleField[]>(stored.visibleData, [])
  const akin = (Array.isArray(fields) ? fields : [])
    .flatMap(f => f.sentences_es ?? [])
    .find(s => s.noiseType === 'AKIN')
  const akinRuleId = akin?.akinRule

  return {
    logicalForms,
    breachTypes: parse<Record<string, BreachType>>(stored.breachTypes, {}),
    akinRuleId,
    akinRuleLogicalForm: akinRuleId ? logicalForms[akinRuleId] : undefined
  }
}
