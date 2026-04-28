export type VerdictMode = 'NO_RULES_BREACHED' | 'ONE_OR_MORE_RULES_WERE_BREACHED'

type VerdictSubmissionResult = {
  decision: 'APPROVE' | 'REJECT' | null
  breachedRuleIds: string[]
  errorKey: string | null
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
