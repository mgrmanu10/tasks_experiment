/**
 * The checks of the brief (#92) on a chained material: the dossiers of a call whose
 * rules declare their link in the chain. Each check gives the problems it finds, each
 * one naming the dossier or the case and the rule or the value, so that whoever writes
 * the material can fix it without reading the 36 cases. The tests run them on
 * prisma/seed/seed_data/dossiers.json.
 */
import { declaresChainLink, INHERITED_VALUE_TYPES, type ChainSolution, type LogicalForm, type MaterialRule } from './item-properties'
import { joinSentences, type NoteSentence } from './dossier-localization'

export type ChainCase = {
  caseNumber: string
  visibleData: { sentences_es?: NoteSentence[] }[]
  chainSolutions?: Record<string, ChainSolution>
}

export type ChainDossier = { name: string; rules: MaterialRule[]; cases: ChainCase[] }

/** Whether the rules of a dossier declare their link in a chain. The warmup and the material before the chained rules do not. */
export const declaresChain = (dossier: Pick<ChainDossier, 'rules'>): boolean => dossier.rules.some(declaresChainLink)

/** The internal name of an experimental dossier without its call title, `1_E_NI`, with its difficulty. */
const INTERNAL_NAME = /^[123]_([ED])_(?:NI|I)(?=_)/

/** How a problem names a dossier: by its internal name without the call title, `1_E_NI`. */
export const dossierKey = (dossier: Pick<ChainDossier, 'name'>): string => INTERNAL_NAME.exec(dossier.name)?.[0] ?? dossier.name

/**
 * The scheme of the chain (#92): the logical form of the rule at each position, and the
 * positions of the rules whose values it uses. Each rule uses the value of the rule before
 * it, and rule_5 the value of rule_1 too, the one that is kept while three rules are
 * judged. The chain goes over the two triads, and its last rule produces no value.
 */
const SCHEME: { form: LogicalForm; usesValueOf: number[] }[] = [
  { form: 'CONJUNCTION', usesValueOf: [] },
  { form: 'DISJUNCTION', usesValueOf: [1] },
  { form: 'NEGATION', usesValueOf: [2] },
  { form: 'CONJUNCTION', usesValueOf: [3] },
  { form: 'DISJUNCTION', usesValueOf: [4, 1] },
  { form: 'NEGATION', usesValueOf: [5] }
]

/** What a difficulty asks of a dossier: how far into the chain its active rules go, and the most values pending at a time. */
const LEVELS = {
  E: { aDossier: 'an Easy dossier', activeRules: 3, mostPending: 1 },
  D: { aDossier: 'a Difficult dossier', activeRules: 6, mostPending: 2 }
}

const list = (values: string[]) => values.join(' and ') || 'no value'

/**
 * The shape of the chain of a dossier against the scheme of the brief: the rules of its
 * difficulty in the order of the chain, each with the logical form of its position; each
 * one but the last producing a value of one of the four types; each one using the values
 * the scheme gives it; the most values pending at a time that its difficulty asks for;
 * and, in the whole chain, at least one quantity and two values that are not.
 */
export function chainProblems(dossier: ChainDossier): string[] {
  const key = dossierKey(dossier)
  const difficulty = INTERNAL_NAME.exec(dossier.name)?.[1] as keyof typeof LEVELS | undefined
  if (!difficulty) return [`${key}: not a dossier of the experiment`]
  const level = LEVELS[difficulty]

  const active = SCHEME.slice(0, level.activeRules).map((_, i) => `rule_${i + 1}`)
  const ids = dossier.rules.map(r => r.id)
  if (ids.join() !== active.join()) {
    return [`${key}: the rules are ${ids.join(', ')} and ${level.aDossier} uses ${active.join(', ')}, in that order`]
  }

  const problems: string[] = []
  dossier.rules.forEach((rule, i) => {
    const position = i + 1
    const { form, usesValueOf } = SCHEME[i]
    if (rule.chainPosition !== position) {
      problems.push(`${key} ${rule.id}: declares position ${rule.chainPosition ?? 'none'} in the chain and is stored at position ${position}`)
    }
    if (rule.logicalForm !== form) {
      problems.push(`${key} ${rule.id}: is a ${rule.logicalForm ?? 'rule with no logical form'} and the rule at position ${position} is a ${form}`)
    }
    const produced = rule.produces
    if (position === SCHEME.length) {
      if (produced) problems.push(`${key} ${rule.id}: produces ${produced.id}, and the last rule of the chain produces no value`)
    } else if (!produced) {
      problems.push(`${key} ${rule.id}: produces no inherited value`)
    } else if (!INHERITED_VALUE_TYPES.includes(produced.type)) {
      problems.push(`${key} ${rule.id}: produces ${produced.id} of type ${produced.type}, which is not a type of inherited value`)
    }
    const expected = usesValueOf.flatMap(from => dossier.rules[from - 1].produces?.id ?? [])
    const uses = rule.uses ?? []
    if ([...uses].sort().join() !== [...expected].sort().join()) {
      problems.push(`${key} ${rule.id}: uses ${list(uses)} and should use ${list(expected)}`)
    }
  })

  const most = Math.max(0, ...pendingValues(dossier.rules).map(p => p.pending.length))
  if (most !== level.mostPending) {
    problems.push(`${key}: at most ${most} value${most === 1 ? ' is' : 's are'} pending at a time, and ${level.aDossier} needs ${level.mostPending}`)
  }

  // The types are those of the whole chain, which only a dossier with the six rules has.
  if (dossier.rules.length === SCHEME.length) {
    const types = dossier.rules.flatMap(r => (r.produces ? [r.produces.type] : []))
    const quantities = types.filter(t => t === 'QUANTITY').length
    const others = types.length - quantities
    if (quantities < 1 || others < 2) {
      problems.push(`${key}: the chain has ${quantities} ${quantities === 1 ? 'quantity' : 'quantities'} and ${others} ${others === 1 ? 'value that is' : 'values that are'} not, and needs at least one quantity and two that are not`)
    }
  }
  return problems
}

