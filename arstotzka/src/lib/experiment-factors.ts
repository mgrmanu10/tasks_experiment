/**
 * Derived experimental factors for the data exports.
 *
 * The design is a 2x2 within-subject: Difficulty (Easy = 3 rules / Difficult = 6
 * rules) x Interruption (NI = no interleaving / I = interleaved), crossed with the
 * three calls (International Mobility, Assistant Professor, Spin-off).
 *
 * All of that is encoded in the internal dossier name ("1_E_NI_International
 * Mobility (Ph.D.)") and in the case number ("1_E_NI_1.1"). Exports used to ship
 * only those strings, which meant every analysis had to re-parse them by hand.
 * These helpers do it once, so the CSVs carry the factors as real columns.
 */

export type Phase = 'WARMUP' | 'BASELINE' | 'EXPERIMENTAL'
export type Difficulty = 'E' | 'D' | ''
export type Interruption = 'NI' | 'I' | ''

export type ExperimentFactors = {
  phase: Phase
  /** 1 = International Mobility (Ph.D.), 2 = Assistant Professor, 3 = Spin-off. */
  call: number | ''
  callLabel: string
  difficulty: Difficulty
  difficultyLabel: string
  interruption: Interruption
  interruptionLabel: string
  /** Cell of the 2x2, e.g. "E_NI". Empty outside the experimental phase. */
  condition: string
  /** Rules the participant has to manage: 3 for Easy, 6 for Difficult. */
  rulesCount: number | ''
}

const CALL_LABELS: Record<string, string> = {
  '1': 'IntPhD',
  '2': 'Prof',
  '3': 'SpinOff'
}

const EMPTY: ExperimentFactors = {
  phase: 'EXPERIMENTAL',
  call: '',
  callLabel: '',
  difficulty: '',
  difficultyLabel: '',
  interruption: '',
  interruptionLabel: '',
  condition: '',
  rulesCount: ''
}

/**
 * Parses the factors out of an internal dossier name or case number.
 * Accepts "1_E_NI_International Mobility (Ph.D.)", "1_E_NI_1.1", "W_T_1", "W1.1".
 */
export function parseExperimentFactors(internalName: string | null | undefined): ExperimentFactors {
  const name = (internalName ?? '').trim()

  if (/^W_T_|^W\d/.test(name)) return { ...EMPTY, phase: 'WARMUP' }
  if (/^B_T_|^B\d/.test(name)) return { ...EMPTY, phase: 'BASELINE' }

  const match = /^([123])_([ED])_(NI|I)_/.exec(name)
  if (!match) return { ...EMPTY }

  const [, call, difficulty, interruption] = match
  return {
    phase: 'EXPERIMENTAL',
    call: Number(call),
    callLabel: CALL_LABELS[call] ?? '',
    difficulty: difficulty as Difficulty,
    difficultyLabel: difficulty === 'E' ? 'Easy' : 'Difficult',
    interruption: interruption as Interruption,
    interruptionLabel: interruption === 'I' ? 'Interleaved' : 'Not interleaved',
    condition: `${difficulty}_${interruption}`,
    rulesCount: difficulty === 'E' ? 3 : 6
  }
}

/**
 * Signal-detection classification of a single rule judgement.
 *
 * A plain "isCorrect" hides the two error types apart, and they mean different
 * things: a MISS is failing to flag a rule the dossier actually breaches, a
 * FALSE_ALARM is flagging one that holds. Interruption research cares about which
 * of the two goes up.
 */
export type RuleOutcome = 'HIT' | 'MISS' | 'FALSE_ALARM' | 'CORRECT_REJECTION' | ''

export function classifyRuleOutcome(userMark: string, correctMark: string): RuleOutcome {
  const breached = correctMark === 'DENIED'
  const flagged = userMark === 'DENIED'
  if (userMark !== 'PASS' && userMark !== 'DENIED') return ''
  if (breached) return flagged ? 'HIT' : 'MISS'
  return flagged ? 'FALSE_ALARM' : 'CORRECT_REJECTION'
}

/** Position of a case inside its dossier, from "1_E_NI_1.2" -> 2. Empty if unknown. */
export function parseCaseIndex(caseNumber: string | null | undefined): number | '' {
  const m = /\.(\d+)\s*$/.exec(caseNumber ?? '')
  return m ? Number(m[1]) : ''
}
