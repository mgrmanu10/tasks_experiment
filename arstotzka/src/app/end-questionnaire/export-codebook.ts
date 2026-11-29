/**
 * Data dictionary shipped alongside every export.
 *
 * A thesis dataset that nobody can read a year later is a lost dataset, and the
 * column names alone do not say which unit they are in or how they were computed.
 * This writes it down once, in the same folder as the data.
 */
import { PARTICIPANT_EVENT_MEANINGS, PARTICIPANT_EVENT_TYPES } from '../../lib/participant-events'
import {
  ACTIVITY_INTERVAL_OPTIONS,
  COMPUTER_USE_OPTIONS,
  DOMINANT_HAND_OPTIONS,
  DROWSINESS_OPTIONS,
  GENDER_OPTIONS,
  HUNGER_OPTIONS,
  MOTHER_LANGUAGE_OPTIONS,
  STUDIES_OPTIONS,
  WEAR_GLASSES_OPTIONS
} from '../questionnaire/schema'

const BOM = '﻿'

const csvCell = (value: unknown): string => {
  const text = String(value ?? '').replace(/\r?\n/g, ' ')
  return `"${text.replace(/"/g, '""')}"`
}

type Entry = [file: string, column: string, unit: string, description: string]

/** The file of the columns that every file repeats, so each one can be analysed alone. */
export const ALL_FILES = '(all)'

const SHARED: Entry[] = [
  [ALL_FILES, 'Participant_ID', 'text', 'Participant username, e.g. "participant-006". Join key across every file.'],
  [ALL_FILES, 'Dossier_OrderIndex', 'integer', 'Seed order of the dossier. NOT the order the participant worked in — use Presentation_Order for that.'],
  [ALL_FILES, 'Dossier_Key', 'text', 'Internal dossier name, e.g. "1_E_NI_International Mobility (Ph.D.)". Carries the call, the difficulty and the case set (NI = set 1, I = set 2). The NI/I segment does NOT give the interruption: see Interruption.'],
  [ALL_FILES, 'Dossier_Name', 'text', 'Code name the participant saw, e.g. "Exp 24-Otter IntPhD": the call, never the condition (ADR 0002).'],
  [ALL_FILES, 'Phase', 'WARMUP | EXPERIMENTAL', 'Warmup dossiers are practice and are excluded from the 2x2 analysis.'],
  [ALL_FILES, 'Call', '1 | 2 | 3', 'Call: 1 International Mobility (Ph.D.), 2 Assistant Professor, 3 Technology Transfer (Spin-off).'],
  [ALL_FILES, 'Call_Label', 'IntPhD | Prof | SpinOff', 'Readable form of Call.'],
  [ALL_FILES, 'Difficulty', 'E | D', 'Factor 1. E = Easy (3 rules), D = Difficult (6 rules): how deep into the chain of its call the dossier goes, see Rules_Count.'],
  [ALL_FILES, 'Version', 'A | B', 'Counterbalancing version of the participant, assigned at signup alternating A and B by order of signup, and never changed. It decides in which case set of each call and difficulty the participant is interrupted. Enter it in the analysis as a counterbalancing factor.'],
  [ALL_FILES, 'Case_Set', '1 | 2', 'Set of cases of the dossier: each call and difficulty has two dossiers with different cases. Read from the Dossier_Key segment (NI = set 1, I = set 2). In Easy, both sets use rules R1-R3; in Difficult, both use R1-R6.'],
  [ALL_FILES, 'Interruption', 'NI | I', 'Factor 2, as the participant lived it. NI = no interleaving, I = interleaved (supervisor interrupts). Computed from Case_Set and Version: version A meets set 1 without interruptions and set 2 with them; version B, the reverse.'],
  [ALL_FILES, 'Condition', 'E_NI | E_I | D_NI | D_I', 'Cell of the 2x2 design the participant lived: Difficulty and Interruption. The same dossier is E_NI for one version and E_I for the other.'],
  [ALL_FILES, 'Rules_Count', '3 | 6', 'Rules the participant had to manage, and the depth of the chain the dossier goes through: the six rules of a call form a chain, and judging each of rule_1..rule_5 gives an inherited value that a later rule needs (see Chain_Position in case_rules.csv). 3 in Easy (rule_1..rule_3), with at most one inherited value pending at a time, and 6 in Difficult (rule_1..rule_6), with two pending at a time from rule_2 to rule_4, because rule_5 needs the value of rule_1 again. This is the difficulty manipulation.'],
  [ALL_FILES, 'Presentation_Order', 'integer 1..n', 'Rank of the dossier by Session_Started_At: the order the participant actually experienced. Covariate for learning and fatigue.'],
  [ALL_FILES, 'Case_Number', 'text', 'Case identifier from the dossier material, e.g. "1_E_NI_1.2", or "W1.1" in the warmup. Case_Index is its last number. Its NI/I segment is the case set, as in Dossier_Key, not the interruption.'],
  [ALL_FILES, 'Case_Index', '1 | 2 | 3', 'Position of the case inside its dossier.'],
  [ALL_FILES, 'Trial_Number', 'integer 1..n', 'Running index of the case across the whole session, in the order the participant met them: by the start of the first lap of each case (Case_Started_At of full_experiment.csv), not by its verdict. In a block with interruptions this does not follow the order of the dossiers: a case left at a change of dossier is met before the cases of the dossier that interrupted it. What happens to the case afterwards is measured by Interrupted, Resumption_Lag_Ms, Suspensions and Time_Ms. A case without a lap time (never opened, or recorded before lap times existed) goes right after the case before it in its dossier, or right before the next one; data without lap times keeps the order of the dossiers. The cases of a dossier never started come last. Use for learning and fatigue models; the order of the verdicts is that of Case_Finished_At.']
]