/**
 * The solutions each case stores against the chain of its dossier: one for each value an
 * active rule uses and for no other, each of the type its rule declares, with a value and
 * with forbidden expressions that the note of the case does not say; and a different
 * solution of the first value of the chain in each case.
 */
export function solutionProblems(dossier: ChainDossier): string[] {
  const problems: string[] = []
  const producerOf = new Map(dossier.rules.flatMap(r => (r.produces ? [[r.produces.id, r] as const] : [])))
  // The first rule that uses each value, in the order of the chain.
  const userOf = new Map<string, string>()
  for (const rule of dossier.rules) {
    for (const value of rule.uses ?? []) if (!userOf.has(value)) userOf.set(value, rule.id)
  }

  for (const c of dossier.cases) {
    const solutions = c.chainSolutions ?? {}
    for (const [value, user] of userOf) {
      if (!solutions[value]) problems.push(`${c.caseNumber} ${value}: no solution, and ${user} uses it`)
    }
    for (const [value, solution] of Object.entries(solutions)) {
      if (!userOf.has(value)) {
        problems.push(`${c.caseNumber} ${value}: a solution of a value no active rule uses`)
        continue
      }
      const producer = producerOf.get(value)
      if (producer?.produces && solution.type !== producer.produces.type) {
        problems.push(`${c.caseNumber} ${value}: the solution is of type ${solution.type} and ${producer.id} produces a value of type ${producer.produces.type}`)
      }
      if (!solution.value?.trim()) problems.push(`${c.caseNumber} ${value}: no value`)
      const forbidden = (solution.forbiddenExpressions ?? []).filter(e => e.trim())
      if (forbidden.length === 0) problems.push(`${c.caseNumber} ${value}: no forbidden expressions`)
      const note = c.visibleData.map(f => joinSentences(f.sentences_es ?? [])).join(' ')
      for (const expression of forbidden) {
        if (says(note, expression)) problems.push(`${c.caseNumber} ${value}: the note says «${expression}»`)
      }
    }
  }

  // No value can be carried over from the case before: the first of the chain differs in
  // every case, so no two cases of a dossier share the solution of every value.
  const first = dossier.rules[0]?.produces?.id
  if (first) {
    const solved = dossier.cases.flatMap(c => {
      const value = c.chainSolutions?.[first]?.value?.trim()
      return value ? [{ caseNumber: c.caseNumber, value }] : []
    })
    solved.forEach((a, i) => {
      for (const b of solved.slice(i + 1)) {
        if (a.value.toLowerCase() === b.value.toLowerCase()) {
          problems.push(`${a.caseNumber} and ${b.caseNumber} ${first}: the same solution, «${a.value}»`)
        }
      }
    })
  }
  return problems
}

/**
 * Whether a text says an expression: the whole expression, in any capitals. «14 meses»
 * does not say «4 meses», nor «veinticuatro meses» «cuatro meses».
 */
export function says(text: string, expression: string): boolean {
  const escaped = expression.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(text)
}

/**
 * The inherited values pending once each rule is judged, in the order of the rules: a
 * value is pending from the rule that produces it to the last rule that uses it.
 */
export function pendingValues(rules: MaterialRule[]): { ruleId: string; pending: string[] }[] {
  return rules.map((rule, i) => {
    const produced = rules.slice(0, i + 1).flatMap(r => (r.produces ? [r.produces.id] : []))
    const later = rules.slice(i + 1)
    return { ruleId: rule.id, pending: produced.filter(value => later.some(r => (r.uses ?? []).includes(value))) }
  })
}
