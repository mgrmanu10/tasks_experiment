/**
 * Data dictionary shipped alongside every export.
 *
 * A thesis dataset that nobody can read a year later is a lost dataset, and the
 * column names alone do not say which unit they are in or how they were computed.
 * This writes it down once, in the same folder as the data.
 */
import { PARTICIPANT_EVENT_MEANINGS, PARTICIPANT_EVENT_TYPES } from '../../lib/participant-events'

const BOM = '﻿'

const csvCell = (value: unknown): string => {
  const text = String(value ?? '').replace(/\r?\n/g, ' ')
  return `"${text.replace(/"/g, '""')}"`
}

type Entry = [file: string, column: string, unit: string, description: string]

const SHARED: Entry[] = [
  ['(all)', 'Participant_ID', 'text', 'Participant username, e.g. "participant-006". Join key across every file.'],
  ['(all)', 'Dossier_OrderIndex', 'integer', 'Seed order of the dossier. NOT the order the participant worked in — use Presentation_Order for that.'],
  ['(all)', 'Dossier_Key', 'text', 'Internal dossier name, e.g. "1_E_NI_International Mobility (Ph.D.)". Carries the factors.'],
  ['(all)', 'Dossier_Name', 'text', 'Label the participant saw, e.g. "Exp 24-001 IntPhD".'],
  ['(all)', 'Phase', 'WARMUP | BASELINE | EXPERIMENTAL', 'Warmup dossiers are practice and are excluded from the 2x2 analysis.'],
  ['(all)', 'Call', '1 | 2 | 3', 'Call: 1 International Mobility (Ph.D.), 2 Assistant Professor, 3 Technology Transfer (Spin-off).'],
  ['(all)', 'Call_Label', 'IntPhD | Prof | SpinOff', 'Readable form of Call.'],
  ['(all)', 'Difficulty', 'E | D', 'Factor 1. E = Easy (3 rules), D = Difficult (6 rules).'],
  ['(all)', 'Interruption', 'NI | I', 'Factor 2. NI = no interleaving, I = interleaved (supervisor interrupts).'],
  ['(all)', 'Condition', 'E_NI | E_I | D_NI | D_I', 'Cell of the 2x2 design.'],
  ['(all)', 'Rules_Count', '3 | 6', 'Rules the participant had to manage. This is the difficulty manipulation.'],
  ['(all)', 'Presentation_Order', 'integer 1..n', 'Rank of the dossier by Session_Started_At: the order the participant actually experienced. Covariate for learning and fatigue.'],
  ['(all)', 'Case_Index', '1 | 2 | 3', 'Position of the case inside its dossier.'],
  ['(all)', 'Trial_Number', 'integer 1..n', 'Running index of the case across the whole session, in the order the participant met them. Use for learning and fatigue models.']
]