const PER_FILE: Entry[] = [
  ['baseline.csv', '(row per participant)', '-', 'Baseline questionnaire, demographics and state, answered before the experiment. The answers chosen from a list are stored in English, whatever the language of the participant.'],
  ['baseline.csv', 'Age', 'years', 'Age of the participant.'],
  ['baseline.csv', 'Gender', GENDER_OPTIONS.join(' | '), 'Gender of the participant.'],
  ['baseline.csv', 'Mother_Language', MOTHER_LANGUAGE_OPTIONS.join(' | '), 'Mother tongue.'],
  ['baseline.csv', 'Study', 'text', `Field of study, one of: ${STUDIES_OPTIONS.join(' | ')}. Covariate for prior knowledge.`],
  ['baseline.csv', 'Current_Work', 'text', 'Current job, as the participant wrote it.'],
  ['baseline.csv', 'Computer_Use', COMPUTER_USE_OPTIONS.join(' | '), 'Use of the computer in daily work.'],
  ['baseline.csv', 'Dominant_Hand', DOMINANT_HAND_OPTIONS.join(' | '), 'Dominant hand.'],
  ['baseline.csv', 'Wear_Glasses', WEAR_GLASSES_OPTIONS.join(' | '), 'What the participant wears during the experiment, glasses, contact lenses or neither: both matter to the eye tracker. Answers stored before 2026-11-19 say Yes for glasses. The cardiac screening (heart condition, medication that alters the heart rate) is done at recruitment, not in the platform.'],
  ['baseline.csv', 'Drowsiness', DROWSINESS_OPTIONS.join(' | '), 'How drowsy the participant felt before the experiment.'],
  ['baseline.csv', 'Hunger', HUNGER_OPTIONS.join(' | '), 'How hungry the participant felt before the experiment.'],
  ['baseline.csv', 'Time_Since_Smoke .. Time_Since_Stress', ACTIVITY_INTERVAL_OPTIONS.join(' | '), 'How long ago the participant last smoked, had caffeine, drank alcohol, was moderately or heavily physically active, and felt stressed, in that order.'],

  ['dossiers.csv', 'Session_Status', 'text', 'IN_PROGRESS | INTERRUPTED | COMPLETED | NOT_STARTED at export time.'],
  ['dossiers.csv', 'Total_Elapsed_Time_Secs', 'seconds', 'Time the dossier session accumulated. Limit is 180 s per dossier.'],
  ['dossiers.csv', 'Session_Started_At', 'ISO 8601 UTC', 'When the participant first opened the dossier, by the server clock. Presentation_Order ranks the dossiers by it. Empty if the dossier was never opened.'],
  ['dossiers.csv', 'Session_Finished_At', 'ISO 8601 UTC', 'When the dossier was closed, that is, when its NASA-TLX was sent, by the server clock. Empty while the dossier is unfinished.'],
  ['dossiers.csv', 'Remaining_Time_Secs', 'seconds', 'Time left on the dossier clock when it ended.'],
  ['dossiers.csv', 'Dossier_Case_Accuracy', '0..1', 'Fraction of the cases of the dossier (3, or 2 in the warmup) answered fully correctly (decision AND every rule). All-or-nothing per case, so it floors hard in the Difficult condition.'],
  ['dossiers.csv', 'Dossier_Rule_Accuracy', '0..1', 'Mean of the Case_Accuracy values of its cases (3, or 2 in the warmup). Graded measure; prefer this one for analysis.'],
  ['dossiers.csv', 'Correct_Rules', 'integer', 'Rules judged correctly in the answered cases of the dossier: their Correct_Rules_Count added up. With Time_Ms, what the participant is shown for the dossier (ADR 0005). Empty in a partial export.'],
  ['dossiers.csv', 'Total_Rules', 'integer', 'Rules of the answered cases of the dossier: 9 in an Easy dossier and 18 in a Difficult one (2 and 16 in the two warmup dossiers). Empty in a partial export.'],
  ['dossiers.csv', 'Time_Ms', 'milliseconds', 'Time on the cases of the dossier: the sum of their laps, that is, of their TimeSpent_Ms. With Correct_Rules, what the participant is shown for the dossier. Empty in a partial export.'],
  ['dossiers.csv', 'Cases_Interrupted', 'integer 0..3', 'Cases in this dossier (3, or 2 in the warmup) that were suspended by a change of dossier and resumed at least once (see Interrupted in cases.csv).'],
  ['dossiers.csv', 'Timed_Out', 'TRUE | FALSE', 'The 180s dossier clock reached zero. Accuracy on these dossiers is not comparable; flag or exclude them.'],
  ['dossiers.csv', 'Total_Laps', 'integer', 'Sum of continuous work stretches across the cases of the dossier (3, or 2 in the warmup). laps = 1 means never interrupted.'],

  ['cases.csv', 'Decision', 'APPROVE | REJECT', 'Verdict the participant submitted. Derived: all rules PASS -> APPROVE.'],
  ['cases.csv', 'Verdict_Mode', 'text', 'The decision in words: NO_RULES_BREACHED with APPROVE, ONE_OR_MORE_RULES_WERE_BREACHED with REJECT. Empty when the case has no verdict.'],
  ['cases.csv', 'Correct_Decision', 'APPROVE | REJECT', 'Ground truth verdict.'],
  ['cases.csv', 'Breached_Rule_IDs', '";"-separated', 'Rules the participant marked DENIED.'],
  ['cases.csv', 'Failed_Rule_IDs', '";"-separated', 'Ground truth: rules the case actually breaches.'],
  ['cases.csv', 'Akin_Breach_Rule_ID', 'rule_1..rule_6', 'Rule the akin sentence that suggests a breach points to. Every note has two akin sentences, each akin to a rule of the dossier: they look like its evidence without being it and never change the verdict. One suggests that its rule is breached, the other that it holds, and they point to different rules. The rule holds in the case, so a False_Alarm on it may come from the akin sentence; in the 6 Easy cases where only one rule holds, it is instead the rule the note contradicts. Empty when the case has no akin noise with a sense: the warmup, and older material.'],
  ['cases.csv', 'Akin_Breach_Rule_Logical_Form', 'CONJUNCTION | DISJUNCTION | NEGATION', 'Logical form of Akin_Breach_Rule_ID (see Logical_Form in case_rules.csv).'],
  ['cases.csv', 'Akin_Compliance_Rule_ID', 'rule_1..rule_6', 'Rule the akin sentence that suggests compliance points to. It always holds in the case: the sentence brings a false alarm only if the participant takes it for the evidence, dismisses it and stops looking. Across the material, in each call and difficulty, each active rule has the same number of akins of each sense: two of each in Easy and one of each in Difficult. Either way each logical form has 12 akins of each sense. Empty when the case has no akin noise with a sense: the warmup, and older material.'],
  ['cases.csv', 'Akin_Compliance_Rule_Logical_Form', 'CONJUNCTION | DISJUNCTION | NEGATION', 'Logical form of Akin_Compliance_Rule_ID (see Logical_Form in case_rules.csv).'],
  ['cases.csv', 'TimeSpent_Ms', 'milliseconds', 'Sum of the case laps. PREFERRED time measure: cases run 2-40 s, so whole seconds lose a large share of the signal.'],
  ['cases.csv', 'TimeSpent_Secs', 'seconds', 'Legacy whole-second time as stored in the database. Kept for continuity.'],
  ['cases.csv', 'Mental_Effort', '1..9', 'Self-reported mental effort the case required, on the 9-point rating scale of Paas (1992), asked right after the verdict ("How much mental effort did case N of <dossier> require?"). The window shows the nine labels and the participant types the number: 1 = very, very low mental effort; 2 = very low; 3 = low; 4 = rather low; 5 = neither low nor high; 6 = rather high; 7 = high; 8 = very high; 9 = very, very high mental effort. No clock runs while it is asked. Empty when the case has no rating.'],
  ['cases.csv', 'Correct_Rules_Count', 'integer', 'Rules marked correctly (either PASS or DENIED matching ground truth).'],
  ['cases.csv', 'Total_Rules_Count', '3 | 6 (1 | 8 in the warmup)', 'Rules in this dossier.'],
  ['cases.csv', 'Case_Accuracy', '0..1', 'Correct_Rules_Count / Total_Rules_Count.'],
  ['cases.csv', 'Hits', 'integer', 'Breached rules correctly flagged DENIED.'],
  ['cases.csv', 'Misses', 'integer', 'Breached rules the participant left as PASS — the error of omission.'],
  ['cases.csv', 'False_Alarms', 'integer', 'Rules that hold but were flagged DENIED.'],
  ['cases.csv', 'Correct_Rejections', 'integer', 'Rules that hold and were correctly left as PASS.'],
  ['cases.csv', 'First_Action_Ms', 'milliseconds', 'Time from starting the case to its first rule mark (first lap). Baseline for the resumption lag. Empty if the case was interrupted before any mark.'],
  ['cases.csv', 'Resumption_Lag_Ms', 'milliseconds', 'Mean time from coming back to the case to the first action, over the laps that resume it after a change of dossier (Is_Resumption in case_laps.csv). The first action is the first mark of the lap or, when every rule was already marked before the interruption (marks are restored on return), the verdict that closes the lap. The standard dependent measure in interruption research. Empty when the case was never interrupted.'],
  ['cases.csv', 'Mark_Revisions', 'integer', 'Marks changed to a different value before submitting. Indicator of uncertainty.'],
  ['cases.csv', 'DecisionCorrect', 'TRUE | FALSE', 'Decision matches Correct_Decision.'],
  ['cases.csv', 'RulesCorrect', 'TRUE | FALSE', 'Every rule marked correctly.'],
  ['cases.csv', 'IsCorrect', 'TRUE | FALSE', 'DecisionCorrect AND RulesCorrect.'],
  ['cases.csv', 'Interrupted', 'TRUE | FALSE', 'The case was suspended by a change of dossier and resumed at least once. A reload or a logout also opens a new lap, but does not count (Lap_End_Reason in case_laps.csv). Without an event log (older data), Laps_Count > 1.'],
  ['cases.csv', 'Laps_Count', 'integer', 'Continuous stretches of work on this case.'],
  ['cases.csv', 'RemainingTime_Secs', 'seconds', 'Remaining_Time_Secs of dossiers.csv, repeated on every case of the dossier: the time left when the dossier ended, not when this case was answered.'],
  ['cases.csv', 'CreatedAt', 'ISO 8601 UTC', 'When the verdict was stored, by the server clock. The click itself is the VERDICT event of events.csv, by the browser clock.'],
  ['cases.csv', 'Attachments', 'text', 'Legacy column, always empty: the export does not read the attachments of the cases, and no dossier of the experiment has any.'],

  ['case_rules.csv', 'Rule_ID', 'rule_1..rule_6', 'Rule identifier within the dossier.'],
  ['case_rules.csv', 'Logical_Form', 'CONJUNCTION | DISJUNCTION | NEGATION | ATOMIC', 'Logical form of the rule. Each triad is a conjunction (rule_1, rule_4), a disjunction (rule_2, rule_5) and a negation (rule_3, rule_6), in every call; ATOMIC is kept for older material. Use it to analyse accuracy by form.'],
  ['case_rules.csv', 'Panel_Position', 'integer 1..n', 'Slot the rule occupied in the on-screen panel: the order the rule is stored in the material, starting at 1, the same for every participant and case. The panel is marked in order: a rule can only be marked once every rule before it has a mark, and a mark can be revised at any time. In sessions collected with the material before the chained rules the panel was shuffled per (participant, case), and those exports hold the shuffled slot; exporting one of those sessions again gives the stored order, which is not what the participant saw.'],
  ['case_rules.csv', 'UserMark', 'PASS | DENIED', 'What the participant marked.'],
  ['case_rules.csv', 'CorrectMark', 'PASS | DENIED', 'Ground truth for this rule in this case.'],
  ['case_rules.csv', 'Breach_Type', 'OMISSION | CONTRADICTION', 'How the case breaches the rule: the note says nothing that makes it hold (OMISSION), or it says something against it (CONTRADICTION). The two are signals of different strength. Empty when the rule holds (CorrectMark PASS).'],
  ['case_rules.csv', 'Akin_Lure', 'BREACH | COMPLIANCE', 'Sense of the akin sentence of the note that points to this rule: it suggests that the rule is breached (BREACH) or that it holds (COMPLIANCE). The same as Akin_Breach_Rule_ID and Akin_Compliance_Rule_ID of cases.csv, on each rule judgement. Empty for the other rules of the case, and for material without akin noise with a sense.'],
  ['case_rules.csv', 'IsCorrect', 'TRUE | FALSE', 'UserMark matches CorrectMark.'],
  ['case_rules.csv', 'Outcome', 'HIT | MISS | FALSE_ALARM | CORRECT_REJECTION', 'Signal-detection classification of UserMark against CorrectMark.'],
  ['case_rules.csv', 'Chain_Position', 'integer 1..6', 'Position of the rule in the chain of its call. The six rules of a call form a chain, one after another: judging a rule gives an inherited value, a datum the note does not state that the next rule needs. An Easy dossier uses rule_1..rule_3 and a Difficult one rule_1..rule_6, so the position is also the depth of the rule in the chain. Empty for material without a chain (the warmup, the material before the chained rules).'],
  ['case_rules.csv', 'Inherits_From', 'rule ids, ";"-separated', 'The rules that produce the inherited values this rule uses, in the order the rule uses them: the one before it, and also rule_1 for rule_5. Empty for rule_1, and for material without a chain.'],
  ['case_rules.csv', 'Produced_Value', 'text', 'Solution, in this case, of the inherited value this rule produces: what judging it gives, e.g. "5 meses completos", deduced from the note whether the rule holds or not. Empty when no active rule of the dossier uses that value (the last rule of the dossier), and for material without a chain.'],
  ['case_rules.csv', 'Produced_Value_Type', 'QUANTITY | CATEGORY | IDENTITY | DATE_OR_PERIOD', 'Type of the inherited value this rule produces: a quantity (a small whole number, only counted, added, subtracted or compared), a category, an identity (who someone is), or a date or period. Empty when the rule produces none (rule_6), and for material without a chain.'],

  ['case_laps.csv', 'Lap_Number', 'integer', 'Sequence of the work stretch, 1-based.'],
  ['case_laps.csv', 'Session_Time_Ms', 'milliseconds', 'Length of this stretch. Preferred.'],
  ['case_laps.csv', 'Session_Time_Secs', 'seconds', 'Same value truncated to whole seconds.'],
  ['case_laps.csv', 'Is_Resumption', 'TRUE | FALSE', 'TRUE for a lap that resumes the case after its previous lap ended with a change of dossier (Lap_End_Reason SWITCH). The lap after a reload or a logout is FALSE: no interruption behind it. Without an event log (older data), every lap after the first. Compare these against first laps for the resumption cost.'],
  ['case_laps.csv', 'Lap_Started_At', 'ISO 8601 UTC', 'Wall-clock time the stretch began (browser clock). Use it to align the lap with physiological recordings. Empty for data recorded before this column existed.'],
  ['case_laps.csv', 'Lap_Ended_At', 'ISO 8601 UTC', 'Wall-clock time the stretch ended: the verdict click, or the moment the case was left for an interruption. Empty for data recorded before this column existed.'],
  ['case_laps.csv', 'Lap_End_Reason', 'VERDICT | SWITCH | RELOAD | LOGOUT', 'Why the stretch ended, from events.csv: the verdict, the suspension of a confirmed change of dossier, a page reload or a logout. A verdict taken back from the rating does not end the lap. Empty when the event log does not say (older data, a closed browser).'],

  ['nasa_tlx.csv', 'MentalDemand .. Frustration', '0..100', 'Raw NASA-TLX subscale ratings, as given. Performance is asked as success, from low (0) to high (100), the other way round from the other five, so every score below reverse-codes it (100 - Performance).'],
  ['nasa_tlx.csv', 'MentalWeight .. FrustrationWeight', '0..5', 'Pairwise-comparison weights. The six always sum to 15.'],
  ['nasa_tlx.csv', 'MentalWeighted .. FrustrationWeighted', '0..100', 'rating x weight / 15, with Performance reverse-coded: each dimension\'s contribution to the overall score, so the six add up to OverallScore. Report this profile, not only the total.'],
  ['nasa_tlx.csv', 'Weights_Sum', 'integer', 'Sanity check, must be 15.'],
  ['nasa_tlx.csv', 'OverallScore', '0..100', 'Weighted workload score: sum of rating x weight / 15, with Performance reverse-coded.'],
  ['nasa_tlx.csv', 'RTLX', '0..100', 'Raw TLX: plain mean of the six subscales, no weights, with Performance reverse-coded. Widely reported in the workload literature and comparable across studies.'],
  ['nasa_tlx.csv', 'NASA_Submitted', 'TRUE | FALSE', 'FALSE when no questionnaire was stored for the dossier. Every value of the row is then empty: treat it as missing, never as 0. A real NASA-TLX always has weights summing to 15.'],

  ['rule_events.csv', '(row per mark)', '-', 'Every rule mark the participant made, in order, with its timing. This is what makes the resumption lag computable.'],
  ['rule_events.csv', 'Sequence', 'integer', '1-based order of the mark within the case.'],
  ['rule_events.csv', 'Rule_ID', 'rule_1..rule_6', 'Rule the mark was set on.'],
  ['rule_events.csv', 'Mark', 'PASS | DENIED', 'The value set by this event. A rule can appear more than once if it was revised.'],
  ['rule_events.csv', 'Lap_Number', 'integer', 'Which continuous work stretch the mark happened in.'],
  ['rule_events.csv', 'Elapsed_Ms', 'milliseconds', 'Total time on the case at the moment of the mark, across every lap.'],
  ['rule_events.csv', 'Since_Resume_Ms', 'milliseconds', 'Time since the current lap began. On the first mark of a lap that resumes the case (Is_Resumption in case_laps.csv) this IS the resumption lag.'],
  ['rule_events.csv', 'Is_First_Of_Lap', 'TRUE | FALSE', 'Filter on this, and on the laps with Is_Resumption TRUE in case_laps.csv, to get the resumption lags directly.'],
  ['rule_events.csv', 'Is_Revision', 'TRUE | FALSE', 'The rule already carried a different mark, including a mark made before an interruption.'],
  ['rule_events.csv', 'Occurred_At', 'ISO 8601 UTC', 'Wall-clock time of the click (browser clock). Use it to align the mark with physiological recordings. Empty for data recorded before this column existed.'],

  ['events.csv', '(row per event)', '-', 'Everything that happened in the participant session, in time order: the log that reconstructs a session and aligns it with the UI log, the ECG and the gaze. Dossier, case and lap are the ones in progress when the event happened. A dossier picked from the list with none in progress sits in the dossier picked, so warmup events carry Phase = WARMUP. The start and end of the experiment sit in no dossier.'],
  ['events.csv', 'Event_Type', PARTICIPANT_EVENT_TYPES.join(' | '), 'Closed vocabulary; each type is described below. A cancelled change is DOSSIER_CHOSEN + DOSSIER_CHANGE_CANCELLED, never DOSSIER_SUSPENDED.'],
  ...PARTICIPANT_EVENT_TYPES.map((type): Entry => ['events.csv', `Event_Type = ${type}`, '-', PARTICIPANT_EVENT_MEANINGS[type]]),
  ['events.csv', 'Occurred_At', 'ISO 8601 UTC', 'Wall-clock time of the event, from the browser clock, the same clock as Lap_Started_At and the Occurred_At of rule_events.csv. EXPERIMENT_STARTED alone is taken by the server. Events at the same instant are listed in the order they happen.'],
  ['events.csv', 'Case_Number', 'text', 'Case in progress when the event happened. Empty outside any dossier.'],
  ['events.csv', 'Lap_Number', 'integer', 'Lap in progress on that case, as in case_laps.csv. Empty outside any dossier.'],
  ['events.csv', 'Detail', 'text', 'DOSSIER_CHOSEN, DOSSIER_CHANGE_CANCELLED, DOSSIER_CHANGE_CONFIRMED: Dossier_Key of the dossier picked. VERDICT: APPROVE | REJECT. RATING_CONFIRMED: the mental-effort rating, 1-9. DOSSIER_SUSPENDED: LOGOUT when the participant logged out mid-case. Empty otherwise.'],

  ['conditions.csv', '(row per cell)', '-', 'One row per cell of the 2x2 the participant lived, averaged over the three calls. The table the design is about. Every dossier of a cell has the same Case_Set.'],
  ['conditions.csv', 'N_Dossiers', 'integer', 'Dossiers in the cell, one per call: 3.'],
  ['conditions.csv', 'N_Cases', 'integer', 'Cases of those dossiers, answered or not: 3 per dossier.'],
  ['conditions.csv', 'Rule_Accuracy', '0..1', 'Mean Case_Accuracy across every case of the cell.'],
  ['conditions.csv', 'Case_Level_Accuracy', '0..1', 'Fraction of cases fully correct in the cell.'],
  ['conditions.csv', 'Mean_TimeSpent_Ms', 'milliseconds', 'Mean case time in the cell.'],
  ['conditions.csv', 'Hits .. Correct_Rejections', 'integer', 'Hits, Misses, False_Alarms and Correct_Rejections of the cases of the cell, added up. Each one as in cases.csv.'],
  ['conditions.csv', 'Mean_Mental_Effort', '1..9', 'Mean Mental_Effort, the 1-9 mental-effort rating, across the rated cases of the cell: unrated cases are left out. Empty when no case of the cell has a rating.'],
  ['conditions.csv', 'Mean_NASA_TLX', '0..100', 'Mean overall workload of the dossiers in the cell that have a NASA-TLX; missing questionnaires are left out.'],
  ['conditions.csv', 'Cases_Interrupted', 'integer', 'Cases of the cell that were suspended by a change of dossier and resumed at least once.'],

  ['global.csv', 'Global_Rule_Accuracy', '0..1', 'All correct rules over all rules of the experimental dossiers (warmup excluded). NOTE: pools raw counts, so each Difficult dossier (18 rules) weighs twice an Easy one (9 rules).'],
  ['global.csv', 'Global_Rule_Accuracy_Balanced', '0..1', 'Mean of the per-dossier rule accuracies, so every cell of the design counts the same. Prefer this one.'],
  ['global.csv', 'Correct_Rules', 'integer', 'Rules judged correctly in the 36 experimental cases, warmup excluded: Correct_Rules of the experimental dossiers added up. The leaderboard ranks by it (ADR 0005). Empty in a partial export.'],
  ['global.csv', 'Total_Rules', 'integer', 'Rules of the answered experimental cases: 162 for a participant who finished. Global_Rule_Accuracy is Correct_Rules / Total_Rules. Empty in a partial export.'],
  ['global.csv', 'Total_Time_Ms', 'milliseconds', 'Time on the 36 experimental cases, warmup excluded: Time_Ms of the experimental dossiers added up, the time spent on the cases, not the length of the experiment. On a tie in Correct_Rules, the leaderboard puts the lower one first, and then the earlier Experiment_Finished_At. Empty in a partial export.'],
  ['global.csv', 'Experiment_Finished_At', 'ISO 8601 UTC', 'When the experiment ended, every dossier done, by the server clock. The export folder is named after it; EXPERIMENT_FINISHED in events.csv is the same moment by the browser clock.'],
  ['global.csv', 'App_Version', 'text', 'Build of the application that produced this dataset.'],
  ['global.csv', 'Dossiers_Version', 'text', 'Fingerprint of the material served: it changes with the names of the dossiers and the statement of their rules, not with the text of the cases, so a change only in a note leaves it as it was. Tells apart datasets collected with different rules.'],

  ['full_experiment.csv', '(row per case)', '-', 'One row per experimental case, 36 for a participant who finished; the warmup is left out. The data of each dossier is repeated on its three cases, so the file can be analysed as it is, without reshaping, e.g. df.groupby("Condition")["Mental_Effort"].mean(). A column with the same name as in cases.csv or dossiers.csv means the same, except Correct_Rules, Total_Rules and Time_Ms, which are those of the case, not of its dossier; they and the renamed ones are explained below. Everything else (the signal-detection counts Hits .. Correct_Rejections, rule by rule, laps, NASA-TLX weights, the questionnaire, the akin sentences) stays in the other files: join on Participant_ID and Case_Number.'],
  ['full_experiment.csv', 'Dossier_Order', 'integer 1..12', 'Rank of the dossier among the experimental ones by Session_Started_At: the order the participant lived them. Presentation_Order in the other files also counts the warmup dossiers. Empty for a dossier never started.'],
  ['full_experiment.csv', 'Trial_Number', 'integer 1..36', 'Running index of the case among the experimental ones, in the order the participant met them: by Case_Started_At, so in a block with interruptions it does not follow the order of the dossiers. Trial_Number in the other files also counts the warmup cases. Empty, like Dossier_Order, for the cases of a dossier never started, which come last.'],
  ['full_experiment.csv', 'Decision_Correct', 'TRUE | FALSE', 'DecisionCorrect of cases.csv: Decision matches Correct_Decision.'],
  ['full_experiment.csv', 'Correct_Rules', 'integer', 'Correct_Rules_Count of cases.csv: rules marked correctly.'],
  ['full_experiment.csv', 'Wrong_Rules', 'integer', 'Rules marked wrongly: Total_Rules - Correct_Rules. Breached rules left as PASS and rules that hold but were marked DENIED alike (Misses + False_Alarms of cases.csv).'],
  ['full_experiment.csv', 'Total_Rules', '3 | 6', 'Total_Rules_Count of cases.csv: rules in the dossier.'],
  ['full_experiment.csv', 'Marked_Failed_Rule_IDs', '";"-separated', 'Breached_Rule_IDs of cases.csv: the rules the participant marked DENIED. Failed_Rule_IDs are the rules the case actually breaches.'],
  ['full_experiment.csv', 'Wrong_Rule_IDs', '";"-separated', 'The rules the participant marked wrongly, whichever way: the ones counted in Wrong_Rules.'],
  ['full_experiment.csv', 'Time_Ms', 'milliseconds', 'TimeSpent_Ms of cases.csv: sum of the case laps.'],
  ['full_experiment.csv', 'Laps', 'integer', 'Laps_Count of cases.csv: continuous stretches of work on the case.'],
  ['full_experiment.csv', 'Case_Started_At', 'ISO 8601 UTC', 'When the participant opened the case: start of its first lap, by the browser clock, the clock of events.csv. Empty for data recorded before lap times existed.'],
  ['full_experiment.csv', 'Case_Finished_At', 'ISO 8601 UTC', 'When the verdict closed the case: end of its last lap, by the browser clock. Empty when the case has no verdict.'],
  ['full_experiment.csv', 'Case_Duration_Ms', 'milliseconds', 'Case_Finished_At - Case_Started_At: wall-clock duration of the case, including the time away from it while it was suspended. Time_Ms is the time working on it. Empty when either time is.'],
  ['full_experiment.csv', 'Suspended_At', 'ISO 8601 UTC', 'When the case was left for an interruption: end of the lap that ended with the change of dossier the case was later resumed from (Is_Resumption in case_laps.csv). The first one if there were more. Empty when the case was never interrupted.'],
  ['full_experiment.csv', 'Resumed_At', 'ISO 8601 UTC', 'When the participant came back to the case after Suspended_At: start of the lap that resumes it. Resumption_Lag_Ms runs from here. Empty when the case was never interrupted.'],
  ['full_experiment.csv', 'Suspensions', 'integer', 'Times the case was suspended by a change of dossier and resumed; Interrupted is TRUE when it is above 0. A reload or a logout does not count. Each lap, with its times, is in case_laps.csv.'],
  ['full_experiment.csv', 'NASA_MentalDemand .. NASA_Frustration', '0..100', 'NASA-TLX subscale ratings of the dossier, as given, repeated on its three cases: MentalDemand .. Frustration of nasa_tlx.csv. NASA_Performance is the perceived success as answered, not reverse-coded. Empty when the dossier has no NASA-TLX, never 0.'],
  ['full_experiment.csv', 'RTLX', '0..100', 'RTLX of nasa_tlx.csv: plain mean of the six subscales, with Performance reverse-coded. Empty when the dossier has no NASA-TLX.'],
  ['full_experiment.csv', 'TLX_Weighted', '0..100', 'OverallScore of nasa_tlx.csv: weighted workload score, with Performance reverse-coded. Empty when the dossier has no NASA-TLX.']
]

