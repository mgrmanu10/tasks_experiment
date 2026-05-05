export type VerdictMode = 'NO_RULES_BREACHED' | 'ONE_OR_MORE_RULES_WERE_BREACHED'

type VerdictSubmissionResult = {
  decision: 'APPROVE' | 'REJECT' | null
  breachedRuleIds: string[]
  errorKey: string | null
}

function parseFailedRuleSet(failedRule: string | null | undefined): Set<string> {
  return new Set(
    (failedRule ?? '')
      .split(/,\s*/)
      .map(s => s.trim())
      .filter(Boolean)
  )
}

export function formatVerdictExportColumns(input: {
  decision: 'APPROVE' | 'REJECT' | null
  verdictMode: VerdictMode | null
  breachedRuleIds: string[]
}): [string, string, string] {
  const inferredMode = input.verdictMode || (input.decision === 'APPROVE'
    ? 'NO_RULES_BREACHED'
    : input.breachedRuleIds.length > 0
      ? 'ONE_OR_MORE_RULES_WERE_BREACHED'
      : '')

  return [
    input.decision || 'N/A',
    inferredMode,
    [...input.breachedRuleIds].sort().join(';')
  ]
}

export function resolveVerdictSubmission(input: {
  verdictMode: VerdictMode
  breachedRuleIds: string[]
  availableRuleIds: string[]
}): VerdictSubmissionResult {
  if (input.verdictMode === 'NO_RULES_BREACHED') {
    return { decision: 'APPROVE', breachedRuleIds: [], errorKey: null }
  }

  const selectedBreaches = input.breachedRuleIds.filter(ruleId => input.availableRuleIds.includes(ruleId))
  if (selectedBreaches.length === 0) {
    return { decision: null, breachedRuleIds: [], errorKey: 'dashboardVerdictBreachedRulesRequired' }
  }

  return { decision: 'REJECT', breachedRuleIds: selectedBreaches, errorKey: null }
}

export type CorrectnessEvaluation = {
  decisionCorrect: boolean
  rulesCorrect: boolean
  isCorrect: boolean
}

export function evaluateCaseCorrectness(args: {
  userDecision: 'APPROVE' | 'REJECT'
  userBreachedRuleIds: readonly string[]
  correctDecision: 'APPROVE' | 'REJECT'
  failedRule: string | null | undefined
}): CorrectnessEvaluation {
  const { userDecision, userBreachedRuleIds, correctDecision, failedRule } = args

  const correctSet = parseFailedRuleSet(failedRule)
  const userSet = new Set(userBreachedRuleIds)

  const decisionCorrect = userDecision === correctDecision

  let rulesCorrect = correctSet.size === userSet.size
  if (rulesCorrect) {
    for (const rule of correctSet) {
      if (!userSet.has(rule)) {
        rulesCorrect = false
        break
      }
    }
  }

  return {
    decisionCorrect,
    rulesCorrect,
    isCorrect: decisionCorrect && rulesCorrect
  }
}

export type RuleMark = 'PASS' | 'DENIED'

export type RuleResponseEvaluation = {
  ruleId: string
  userMark: RuleMark
  correctMark: RuleMark
  isCorrect: boolean
}

export type CaseScoreEvaluation = {
  decision: 'APPROVE' | 'REJECT'
  decisionCorrect: boolean
  rulesCorrect: boolean
  isCorrect: boolean
  correctRulesCount: number
  totalRulesCount: number
  caseAccuracy: number
  casePerformance: number
  ruleEvaluations: RuleResponseEvaluation[]
}

/**
 * Evaluates a user's per-rule marks against the ground truth for a case.
 *
 * Performance metric: caseAccuracy / safeTime (correct-rules-fraction per second).
 * Higher is better. safeTime = max(timeSpentSeconds, 1) avoids divide-by-zero.
 *
 * Missing user marks default to 'PASS'. Stray marks for rules not in
 * availableRuleIds are ignored.
 */
export function evaluateCaseScore(args: {
  userMarks: ReadonlyArray<{ ruleId: string; mark: RuleMark }>
  availableRuleIds: readonly string[]
  correctDecision: 'APPROVE' | 'REJECT'
  failedRule: string | null | undefined
  timeSpentSeconds: number
}): CaseScoreEvaluation {
  const failedSet = parseFailedRuleSet(args.failedRule)

  const correctByRule = new Map<string, RuleMark>()
  for (const ruleId of args.availableRuleIds) {
    correctByRule.set(ruleId, failedSet.has(ruleId) ? 'DENIED' : 'PASS')
  }

  const userByRule = new Map<string, RuleMark>()
  for (const m of args.userMarks) {
    if (correctByRule.has(m.ruleId)) userByRule.set(m.ruleId, m.mark)
  }

  const ruleEvaluations: RuleResponseEvaluation[] = []
  let correctRulesCount = 0
  for (const ruleId of args.availableRuleIds) {
    const correctMark = correctByRule.get(ruleId)!
    // Default to PASS if user didn't mark this rule (defensive; UI should prevent this)
    const userMark = userByRule.get(ruleId) ?? 'PASS'
    const isCorrect = userMark === correctMark
    if (isCorrect) correctRulesCount++
    ruleEvaluations.push({ ruleId, userMark, correctMark, isCorrect })
  }

  const totalRulesCount = args.availableRuleIds.length
  const caseAccuracy = totalRulesCount > 0 ? correctRulesCount / totalRulesCount : 0

  const userDecision: 'APPROVE' | 'REJECT' = ruleEvaluations.some(r => r.userMark === 'DENIED') ? 'REJECT' : 'APPROVE'
  const decisionCorrect = userDecision === args.correctDecision
  const rulesCorrect = correctRulesCount === totalRulesCount
  const isCorrect = decisionCorrect && rulesCorrect

  const safeTime = Math.max(args.timeSpentSeconds, 1)
  const casePerformance = caseAccuracy / safeTime

  return {
    decision: userDecision,
    decisionCorrect,
    rulesCorrect,
    isCorrect,
    correctRulesCount,
    totalRulesCount,
    caseAccuracy,
    casePerformance,
    ruleEvaluations
  }
}
