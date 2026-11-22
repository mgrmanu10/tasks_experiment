import type { RawVisibleField } from './dossier-localization'

/** Logical form of a rule: each triad is a conjunction, a disjunction and a negation. */
export type LogicalForm = 'CONJUNCTION' | 'DISJUNCTION' | 'NEGATION' | 'ATOMIC'

/**
 * How a breached rule is breached in a case: the note says nothing that makes it hold
 * (omission), or it says something against it (contradiction).
 */
export type BreachType = 'OMISSION' | 'CONTRADICTION'

/**
 * The sense in which an akin noise sentence lures (#60). One that suggests its rule is
 * breached (BREACH) brings a false alarm if the participant takes it for the rule's
 * evidence; one that suggests the rule holds (COMPLIANCE) brings it only if the
 * participant takes it for the evidence, dismisses it and stops looking.
 */
export type AkinLure = 'BREACH' | 'COMPLIANCE'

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
  /** The sense of the akin noise sentence of the Spanish note that points to each rule, by rule id. */
  akinLures: Record<string, AkinLure>
  /** The rule the akin sentence that suggests a breach points to, and its logical form. */
  akinBreachRuleId: string | undefined
  akinBreachRuleLogicalForm: LogicalForm | undefined
  /** The rule the akin sentence that suggests compliance points to, and its logical form. */
  akinComplianceRuleId: string | undefined
  akinComplianceRuleLogicalForm: LogicalForm | undefined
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
 * columns empty rather than failing. An akin sentence stored before #60 has no sense, so
 * it gives none either.
 */
export function caseItemProperties(stored: StoredCase): CaseItemProperties {
  const rules = parse<{ id: string; logicalForm?: LogicalForm }[]>(stored.rules, [])
  const logicalForms: Record<string, LogicalForm> = {}
  for (const r of Array.isArray(rules) ? rules : []) {
    if (r.logicalForm) logicalForms[r.id] = r.logicalForm
  }

  const fields = parse<RawVisibleField[]>(stored.visibleData, [])
  const akinLures: Record<string, AkinLure> = {}
  for (const s of (Array.isArray(fields) ? fields : []).flatMap(f => f.sentences_es ?? [])) {
    if (s.noiseType === 'AKIN' && s.akinRule && (s.akinLure === 'BREACH' || s.akinLure === 'COMPLIANCE')) {
      akinLures[s.akinRule] = s.akinLure
    }
  }
  const ruleLuring = (lure: AkinLure) => Object.keys(akinLures).find(id => akinLures[id] === lure)
  const akinBreachRuleId = ruleLuring('BREACH')
  const akinComplianceRuleId = ruleLuring('COMPLIANCE')

  return {
    logicalForms,
    breachTypes: parse<Record<string, BreachType>>(stored.breachTypes, {}),
    akinLures,
    akinBreachRuleId,
    akinBreachRuleLogicalForm: akinBreachRuleId ? logicalForms[akinBreachRuleId] : undefined,
    akinComplianceRuleId,
    akinComplianceRuleLogicalForm: akinComplianceRuleId ? logicalForms[akinComplianceRuleId] : undefined
  }
}