const ENTRIES: Entry[] = [...SHARED, ...PER_FILE]

export function buildCodebookCsv(): string {
  const headers = ['File', 'Column', 'Unit_Or_Values', 'Description']
  const lines = [headers.map(csvCell).join(',')]
  for (const entry of ENTRIES) {
    lines.push(entry.map(csvCell).join(','))
  }
  return BOM + lines.join('\n')
}

/** A column of the export as the codebook explains it. */
export type CodebookEntry = { file: string; column: string; unit: string; description: string }

/** Units of the columns that are times: clock times and durations. */
const TIME_UNITS = ['ISO 8601 UTC', 'milliseconds', 'seconds']

/**
 * "How to read this report", the guide of the PDF. It is the codebook itself, so the report
 * and the CSV files never disagree, and an entry added to the codebook shows in the guide too.
 */
export type ReportGuide = {
  /** The times of every file, clock times and durations, in the order of the codebook. */
  times: CodebookEntry[]
  /** The other fields, grouped by file, in the order of the codebook. */
  fields: { file: string; entries: CodebookEntry[] }[]
}

export function buildReportGuide(): ReportGuide {
  const entries = ENTRIES.map(([file, column, unit, description]): CodebookEntry => ({ file, column, unit, description }))
  const isTime = (entry: CodebookEntry) => TIME_UNITS.includes(entry.unit)
  const fields: ReportGuide['fields'] = []
  for (const entry of entries.filter(e => !isTime(e))) {
    let group = fields.find(g => g.file === entry.file)
    if (!group) {
      group = { file: entry.file, entries: [] }
      fields.push(group)
    }
    group.entries.push(entry)
  }
  return { times: entries.filter(isTime), fields }
}