const PER_FILE: Entry[] = [
  ['baseline.csv', 'Age .. Time_Since_Stress', 'mixed', 'Baseline demographic and state questionnaire, one row per participant.'],

  ['dossiers.csv', 'Session_Status', 'text', 'IN_PROGRESS | INTERRUPTED | COMPLETED | NOT_STARTED at export time.'],
  ['dossiers.csv', 'Total_Elapsed_Time_Secs', 'seconds', 'Time the dossier session accumulated. Limit is 180 s per dossier.'],
  ['dossiers.csv', 'Remaining_Time_Secs', 'seconds', 'Time left on the dossier clock when it ended.'],
  ['dossiers.csv', 'Dossier_Case_Accuracy', '0..1', 'Fraction of the 3 cases answered fully correctly (decision AND every rule). All-or-nothing per case, so it floors hard in the Difficult condition.'],
  ['dossiers.csv', 'Dossier_Rule_Accuracy', '0..1', 'Mean of the 3 Case_Accuracy values. Graded measure; prefer this one for analysis.'],
  ['dossiers.csv', 'Dossier_Performance', 'accuracy/second', 'Mean of the 3 Case_Performance values. See the warning under Case_Performance.'],
  ['dossiers.csv', 'Cases_Interrupted', 'integer 0..3', 'Cases in this dossier that were left and resumed at least once.'],
  ['dossiers.csv', 'Timed_Out', 'TRUE | FALSE', 'The 180s dossier clock reached zero. Accuracy on these dossiers is not comparable; flag or exclude them.'],
  ['dossiers.csv', 'Total_Laps', 'integer', 'Sum of continuous work stretches across the 3 cases. laps = 1 means never interrupted.'],

  ['cases.csv', 'Decision', 'APPROVE | REJECT', 'Verdict the participant submitted. Derived: all rules PASS -> APPROVE.'],
  ['cases.csv', 'Correct_Decision', 'APPROVE | REJECT', 'Ground truth verdict.'],
  ['cases.csv', 'Breached_Rule_IDs', '";"-separated', 'Rules the participant marked DENIED.'],
  ['cases.csv', 'Failed_Rule_IDs', '";"-separated', 'Ground truth: rules the case actually breaches.'],
  ['cases.csv', 'TimeSpent_Ms', 'milliseconds', 'Sum of the case laps. PREFERRED time measure: cases run 2-40 s, so whole seconds lose a large share of the signal.'],
  ['cases.csv', 'TimeSpent_Secs', 'seconds', 'Legacy whole-second time as stored in the database. Kept for continuity.'],
  ['cases.csv', 'Likert_Case_10', '0..10', 'Self-reported difficulty of this case, asked right after the verdict.'],
  ['cases.csv', 'Correct_Rules_Count', 'integer', 'Rules marked correctly (either PASS or DENIED matching ground truth).'],
  ['cases.csv', 'Total_Rules_Count', '3 | 6', 'Rules in this dossier.'],
  ['cases.csv', 'Case_Accuracy', '0..1', 'Correct_Rules_Count / Total_Rules_Count.'],
  ['cases.csv', 'Case_Performance', 'accuracy/second', 'Case_Accuracy / max(TimeSpent_Secs, 1). WARNING: dominated by time — answering in 2 s at 50% scores ten times higher than 40 s at 100%. It drives the leaderboard; for analysis prefer Case_Accuracy and TimeSpent_Ms separately.'],
  ['cases.csv', 'Hits', 'integer', 'Breached rules correctly flagged DENIED.'],
  ['cases.csv', 'Misses', 'integer', 'Breached rules the participant left as PASS — the error of omission.'],
  ['cases.csv', 'False_Alarms', 'integer', 'Rules that hold but were flagged DENIED.'],
  ['cases.csv', 'Correct_Rejections', 'integer', 'Rules that hold and were correctly left as PASS.'],
  ['cases.csv', 'First_Action_Ms', 'milliseconds', 'Time from starting the case to its first rule mark (first lap). Baseline for the resumption lag. Empty if the case was interrupted before any mark.'],
  ['cases.csv', 'Resumption_Lag_Ms', 'milliseconds', 'Mean time from coming back to the case to the first action, over the resumed laps. The first action is the first mark of the lap or, when every rule was already marked before the interruption (marks are restored on return), the verdict that closes the lap. The standard dependent measure in interruption research. Empty when the case was never interrupted.'],
  ['cases.csv', 'Mark_Revisions', 'integer', 'Marks changed to a different value before submitting. Indicator of uncertainty.'],
  ['cases.csv', 'DecisionCorrect', 'TRUE | FALSE', 'Decision matches Correct_Decision.'],
  ['cases.csv', 'RulesCorrect', 'TRUE | FALSE', 'Every rule marked correctly.'],
  ['cases.csv', 'IsCorrect', 'TRUE | FALSE', 'DecisionCorrect AND RulesCorrect.'],
  ['cases.csv', 'Interrupted', 'TRUE | FALSE', 'The case was left and resumed at least once (Laps_Count > 1).'],
  ['cases.csv', 'Laps_Count', 'integer', 'Continuous stretches of work on this case.'],
  ['cases.csv', 'CreatedAt', 'ISO 8601 UTC', 'When the verdict was submitted.'],

  ['case_rules.csv', 'Rule_ID', 'rule_1..rule_6', 'Rule identifier within the dossier.'],
  ['case_rules.csv', 'Panel_Position', 'integer 1..n', 'Slot the rule occupied in the on-screen panel. The panel is reshuffled for every (participant, case) so no positional shortcut can be learned; this column lets you check for position effects.'],
  ['case_rules.csv', 'UserMark', 'PASS | DENIED', 'What the participant marked.'],
  ['case_rules.csv', 'CorrectMark', 'PASS | DENIED', 'Ground truth for this rule in this case.'],
  ['case_rules.csv', 'Outcome', 'HIT | MISS | FALSE_ALARM | CORRECT_REJECTION', 'Signal-detection classification of UserMark against CorrectMark.'],

  ['case_laps.csv', 'Lap_Number', 'integer', 'Sequence of the work stretch, 1-based.'],
  ['case_laps.csv', 'Session_Time_Ms', 'milliseconds', 'Length of this stretch. Preferred.'],
  ['case_laps.csv', 'Session_Time_Secs', 'seconds', 'Same value truncated to whole seconds.'],
  ['case_laps.csv', 'Is_Resumption', 'TRUE | FALSE', 'TRUE for laps after the first, i.e. work resumed after an interruption. Compare these against first laps for the resumption cost.'],
  ['case_laps.csv', 'Lap_Started_At', 'ISO 8601 UTC', 'Wall-clock time the stretch began (browser clock). Use it to align the lap with physiological recordings. Empty for data recorded before this column existed.'],
  ['case_laps.csv', 'Lap_Ended_At', 'ISO 8601 UTC', 'Wall-clock time the stretch ended: the verdict click, or the moment the case was left for an interruption. Empty for data recorded before this column existed.'],

  ['nasa_tlx.csv', 'MentalDemand .. Frustration', '0..100', 'Raw NASA-TLX subscale ratings.'],
  ['nasa_tlx.csv', 'MentalWeight .. FrustrationWeight', '0..5', 'Pairwise-comparison weights. The six always sum to 15.'],
  ['nasa_tlx.csv', 'MentalWeighted .. FrustrationWeighted', '0..100', 'rating x weight / 15: each dimension\'s contribution to the overall score. Report this profile, not only the total.'],
  ['nasa_tlx.csv', 'Weights_Sum', 'integer', 'Sanity check, must be 15.'],
  ['nasa_tlx.csv', 'OverallScore', '0..100', 'Weighted workload score: sum of rating x weight / 15.'],
  ['nasa_tlx.csv', 'RTLX', '0..100', 'Raw TLX: plain mean of the six subscales, no weights. Widely reported in the workload literature and comparable across studies.'],
  ['nasa_tlx.csv', 'NASA_Submitted', 'TRUE | FALSE', 'FALSE when no questionnaire was stored for the dossier. Every value of the row is then empty: treat it as missing, never as 0. A real NASA-TLX always has weights summing to 15.'],

  ['rule_events.csv', '(row per mark)', '-', 'Every rule mark the participant made, in order, with its timing. This is what makes the resumption lag computable.'],
  ['rule_events.csv', 'Sequence', 'integer', '1-based order of the mark within the case.'],
  ['rule_events.csv', 'Mark', 'PASS | DENIED', 'The value set by this event. A rule can appear more than once if it was revised.'],
  ['rule_events.csv', 'Lap_Number', 'integer', 'Which continuous work stretch the mark happened in.'],
  ['rule_events.csv', 'Elapsed_Ms', 'milliseconds', 'Total time on the case at the moment of the mark, across every lap.'],
  ['rule_events.csv', 'Since_Resume_Ms', 'milliseconds', 'Time since the current lap began. On the first mark of a lap with Lap_Number > 1 this IS the resumption lag.'],
  ['rule_events.csv', 'Is_First_Of_Lap', 'TRUE | FALSE', 'Filter on this plus Lap_Number > 1 to get the resumption lags directly.'],
  ['rule_events.csv', 'Is_Revision', 'TRUE | FALSE', 'The rule already carried a different mark, including a mark made before an interruption.'],
  ['rule_events.csv', 'Occurred_At', 'ISO 8601 UTC', 'Wall-clock time of the click (browser clock). Use it to align the mark with physiological recordings. Empty for data recorded before this column existed.'],

  ['events.csv', '(row per event)', '-', 'Everything that happened in the participant session, in time order: the log that reconstructs a session and aligns it with the UI log, the ECG and the gaze. Dossier, case and lap are the ones in progress when the event happened. A dossier picked from the list with none in progress sits in the dossier picked, so warmup events carry Phase = WARMUP. The start and end of the experiment sit in no dossier.'],
  ['events.csv', 'Event_Type', PARTICIPANT_EVENT_TYPES.join(' | '), 'Closed vocabulary; each type is described below. A cancelled change is DOSSIER_CHOSEN + DOSSIER_CHANGE_CANCELLED, never DOSSIER_SUSPENDED.'],
  ...PARTICIPANT_EVENT_TYPES.map((type): Entry => ['events.csv', `Event_Type = ${type}`, '-', PARTICIPANT_EVENT_MEANINGS[type]]),
  ['events.csv', 'Occurred_At', 'ISO 8601 UTC', 'Wall-clock time of the event, from the browser clock, the same clock as Lap_Started_At and the Occurred_At of rule_events.csv. EXPERIMENT_STARTED alone is taken by the server. Events at the same instant are listed in the order they happen.'],
  ['events.csv', 'Case_Number', 'text', 'Case in progress when the event happened. Empty outside any dossier.'],
  ['events.csv', 'Lap_Number', 'integer', 'Lap in progress on that case, as in case_laps.csv. Empty outside any dossier.'],
  ['events.csv', 'Detail', 'text', 'DOSSIER_CHOSEN, DOSSIER_CHANGE_CANCELLED, DOSSIER_CHANGE_CONFIRMED: Dossier_Key of the dossier picked. VERDICT: APPROVE | REJECT. RATING_CONFIRMED: the rating, 0-10. Empty otherwise.'],

  ['conditions.csv', '(row per cell)', '-', 'One row per cell of the 2x2, averaged over the three calls. The table the design is about.'],
  ['conditions.csv', 'Rule_Accuracy', '0..1', 'Mean Case_Accuracy across every case of the cell.'],
  ['conditions.csv', 'Case_Level_Accuracy', '0..1', 'Fraction of cases fully correct in the cell.'],
  ['conditions.csv', 'Mean_TimeSpent_Ms', 'milliseconds', 'Mean case time in the cell.'],
  ['conditions.csv', 'Mean_NASA_TLX', '0..100', 'Mean overall workload of the dossiers in the cell that have a NASA-TLX; missing questionnaires are left out.'],

  ['global.csv', 'Global_Rule_Accuracy', '0..1', 'All correct rules over all rules. NOTE: pools raw counts, so each Difficult dossier (18 rules) weighs twice an Easy one (9 rules).'],
  ['global.csv', 'Global_Rule_Accuracy_Balanced', '0..1', 'Mean of the per-dossier rule accuracies, so every cell of the design counts the same. Prefer this one.'],
  ['global.csv', 'Global_Performance', 'accuracy/second', 'Leaderboard metric. Same caveat as Case_Performance.'],
  ['global.csv', 'Total_Time_Secs', 'seconds', 'Total experiment time.'],
  ['global.csv', 'App_Version', 'text', 'Build of the application that produced this dataset.'],
  ['global.csv', 'Dossiers_Version', 'text', 'Fingerprint of the dossier content served. Changes whenever rules or case texts change, so datasets from different material can be told apart.']
]

