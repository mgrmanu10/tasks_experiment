/**
 * Derived experimental factors for the data exports.
 *
 * The design is a 2x2 within-subject: Difficulty (Easy = 3 rules / Difficult = 6
 * rules) x Interruption (NI = no interleaving / I = interleaved), crossed with the
 * three calls (International Mobility, Assistant Professor, Spin-off).
 *
 * The internal dossier name ("1_E_NI_International Mobility (Ph.D.)") and the case
 * number ("1_E_NI_1.1") carry the call, the difficulty and the case set: each call
 * and difficulty has two dossiers, set 1 (segment `NI`) and set 2 (segment `I`). The
 * segment names are historical and do NOT say whether the dossier is interrupted:
 * that depends on the participant's version (ADR 0003, counterbalancing by version).
 * Version A meets set 1 without interruptions and set 2 with them; version B, the
 * other way round. These helpers compute the factors once, so the CSVs carry them as
 * real columns.
 */

export type Phase = 'WARMUP' | 'EXPERIMENTAL'
export type Difficulty = 'E' | 'D' | ''
export type Interruption = 'NI' | 'I'
/** Counterbalancing group of a participant (ADR 0003). */
export type Version = 'A' | 'B'
/** Set of cases of a call and difficulty: 1 for the `NI` segment of the key, 2 for `I`. */
export type CaseSet = 1 | 2

export const VERSIONS: readonly Version[] = ['A', 'B']

export type ExperimentFactors = {
  phase: Phase
  /** 1 = International Mobility (Ph.D.), 2 = Assistant Professor, 3 = Spin-off. */
  call: number | ''
  callLabel: string
  difficulty: Difficulty
  difficultyLabel: string
  /** The participant's version: it applies to every dossier, warmup included. */
  version: Version
  caseSet: CaseSet | ''
  /** Interruption the participant met in the dossier, from its case set and the version. */
  interruption: Interruption | ''
  interruptionLabel: string
  /** Cell of the 2x2 the participant lived, e.g. "E_NI". Empty outside the experimental phase. */
  condition: string
  /** Rules the participant has to manage: 3 for Easy, 6 for Difficult. */
  rulesCount: number | ''
}

const CALL_LABELS: Record<string, string> = {
  '1': 'IntPhD',
  '2': 'Prof',
  '3': 'SpinOff'
}

/**
 * Version of the next participant to sign up, given how many there already are:
 * A, B, A, B... by order of signup.
 */
export function nextVersion(existingParticipants: number): Version {
  if (!Number.isInteger(existingParticipants) || existingParticipants < 0) {
    throw new Error(`nextVersion: invalid participant count ${existingParticipants}`)
  }
  return existingParticipants % 2 === 0 ? 'A' : 'B'
}

/**
 * Interruption condition of the dossiers of `caseSet` for a participant of `version`.
 * Version A: set 1 without interruptions, set 2 with them. Version B: the reverse.
 */
export function interruptionOf(caseSet: CaseSet, version: Version): Interruption {
  const firstSetUninterrupted = version === 'A'
  return (caseSet === 1) === firstSetUninterrupted ? 'NI' : 'I'
}

/**
 * The version stored for a participant. Only "A" and "B" are valid: anything else
 * means the data is broken, and guessing would put the participant's dossiers in the
 * wrong cell of the design.
 */
export function toVersion(value: string | null | undefined): Version {
  if (value === 'A' || value === 'B') return value
  throw new Error(`Invalid participant version: ${JSON.stringify(value)}`)
}

const EXPERIMENTAL_KEY = /^([123])_([ED])_(NI|I)_/

/** Whether an internal dossier name or case number belongs to one of the 12 experimental dossiers. */
export function isExperimentalDossier(internalName: string | null | undefined): boolean {
  return EXPERIMENTAL_KEY.test((internalName ?? '').trim())
}

/**
 * Whether the experimenter can still set a participant's version, given the dossiers
 * the participant has started: only before the first experimental one. Signups
 * alternate A and B (nextVersion), so a test signup shifts the alternation, and a
 * replacement has to take the version of the participant excluded. Once an
 * experimental dossier is started, the version decides which of its sets was
 * interrupted, and changing it would rewrite the condition of the dossiers done.
 */
export function canSetVersion(startedDossiers: readonly string[]): boolean {
  return !startedDossiers.some(isExperimentalDossier)
}

/**
 * Parses the call, the difficulty and the case set out of an internal dossier name or
 * case number, and computes the interruption with the participant's `version`.
 * Accepts "1_E_NI_International Mobility (Ph.D.)", "1_E_NI_1.1", "W_T_1", "W1.1".
 */
export function parseExperimentFactors(internalName: string | null | undefined, version: Version): ExperimentFactors {
  const name = (internalName ?? '').trim()
  const empty: ExperimentFactors = {
    phase: 'EXPERIMENTAL',
    call: '',
    callLabel: '',
    difficulty: '',
    difficultyLabel: '',
    version,
    caseSet: '',
    interruption: '',
    interruptionLabel: '',
    condition: '',
    rulesCount: ''
  }

  if (/^W_T_|^W\d/.test(name)) return { ...empty, phase: 'WARMUP' }

  const match = EXPERIMENTAL_KEY.exec(name)
  if (!match) return empty

  const [, call, difficulty, setSegment] = match
  const caseSet: CaseSet = setSegment === 'NI' ? 1 : 2
  const interruption = interruptionOf(caseSet, version)
  return {
    phase: 'EXPERIMENTAL',
    call: Number(call),
    callLabel: CALL_LABELS[call] ?? '',
    difficulty: difficulty as Difficulty,
    difficultyLabel: difficulty === 'E' ? 'Easy' : 'Difficult',
    version,
    caseSet,
    interruption,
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