export function buildReadme(participantId: string, generatedAt: string, partial = false): string {
  return [
    `Experiment export - ${participantId}`,
    `Generated: ${generatedAt}`,
    ...(partial
      ? ['PARTIAL: the participant had not finished the experiment when this export was generated.']
      : []),
    '',
    'FILES',
    '  baseline.csv          one row: demographics and pre-task state',
    '  dossiers.csv          one row per dossier (session, accuracy, workload)',
    '  cases.csv             one row per case  <- main analysis unit',
    '  case_rules.csv        one row per rule judgement (hit/miss/false alarm)',
    '  case_laps.csv         one row per continuous work stretch (interruptions)',
    '  nasa_tlx.csv          one row per dossier: workload ratings, weights, RTLX',
    '  rule_events.csv       one row per rule mark, with timing  <- resumption lag',
    '  events.csv            one row per event of the participant session (dossier',
    '                        changes, verdicts, ratings, NASA-TLX, time up,',
    '                        reloads), with its UTC time  <- align with ECG/gaze',
    '  conditions.csv        one row per cell of the 2x2 design',
    '  global.csv            one row: whole-experiment summary and versions',
    '  full_experiment.csv   one row per experimental case, with the essentials:',
    '                        ready to analyse as it is, no warmup',
    '  full_experiment.xlsx  the same rows, to look at in Excel with a double click',
    '  codebook.csv          what every column means and its unit',
    '  full_experiment.pdf   readable report of the session',
    '  full_experiment.zip   every other file of the folder, this README and the PDF',
    '                        included, in a single file',
    '',
    'DESIGN',
    '  2x2 within-subject: Difficulty (Easy 3 rules / Difficult 6 rules)',
    '  x Interruption (NI not interleaved / I interleaved).',
    '  Each cell contains the three calls, 3 cases each.',
    '  Counterbalancing: each call and difficulty has two case sets, and the',
    '  Version (A/B) of the participant decides which one is interrupted.',
    '  Interruption and Condition are the ones the participant lived; the',
    '  NI/I segment of Dossier_Key and Case_Number is the case set.',
    '  Filter Phase == "EXPERIMENTAL" to drop the warmup dossiers.',
    '',
    'READING THE FILES',
    '  UTF-8 with BOM, comma separated, every field quoted.',
    '  Lists of rule ids are ";"-separated.',
    '  Join on Participant_ID + Dossier_OrderIndex + Case_Number.',
    '  full_experiment.xlsx is for looking at the data in Excel; analyse the CSVs.',
    '  An Excel set to Spanish (list separator ";") puts each row of a CSV',
    '  opened with a double click in a single column. Open the CSV from',
    '  Data > Get Data > From Text/CSV (Datos > Obtener datos > Desde texto/CSV),',
    '  with comma as the delimiter.',
    '',
    'ONE THING TO WATCH',
    '  - Dossier_OrderIndex is the seed order, not the order the participant',
    '    worked in. Use Presentation_Order.'
  ].join('\n')
}