export function buildCodebookCsv(): string {
  const headers = ['File', 'Column', 'Unit_Or_Values', 'Description']
  const lines = [headers.map(csvCell).join(',')]
  for (const entry of [...SHARED, ...PER_FILE]) {
    lines.push(entry.map(csvCell).join(','))
  }
  return BOM + lines.join('\n')
}

export function buildReadme(participantId: string, generatedAt: string): string {
  return [
    `Experiment export - ${participantId}`,
    `Generated: ${generatedAt}`,
    '',
    'FILES',
    '  baseline.csv     one row: demographics and pre-task state',
    '  dossiers.csv     one row per dossier (session, accuracy, workload)',
    '  cases.csv        one row per case  <- main analysis unit',
    '  case_rules.csv   one row per rule judgement (hit/miss/false alarm)',
    '  case_laps.csv    one row per continuous work stretch (interruptions)',
    '  nasa_tlx.csv     one row per dossier: workload ratings, weights, RTLX',
    '  rule_events.csv  one row per rule mark, with timing  <- resumption lag',
    '  events.csv       one row per event of the participant session (dossier',
    '                   changes, verdicts, ratings, NASA-TLX, time up, reloads),',
    '                   with its UTC time  <- align with ECG/gaze',
    '  conditions.csv   one row per cell of the 2x2 design',
    '  global.csv       one row: whole-experiment summary and versions',
    '  codebook.csv     what every column means and its unit',
    '',
    'DESIGN',
    '  2x2 within-subject: Difficulty (Easy 3 rules / Difficult 6 rules)',
    '  x Interruption (NI not interleaved / I interleaved).',
    '  Each cell contains the three calls, 3 cases each.',
    '  Filter Phase == "EXPERIMENTAL" to drop the warmup dossiers.',
    '',
    'READING THE FILES',
    '  UTF-8 with BOM, comma separated, every field quoted.',
    '  Lists of rule ids are ";"-separated.',
    '  Join on Participant_ID + Dossier_OrderIndex + Case_Number.',
    '',
    'TWO THINGS TO WATCH',
    '  - Dossier_OrderIndex is the seed order, not the order the participant',
    '    worked in. Use Presentation_Order.',
    '  - Case_Performance (and Global_Performance) divide accuracy by time, so',
    '    they reward speed far more than correctness. They exist for the',
    '    leaderboard. For analysis use Case_Accuracy and TimeSpent_Ms separately.'
  ].join('\n')
}
