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

/** The four types of inherited value (#92). */
export const INHERITED_VALUE_TYPES = ['QUANTITY', 'CATEGORY', 'IDENTITY', 'DATE_OR_PERIOD'] as const
export type InheritedValueType = typeof INHERITED_VALUE_TYPES[number]

/**
 * The link of a rule in the chain of its call, as the material declares it: its position,
 * the inherited value it produces and the inherited values it uses, by value id.
 */
export type RuleChainLink = {
  chainPosition?: number
  produces?: { id: string; name: string; type: InheritedValueType }
  uses?: string[]
}

/** Whether a rule declares a link in a chain. The warmup and the material before the chained rules declare none. */
export const declaresChainLink = (rule: RuleChainLink): boolean =>
  rule.chainPosition !== undefined || !!rule.produces || !!rule.uses

/** A rule of a dossier as the material stores it, as far as the properties of the items go. */
export type MaterialRule = { id: string; logicalForm?: LogicalForm } & RuleChainLink

/**
 * The solution of an inherited value in a case: the value, its type and the forbidden
 * expressions, the ways of writing it that cannot appear in the note. `forbiddenExpressions`
 * are the Spanish ones; each translation of the note has its own (#104).
 */
export type ChainSolution = {
  value: string
  type: InheritedValueType
  forbiddenExpressions: string[]
  forbiddenExpressions_en?: string[]
  forbiddenExpressions_de?: string[]
  forbiddenExpressions_it?: string[]
  forbiddenExpressions_fr?: string[]
}

/**
 * A case as the database stores it: the rules of its dossier, its note, its breach types
 * and the solutions of its inherited values (by value id), as JSON text.
 */
export type StoredCase = {
  rules: string
  visibleData: string
  breachTypes: string | null
  chainSolutions: string | null
}

/** The chain properties of a rule in a case. */
export type RuleChainProperties = {
  chainPosition: number | undefined
  /** The rules that produce the values it uses, in the order it uses them. */
  inheritsFrom: string[]
  /** The case's solution of the value it produces; none when no active rule uses it. */
  producedValue: string | undefined
  producedValueType: InheritedValueType | undefined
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
  /** The chain properties of each rule that declares a link, by rule id. None without a chain. */
  chain: Record<string, RuleChainProperties>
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
  const parsedRules = parse<MaterialRule[]>(stored.rules, [])
  const rules = Array.isArray(parsedRules) ? parsedRules : []
  const logicalForms: Record<string, LogicalForm> = {}
  for (const r of rules) {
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
    chain: chainProperties(rules, parse<Record<string, ChainSolution>>(stored.chainSolutions, {})),
    breachTypes: parse<Record<string, BreachType>>(stored.breachTypes, {}),
    akinLures,
    akinBreachRuleId,
    akinBreachRuleLogicalForm: akinBreachRuleId ? logicalForms[akinBreachRuleId] : undefined,
    akinComplianceRuleId,
    akinComplianceRuleLogicalForm: akinComplianceRuleId ? logicalForms[akinComplianceRuleId] : undefined
  }
}

/** The chain properties of the rules that declare a link in the chain. */
function chainProperties(rules: MaterialRule[], solutions: Record<string, ChainSolution>): Record<string, RuleChainProperties> {
  const producerOf = new Map(rules.filter(r => r.produces).map(r => [r.produces!.id, r.id]))
  const chain: Record<string, RuleChainProperties> = {}
  for (const r of rules) {
    if (!declaresChainLink(r)) continue
    const solution = r.produces ? solutions?.[r.produces.id] : undefined
    chain[r.id] = {
      chainPosition: r.chainPosition,
      inheritsFrom: (r.uses ?? []).map(valueId => producerOf.get(valueId)).filter((id): id is string => !!id),
      producedValue: solution?.value,
      producedValueType: solution?.type ?? r.produces?.type
    }
  }
  return chain
}

/** The properties of one rule of a case, as each rule judgement of the export carries them. */
export function ruleItemProperties(items: CaseItemProperties, ruleId: string) {
  const link = items.chain[ruleId]
  return {
    logicalForm: items.logicalForms[ruleId],
    breachType: items.breachTypes[ruleId],
    akinLure: items.akinLures[ruleId],
    chainPosition: link?.chainPosition,
    inheritsFrom: link?.inheritsFrom,
    producedValue: link?.producedValue,
    producedValueType: link?.producedValueType
  }
}
