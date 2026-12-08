/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  buildAllNormalizedCsvs,
  buildRuleEventsCsv,
  buildCasesCsv,
  buildCaseRulesCsv,
  buildCaseLapsCsv,
  buildDossiersCsv,
  buildConditionsCsv,
  buildEventsCsv,
  buildGlobalCsv
} = require('./export-normalized')
const { ALL_FILES, buildCodebookCsv, buildReportGuide } = require('./export-codebook')

const BOM = '﻿'

const nasa = {
  mentalDemand: 70, physicalDemand: 20, temporalDemand: 60, performance: 40, effort: 65, frustration: 30,
  mentalWeight: 5, physicalWeight: 0, temporalWeight: 4, performanceWeight: 3, effortWeight: 2, frustrationWeight: 1,
  overallScore: 52.66666666666666
}

function makeCase (caseNumber, opts = {}) {
  return {
    caseNumber,
    decision: opts.decision ?? 'REJECT',
    verdictMode: 'ONE_OR_MORE_RULES_WERE_BREACHED',
    breachedRuleIds: opts.breached ?? ['rule_2'],
    timeSpentSecs: opts.secs ?? 12,
    timeSpentMs: opts.ms ?? 12480,
    mentalEffort: 'mentalEffort' in opts ? opts.mentalEffort : 6,
    correctDecision: opts.correctDecision ?? 'REJECT',
    failedRule: opts.failedRule ?? 'rule_2, rule_3',
    correctRulesCount: 2,
    totalRulesCount: 3,
    caseAccuracy: opts.accuracy ?? 0.6667,
    lapsCount: opts.laps?.length ?? 1,
    laps: opts.laps ?? [{ lapNumber: 1, sessionTimeMs: 12480, sessionTimeSecs: 12 }],
    decisionCorrect: true,
    rulesCorrect: false,
    isCorrect: false,
    interruptionFlag: opts.interrupted ?? false,
    markEvents: opts.markEvents,
    remainingTime: 100,
    createdAt: '2026-01-01T10:00:00.000Z',
    ruleResults: opts.ruleResults ?? [
      { ruleId: 'rule_1', userMark: 'PASS', correctMark: 'PASS', isCorrect: true, panelPosition: 3 },
      { ruleId: 'rule_2', userMark: 'DENIED', correctMark: 'DENIED', isCorrect: true, panelPosition: 1 },
      { ruleId: 'rule_3', userMark: 'PASS', correctMark: 'DENIED', isCorrect: false, panelPosition: 2 }
    ],
    visibleData: 'The host group is "international".',
    attachments: ''
  }
}

/** A participant of `version` with one warmup dossier and two experimental ones: set 2 of IntPhD Easy and set 1 of IntPhD Difficult. */
function makeInput (version = 'A') {
  return {
    participantId: 'p1',
    version,
    baselineQuestionnaire: {
      age: 30, gender: 'F', motherLanguage: 'es', study: 'CS', work: 'w', computerUse: 'u',
      dominantHand: 'R', wearGlasses: 'N', drowsiness: '0', hunger: '0', timeSinceSmoke: '',
      timeSinceCaffeine: '', timeSinceAlcohol: '', timeSinceActivity: '', timeSinceStress: ''
    },
    globalAccuracy: 0.5683,
    totalCorrectRules: 6,
    totalRules: 9,
    totalTimeMs: 37440,
    experimentFinishedAt: '2026-01-01T12:00:00.000Z',
    appVersion: 'abc1234',
    dossiersVersion: 'def5678',
    dossiers: [
      {
        orderIndex: 0,
        dossierKey: 'W_T_1',
        dossierName: 'Exp 10-001 LibExt',
        sessionStatus: 'COMPLETED',
        elapsedTimeSecs: 30,
        startedAt: '2026-01-01T09:00:00.000Z',
        finishedAt: '2026-01-01T09:00:30.000Z',
        remainingTime: 150,
        correctRules: 2,
        totalRules: 3,
        timeMs: 12480,
        cases: [makeCase('W1.1')],
        nasaTlx: nasa
      },
      {
        // Seed index 5 but started FIRST of the experimental ones.
        orderIndex: 5,
        dossierKey: '1_E_I_International Mobility (Ph.D.)',
        dossierName: 'Exp 24-003 IntPhD',
        sessionStatus: 'COMPLETED',
        elapsedTimeSecs: 120,
        startedAt: '2026-01-01T10:00:00.000Z',
        finishedAt: '2026-01-01T10:02:00.000Z',
        remainingTime: 60,
        dossierAccuracy: 0.3333,
        correctRules: 4,
        totalRules: 6,
        timeMs: 24960,
        cases: [
          makeCase('1_E_I_1.1', {
            interrupted: true,
            laps: [
              { lapNumber: 1, sessionTimeMs: 5200, sessionTimeSecs: 5 },
              { lapNumber: 2, sessionTimeMs: 7280, sessionTimeSecs: 7 }
            ],
            markEvents: [
              { ruleId: 'rule_1', mark: 'PASS', sequence: 1, elapsedMs: 1800, sinceResumeMs: 1800, lapNumber: 1, isRevision: false },
              { ruleId: 'rule_2', mark: 'PASS', sequence: 2, elapsedMs: 4100, sinceResumeMs: 4100, lapNumber: 1, isRevision: false },
              // back after the interruption: 3.4s before touching anything
              { ruleId: 'rule_2', mark: 'DENIED', sequence: 3, elapsedMs: 8600, sinceResumeMs: 3400, lapNumber: 2, isRevision: true },
              { ruleId: 'rule_3', mark: 'PASS', sequence: 4, elapsedMs: 11200, sinceResumeMs: 6000, lapNumber: 2, isRevision: false }
            ]
          }),
          makeCase('1_E_I_1.2')
        ],
        nasaTlx: nasa
      },
      {
        orderIndex: 4,
        dossierKey: '1_D_NI_International Mobility (Ph.D.)',
        dossierName: 'Exp 24-002 IntPhD',
        sessionStatus: 'COMPLETED',
        elapsedTimeSecs: 180,
        startedAt: '2026-01-01T11:00:00.000Z',
        finishedAt: '2026-01-01T11:03:00.000Z',
        remainingTime: 0,
        dossierAccuracy: 0,
        correctRules: 2,
        totalRules: 3,
        timeMs: 12480,
        cases: [makeCase('1_D_NI_1.1', { accuracy: 0.5 })],
        nasaTlx: nasa
      }
    ]
  }
}

const withoutBom = text => (text.startsWith(BOM) ? text.slice(1) : text)

function parseCsv (text) {
  const clean = withoutBom(text)
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i++ } else { inQuotes = false }
      } else cell += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  row.push(cell)
  rows.push(row)
  const [headers, ...body] = rows
  return body.filter(r => r.length === headers.length).map(r =>
    Object.fromEntries(headers.map((h, i) => [h, r[i]]))
  )
}

/** The column names of a CSV, from its header line. */
function csvHeaders (text) {
  return withoutBom(text).split('\n')[0].split(',').map(cell => cell.slice(1, -1))
}

/** The codebook as it ships, one [File, Column, Unit_Or_Values, Description] per row. */
function codebookRows () {
  return parseCsv(buildCodebookCsv()).map(r => [r.File, r.Column, r.Unit_Or_Values, r.Description])
}

/** The description the codebook gives a column of a file. */
function codebookDescription (file, column) {
  const row = codebookRows().find(r => r[0] === file && r[1] === column)
  assert.ok(row, `codebook lacks ${file} ${column}`)
  return row[3]
}

/** Every entry of the guide of the PDF: its times, then the fields of each file. */
function guideEntries (guide = buildReportGuide()) {
  return [...guide.times, ...guide.fields.flatMap(f => f.entries)]
}

test('every CSV starts with a UTF-8 BOM so Excel reads accents correctly', () => {
  const files = buildAllNormalizedCsvs(makeInput(), 'p1_20260101')
  for (const [key, file] of Object.entries(files)) {
    assert.ok(file.content.startsWith(BOM), `${key} (${file.name}) has no BOM`)
  }
})

test('the discarded end-questionnaire and ICI files are no longer emitted', () => {
  const files = buildAllNormalizedCsvs(makeInput(), 'p1_20260101')
  const names = Object.values(files).map(f => f.name).join(' ')
  assert.ok(!names.includes('end_questionnaire'), names)
  assert.ok(!names.includes('_ici.csv'), names)
})

test('cases.csv carries the 2x2 factors as real columns', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  const easy = rows.find(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(easy.Phase, 'EXPERIMENTAL')
  assert.equal(easy.Call, '1')
  assert.equal(easy.Call_Label, 'IntPhD')
  assert.equal(easy.Difficulty, 'E')
  assert.equal(easy.Interruption, 'I')
  assert.equal(easy.Condition, 'E_I')
  assert.equal(easy.Rules_Count, '3')
  assert.equal(easy.Case_Index, '1')

  const hard = rows.find(r => r.Case_Number === '1_D_NI_1.1')
  assert.equal(hard.Difficulty, 'D')
  assert.equal(hard.Interruption, 'NI')
  assert.equal(hard.Rules_Count, '6')

  const warmup = rows.find(r => r.Case_Number === 'W1.1')
  assert.equal(warmup.Phase, 'WARMUP')
  assert.equal(warmup.Condition, '')
})

test('the same dossier is lived without interruptions in one version and with them in the other', () => {
  const caseIn = version => parseCsv(buildCasesCsv(makeInput(version))).find(r => r.Case_Number === '1_E_I_1.1')
  const a = caseIn('A')
  const b = caseIn('B')
  assert.equal(a.Case_Set, '2')
  assert.equal(b.Case_Set, '2')
  assert.deepEqual([a.Version, a.Interruption, a.Condition], ['A', 'I', 'E_I'])
  assert.deepEqual([b.Version, b.Interruption, b.Condition], ['B', 'NI', 'E_NI'])
})

test('conditions.csv groups the dossiers by the condition the participant lived', () => {
  const cells = version => parseCsv(buildConditionsCsv(makeInput(version)))
    .map(r => [r.Condition, r.Interruption, r.Version, r.Case_Set])
    .sort()
  assert.deepEqual(cells('A'), [['D_NI', 'NI', 'A', '1'], ['E_I', 'I', 'A', '2']])
  assert.deepEqual(cells('B'), [['D_I', 'I', 'B', '1'], ['E_NI', 'NI', 'B', '2']])
})

test('every file that carries the factors carries the version and the case set, and global.csv the version', () => {
  const files = Object.values(buildAllNormalizedCsvs(makeInput('B'), 'p1'))
  const withFactors = files.filter(f => csvHeaders(f.content).includes('Condition'))
  assert.deepEqual(withFactors.map(f => f.name.replace(/^p1_/, '')).sort(), [
    'case_laps.csv', 'case_rules.csv', 'cases.csv', 'conditions.csv', 'dossiers.csv',
    'events.csv', 'nasa_tlx.csv', 'rule_events.csv'
  ])
  for (const file of withFactors) {
    assert.ok(csvHeaders(file.content).includes('Version'), `${file.name} has no Version`)
    assert.ok(csvHeaders(file.content).includes('Case_Set'), `${file.name} has no Case_Set`)
  }
  const global = files.find(f => f.name.endsWith('global.csv'))
  assert.equal(parseCsv(global.content)[0].Version, 'B')
})

test('the warmup carries the version but no case set', () => {
  const warmup = parseCsv(buildCasesCsv(makeInput('B'))).find(r => r.Case_Number === 'W1.1')
  assert.deepEqual([warmup.Version, warmup.Case_Set, warmup.Interruption], ['B', '', ''])
})

test('the code name of a dossier does not change with the version', () => {
  const names = version => parseCsv(buildDossiersCsv(makeInput(version))).map(r => [r.Dossier_Key, r.Dossier_Name])
  assert.deepEqual(names('A'), names('B'))
})

test('Presentation_Order reflects when the participant actually started, not orderIndex', () => {
  const rows = parseCsv(buildDossiersCsv(makeInput()))
  const byKey = Object.fromEntries(rows.map(r => [r.Dossier_Key, r]))
  assert.equal(byKey['W_T_1'].Dossier_OrderIndex, '0')
  assert.equal(byKey['W_T_1'].Presentation_Order, '1')
  // seed index 5 but worked on before seed index 4
  assert.equal(byKey['1_E_I_International Mobility (Ph.D.)'].Dossier_OrderIndex, '5')
  assert.equal(byKey['1_E_I_International Mobility (Ph.D.)'].Presentation_Order, '2')
  assert.equal(byKey['1_D_NI_International Mobility (Ph.D.)'].Dossier_OrderIndex, '4')
  assert.equal(byKey['1_D_NI_International Mobility (Ph.D.)'].Presentation_Order, '3')
})

test('rule id lists use ";" everywhere, never a bare comma', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  const row = rows.find(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(row.Failed_Rule_IDs, 'rule_2;rule_3')
  assert.equal(row.Breached_Rule_IDs, 'rule_2')
  assert.ok(!row.Failed_Rule_IDs.includes(','))
})

test('Attachments is empty, not a double-escaped pair of quotes', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  for (const row of rows) {
    assert.equal(row.Attachments, '', `got ${JSON.stringify(row.Attachments)}`)
  }
})

test('cases.csv reports milliseconds alongside the rounded seconds', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  const interrupted = rows.find(r => r.Case_Number === '1_E_I_1.1')
  // 5200 + 7280 ms of actual work, which the seconds column rounds away
  assert.equal(interrupted.TimeSpent_Ms, '12480')
  assert.equal(interrupted.Laps_Count, '2')
})

test('cases.csv splits errors into misses and false alarms', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  const row = rows.find(r => r.Case_Number === '1_E_I_1.1')
  // rule_1 correct rejection, rule_2 hit, rule_3 breached but not flagged -> miss
  assert.equal(row.Hits, '1')
  assert.equal(row.Misses, '1')
  assert.equal(row.False_Alarms, '0')
  assert.equal(row.Correct_Rejections, '1')
})

test('case_rules.csv records the panel slot and the signal-detection outcome', () => {
  const rows = parseCsv(buildCaseRulesCsv(makeInput()))
  const row = rows.find(r => r.Case_Number === '1_E_I_1.1' && r.Rule_ID === 'rule_3')
  assert.equal(row.Panel_Position, '2')
  assert.equal(row.Outcome, 'MISS')
  assert.equal(rows.find(r => r.Case_Number === '1_E_I_1.1' && r.Rule_ID === 'rule_2').Outcome, 'HIT')
  assert.equal(rows.find(r => r.Case_Number === '1_E_I_1.1' && r.Rule_ID === 'rule_1').Outcome, 'CORRECT_REJECTION')
})

// #49: the properties of each item, for the analysis by logical form and by breach type.
test('case_rules.csv gives the logical form of each rule, and the breach type only when the rule is breached', () => {
  const input = makeInput()
  const c = input.dossiers.flatMap(d => d.cases).find(x => x.caseNumber === '1_E_I_1.1')
  c.ruleResults = [
    { ruleId: 'rule_1', userMark: 'PASS', correctMark: 'PASS', isCorrect: true, logicalForm: 'CONJUNCTION' },
    { ruleId: 'rule_2', userMark: 'DENIED', correctMark: 'DENIED', isCorrect: true, logicalForm: 'DISJUNCTION', breachType: 'CONTRADICTION' },
    { ruleId: 'rule_3', userMark: 'PASS', correctMark: 'DENIED', isCorrect: false, logicalForm: 'NEGATION', breachType: 'OMISSION' }
  ]
  const rows = parseCsv(buildCaseRulesCsv(input)).filter(r => r.Case_Number === '1_E_I_1.1')
  const byRule = Object.fromEntries(rows.map(r => [r.Rule_ID, [r.Logical_Form, r.Breach_Type]]))
  assert.deepEqual(byRule, {
    rule_1: ['CONJUNCTION', ''],
    rule_2: ['DISJUNCTION', 'CONTRADICTION'],
    rule_3: ['NEGATION', 'OMISSION']
  })
})

// #94: the link of each rule in the chain of its call, on each rule judgement.
test('case_rules.csv gives the chain position of each rule, the rules it inherits from, and the solution and type of the value it produces', () => {
  const input = makeInput()
  const c = input.dossiers.flatMap(d => d.cases).find(x => x.caseNumber === '1_E_I_1.1')
  c.ruleResults = [
    { ruleId: 'rule_1', userMark: 'PASS', correctMark: 'PASS', isCorrect: true, chainPosition: 1, inheritsFrom: [], producedValue: '5 meses completos', producedValueType: 'QUANTITY' },
    { ruleId: 'rule_2', userMark: 'PASS', correctMark: 'PASS', isCorrect: true, chainPosition: 2, inheritsFrom: ['rule_1'], producedValue: 'la Dra. Ruiz', producedValueType: 'IDENTITY' },
    { ruleId: 'rule_3', userMark: 'PASS', correctMark: 'PASS', isCorrect: true, chainPosition: 3, inheritsFrom: ['rule_2', 'rule_1'], producedValueType: 'IDENTITY' }
  ]
  const rows = parseCsv(buildCaseRulesCsv(input)).filter(r => r.Case_Number === '1_E_I_1.1')
  const byRule = Object.fromEntries(rows.map(r => [r.Rule_ID, [r.Chain_Position, r.Inherits_From, r.Produced_Value, r.Produced_Value_Type]]))
  assert.deepEqual(byRule, {
    rule_1: ['1', '', '5 meses completos', 'QUANTITY'],
    rule_2: ['2', 'rule_1', 'la Dra. Ruiz', 'IDENTITY'],
    rule_3: ['3', 'rule_2;rule_1', '', 'IDENTITY']
  })
  // A case without a chain (the warmup, the material before #94) leaves the four columns empty.
  const other = parseCsv(buildCaseRulesCsv(input)).find(r => r.Case_Number !== '1_E_I_1.1')
  assert.deepEqual([other.Chain_Position, other.Inherits_From, other.Produced_Value, other.Produced_Value_Type], ['', '', '', ''])
})

test('the codebook explains the chain columns of case_rules.csv', () => {
  const explained = codebookRows().filter(r => r[0] === 'case_rules.csv').map(r => r[1])
  for (const column of ['Chain_Position', 'Inherits_From', 'Produced_Value', 'Produced_Value_Type']) {
    assert.ok(explained.includes(column), `codebook lacks ${column}`)
    assert.ok(csvHeaders(buildCaseRulesCsv(makeInput())).includes(column), `case_rules.csv lacks ${column}`)
  }
})

// #92: the difficulty is how deep into the chain a dossier goes, and what that loads in
// working memory is how many inherited values are pending at a time.
test('the codebook describes the number of rules as the depth of the chain, with the values pending at a time in each level', () => {
  const rulesCount = codebookDescription(ALL_FILES, 'Rules_Count')
  assert.match(rulesCount, /depth of the chain/)
  assert.match(rulesCount, /3 in Easy \(rule_1\.\.rule_3\), with at most one inherited value pending at a time/)
  assert.match(rulesCount, /6 in Difficult \(rule_1\.\.rule_6\), with two pending at a time/)
  assert.match(codebookDescription(ALL_FILES, 'Difficulty'), /Rules_Count/)
})

// #92: the Easy dossiers of set 2 went from R4-R6 to R1-R3.
test('the codebook says that both Easy sets use R1-R3', () => {
  const caseSet = codebookDescription(ALL_FILES, 'Case_Set')
  assert.match(caseSet, /In Easy, both sets use rules R1-R3/)
  assert.doesNotMatch(caseSet, /R4-R6/)
})

// #92: in each call and difficulty, each active rule has as many akins of each sense, and
// an Easy dossier has three active rules for the six akins of its three notes.
test('the codebook gives the akins of each sense per active rule: two of each in Easy and one of each in Difficult', () => {
  const compliance = codebookDescription('cases.csv', 'Akin_Compliance_Rule_ID')
  assert.match(compliance, /each active rule has the same number of akins of each sense: two of each in Easy and one of each in Difficult/)
  assert.match(compliance, /each logical form has 12 akins of each sense/)
  assert.doesNotMatch(compliance, /each rule has one akin of each sense/)
})

// #113: the warmup dossiers have 1 rule (W_T_1) and 8 (W_T_2), and the material without
// akin noise is the warmup, not the baseline (the resting video of the aquarium).
test('the codebook and the guide of the PDF give the rules of the warmup and call it the warmup', () => {
  const totalRules = codebookRows().find(([file, column]) => file === 'cases.csv' && column === 'Total_Rules_Count')
  assert.ok(totalRules)
  assert.equal(totalRules[2], '3 | 6 (1 | 8 in the warmup)')
  for (const column of ['Akin_Breach_Rule_ID', 'Akin_Compliance_Rule_ID']) {
    const description = codebookDescription('cases.csv', column)
    assert.match(description, /the warmup/, column)
    assert.doesNotMatch(description, /baseline/, column)
  }
  const guide = guideEntries().filter(e => e.file === 'cases.csv')
  assert.equal(guide.find(e => e.column === 'Total_Rules_Count').unit, '3 | 6 (1 | 8 in the warmup)')
  for (const column of ['Akin_Breach_Rule_ID', 'Akin_Compliance_Rule_ID']) {
    const description = guide.find(e => e.column === column).description
    assert.match(description, /the warmup/, column)
    assert.doesNotMatch(description, /baseline/, column)
  }
})

// #99: the fingerprint hashes the name and the rules of each dossier served
// (fingerprintDossiers in src/lib/participant-export.ts), and the codebook said it also
// changed with the texts of the cases.
test('the codebook says the material fingerprint changes with the names of the dossiers and the statement of the rules, not with the text of the cases', () => {
  const fingerprint = codebookDescription('global.csv', 'Dossiers_Version')
  assert.match(fingerprint, /changes with the names of the dossiers and the statement of their rules/)
  assert.match(fingerprint, /not with the text of the cases/)
  assert.doesNotMatch(fingerprint, /case texts change/)
})

// So that false alarms can be traced to the akin noise of the note (#48), by the sense in
// which each akin lures (#60).
test('cases.csv names the rules the two akin sentences point to, the breach one and the compliance one, with their logical forms', () => {
  const input = makeInput()
  const c = input.dossiers.flatMap(d => d.cases).find(x => x.caseNumber === '1_E_I_1.1')
  c.akinBreachRuleId = 'rule_3'
  c.akinBreachRuleLogicalForm = 'NEGATION'
  c.akinComplianceRuleId = 'rule_1'
  c.akinComplianceRuleLogicalForm = 'CONJUNCTION'
  const rows = parseCsv(buildCasesCsv(input))
  const row = rows.find(r => r.Case_Number === '1_E_I_1.1')
  assert.deepEqual(
    [row.Akin_Breach_Rule_ID, row.Akin_Breach_Rule_Logical_Form, row.Akin_Compliance_Rule_ID, row.Akin_Compliance_Rule_Logical_Form],
    ['rule_3', 'NEGATION', 'rule_1', 'CONJUNCTION'])
  // A case without akin sentences that have a sense (older material, the baseline) leaves them empty.
  const other = rows.find(r => r.Case_Number !== '1_E_I_1.1')
  assert.deepEqual(
    [other.Akin_Breach_Rule_ID, other.Akin_Breach_Rule_Logical_Form, other.Akin_Compliance_Rule_ID, other.Akin_Compliance_Rule_Logical_Form],
    ['', '', '', ''])
})

// Each rule judgement carries the lure of the note on that rule, without joining tables (#60).
test('case_rules.csv gives the sense of the akin sentence that points to the rule, and nothing for the other rules', () => {
  const input = makeInput()
  const c = input.dossiers.flatMap(d => d.cases).find(x => x.caseNumber === '1_E_I_1.1')
  c.ruleResults = [
    { ruleId: 'rule_1', userMark: 'PASS', correctMark: 'PASS', isCorrect: true, akinLure: 'COMPLIANCE' },
    { ruleId: 'rule_2', userMark: 'DENIED', correctMark: 'DENIED', isCorrect: true },
    { ruleId: 'rule_3', userMark: 'DENIED', correctMark: 'PASS', isCorrect: false, akinLure: 'BREACH' }
  ]
  const rows = parseCsv(buildCaseRulesCsv(input)).filter(r => r.Case_Number === '1_E_I_1.1')
  assert.deepEqual(Object.fromEntries(rows.map(r => [r.Rule_ID, r.Akin_Lure])), {
    rule_1: 'COMPLIANCE',
    rule_2: '',
    rule_3: 'BREACH'
  })
  assert.equal(rows.find(r => r.Rule_ID === 'rule_3').Outcome, 'FALSE_ALARM')
})

test('conditions.csv gives one ready-made row per cell of the design', () => {
  const rows = parseCsv(buildConditionsCsv(makeInput()))
  const conditions = rows.map(r => r.Condition).sort()
  assert.deepEqual(conditions, ['D_NI', 'E_I'])
  const ei = rows.find(r => r.Condition === 'E_I')
  assert.equal(ei.N_Cases, '2')
  assert.equal(ei.Rules_Count, '3')
  // warmup must not leak into the design cells
  assert.ok(!rows.some(r => r.Condition === ''))
})

test('global.csv separates pooled from balanced rule accuracy', () => {
  const rows = parseCsv(buildGlobalCsv(makeInput()))
  const row = rows[0]
  assert.equal(row.Global_Rule_Accuracy, '0.5683')
  // E_I mean 0.6667, D_NI mean 0.5 -> balanced 0.5834, unlike the pooled figure
  assert.equal(row.Global_Rule_Accuracy_Balanced, '0.5834')
  assert.equal(row.App_Version, 'abc1234')
  assert.equal(row.Dossiers_Version, 'def5678')
})

test('global.csv gives the correct rules, the rules and the time in milliseconds of the experimental cases', () => {
  const csv = buildGlobalCsv(makeInput())
  const row = parseCsv(csv)[0]
  assert.deepEqual([row.Correct_Rules, row.Total_Rules, row.Total_Time_Ms], ['6', '9', '37440'])
  assert.ok(!csvHeaders(csv).includes('Total_Time_Secs'), 'Total_Time_Secs added up truncated seconds')
})

test('NASA-TLX exports weighted subscales and a rounded overall score', () => {
  const files = buildAllNormalizedCsvs(makeInput(), 'p1')
  const rows = parseCsv(files.nasaTlx.content)
  const row = rows.find(r => r.Dossier_Key === '1_E_I_International Mobility (Ph.D.)')
  assert.equal(row.OverallScore, '52.67')
  assert.equal(row.Weights_Sum, '15')
  assert.equal(row.MentalWeighted, '23.33') // 70 * 5 / 15
  assert.equal(row.Condition, 'E_I')
})

test('cases.csv exposes the resumption lag and the opening latency', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  const interrupted = rows.find(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(interrupted.First_Action_Ms, '1800')
  assert.equal(interrupted.Resumption_Lag_Ms, '3400')
  assert.equal(interrupted.Mark_Revisions, '1')

  // A case that was never interrupted has no lag to report.
  const clean = rows.find(r => r.Case_Number === '1_E_I_1.2')
  assert.equal(clean.Resumption_Lag_Ms, '')
})

test('rule_events.csv flags the first mark of every resumed lap', () => {
  const rows = parseCsv(buildRuleEventsCsv(makeInput()))
  const events = rows.filter(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(events.length, 4)
  const resumption = events.find(r => r.Lap_Number === '2' && r.Is_First_Of_Lap === 'TRUE')
  assert.equal(resumption.Since_Resume_Ms, '3400')
  assert.equal(resumption.Sequence, '3')
  assert.equal(resumption.Is_Revision, 'TRUE')
})

test('a resumed lap with every rule already marked takes the verdict as its first action', () => {
  const input = makeInput()
  // All three rules marked before the interruption; on return the marks are restored
  // and the participant only gives the verdict, 2.1s later.
  input.dossiers[1].cases[0] = makeCase('1_E_I_1.1', {
    interrupted: true,
    laps: [
      { lapNumber: 1, sessionTimeMs: 6000, sessionTimeSecs: 6 },
      { lapNumber: 2, sessionTimeMs: 2100, sessionTimeSecs: 2 }
    ],
    markEvents: [
      { ruleId: 'rule_1', mark: 'PASS', sequence: 1, elapsedMs: 1500, sinceResumeMs: 1500, lapNumber: 1, isRevision: false },
      { ruleId: 'rule_2', mark: 'DENIED', sequence: 2, elapsedMs: 3000, sinceResumeMs: 3000, lapNumber: 1, isRevision: false },
      { ruleId: 'rule_3', mark: 'PASS', sequence: 3, elapsedMs: 5000, sinceResumeMs: 5000, lapNumber: 1, isRevision: false }
    ]
  })
  const row = parseCsv(buildCasesCsv(input)).find(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(row.First_Action_Ms, '1500')
  assert.equal(row.Resumption_Lag_Ms, '2100')
})

test('First_Action_Ms only measures the opening lap', () => {
  const input = makeInput()
  // Interrupted before touching anything: there is no opening latency, and the first
  // mark after coming back is a resumption lag, not a first action.
  input.dossiers[1].cases[0] = makeCase('1_E_I_1.1', {
    interrupted: true,
    laps: [
      { lapNumber: 1, sessionTimeMs: 4000, sessionTimeSecs: 4 },
      { lapNumber: 2, sessionTimeMs: 9000, sessionTimeSecs: 9 }
    ],
    markEvents: [
      { ruleId: 'rule_1', mark: 'PASS', sequence: 1, elapsedMs: 6500, sinceResumeMs: 2500, lapNumber: 2, isRevision: false }
    ]
  })
  const row = parseCsv(buildCasesCsv(input)).find(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(row.First_Action_Ms, '')
  assert.equal(row.Resumption_Lag_Ms, '2500')
})

// A reload or a logout also opens a new lap, but nothing interrupted the case: with the
// event log, only the lap that follows a change of dossier resumes it.
test('with the event log, only the lap after a change of dossier is a resumption; the lap after a reload is not', () => {
  const input = makeInput()
  const d = input.dossiers[1]
  const c = d.cases[0]
  const at = second => `2026-01-01T10:00:${String(second).padStart(2, '0')}.000Z`
  input.events = [
    { type: 'PAGE_RELOADED', occurredAt: at(5), dossierOrderIndex: d.orderIndex, caseNumber: c.caseNumber, lapNumber: 1, detail: null },
    { type: 'VERDICT', occurredAt: at(20), dossierOrderIndex: d.orderIndex, caseNumber: c.caseNumber, lapNumber: 2, detail: 'REJECT' }
  ]
  const reloaded = parseCsv(buildCaseLapsCsv(input)).filter(r => r.Case_Number === c.caseNumber)
  assert.deepEqual(reloaded.map(r => [r.Lap_Number, r.Lap_End_Reason, r.Is_Resumption]), [['1', 'RELOAD', 'FALSE'], ['2', 'VERDICT', 'FALSE']])
  const notInterrupted = parseCsv(buildCasesCsv(input)).find(r => r.Case_Number === c.caseNumber)
  assert.deepEqual([notInterrupted.Interrupted, notInterrupted.Resumption_Lag_Ms], ['FALSE', ''])

  input.events[0] = { ...input.events[0], type: 'DOSSIER_SUSPENDED' }
  const switched = parseCsv(buildCaseLapsCsv(input)).filter(r => r.Case_Number === c.caseNumber)
  assert.deepEqual(switched.map(r => [r.Lap_End_Reason, r.Is_Resumption]), [['SWITCH', 'FALSE'], ['VERDICT', 'TRUE']])
  const interrupted = parseCsv(buildCasesCsv(input)).find(r => r.Case_Number === c.caseNumber)
  assert.deepEqual([interrupted.Interrupted, interrupted.Resumption_Lag_Ms], ['TRUE', '3400'])
})

test('rule_events.csv and case_laps.csv carry wall-clock times for synchronisation', () => {
  const input = makeInput()
  const c = input.dossiers[1].cases[0]
  c.markEvents[0].occurredAt = '2026-01-01T10:00:01.800Z'
  c.laps[0].startedAt = '2026-01-01T10:00:00.000Z'
  c.laps[0].endedAt = '2026-01-01T10:00:05.200Z'
  const files = buildAllNormalizedCsvs(input, 'p1')

  const events = parseCsv(files.ruleEvents.content).filter(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(events.find(r => r.Sequence === '1').Occurred_At, '2026-01-01T10:00:01.800Z')
  // Data recorded before the column existed stays empty instead of inventing a time.
  assert.equal(events.find(r => r.Sequence === '2').Occurred_At, '')

  const laps = parseCsv(files.caseLaps.content).filter(r => r.Case_Number === '1_E_I_1.1')
  assert.equal(laps[0].Lap_Started_At, '2026-01-01T10:00:00.000Z')
  assert.equal(laps[0].Lap_Ended_At, '2026-01-01T10:00:05.200Z')
  assert.equal(laps[1].Lap_Started_At, '')
})

test('nasa_tlx.csv keeps a missing questionnaire as an empty row flagged NASA_Submitted = FALSE', () => {
  const input = makeInput()
  input.dossiers[2].nasaTlx = null
  const rows = parseCsv(buildAllNormalizedCsvs(input, 'p1').nasaTlx.content)
  const missing = rows.find(r => r.Dossier_Key === '1_D_NI_International Mobility (Ph.D.)')
  assert.equal(missing.NASA_Submitted, 'FALSE')
  for (const column of ['MentalDemand', 'MentalWeight', 'Weights_Sum', 'OverallScore', 'RTLX']) {
    assert.equal(missing[column], '', `${column} must be empty, not 0`)
  }
  const stored = rows.find(r => r.Dossier_Key === '1_E_I_International Mobility (Ph.D.)')
  assert.equal(stored.NASA_Submitted, 'TRUE')
  assert.equal(stored.Weights_Sum, '15')
})

test('conditions.csv leaves missing questionnaires out of the NASA-TLX mean', () => {
  const input = makeInput()
  input.dossiers[2].nasaTlx = null
  const rows = parseCsv(buildConditionsCsv(input))
  // The only D_NI dossier has no questionnaire: no mean, rather than a mean of 0.
  assert.equal(rows.find(r => r.Condition === 'D_NI').Mean_NASA_TLX, '')
  assert.equal(rows.find(r => r.Condition === 'E_I').Mean_NASA_TLX, '52.67')
})

// #63: the rating is the mental effort of the case on the 9-point scale of Paas (1992).
test('cases.csv gives the mental-effort rating of each case, under a name that carries no scale', () => {
  const input = makeInput()
  input.dossiers[1].cases = [makeCase('1_E_I_1.1', { mentalEffort: 9 }), makeCase('1_E_I_1.2', { mentalEffort: '' })]
  const csv = buildCasesCsv(input)
  const rows = parseCsv(csv)
  assert.equal(rows.find(r => r.Case_Number === '1_E_I_1.1').Mental_Effort, '9')
  // A case with no rating is an empty cell, never a number.
  assert.equal(rows.find(r => r.Case_Number === '1_E_I_1.2').Mental_Effort, '')
})

test('conditions.csv leaves unrated cases out of the mental-effort mean', () => {
  const input = makeInput()
  input.dossiers[1].cases = [
    makeCase('1_E_I_1.1', { mentalEffort: 4 }),
    makeCase('1_E_I_1.2', { mentalEffort: 9 }),
    makeCase('1_E_I_1.3', { mentalEffort: '' })
  ]
  input.dossiers[2].cases = input.dossiers[2].cases.map(c => ({ ...c, mentalEffort: '' }))
  const rows = parseCsv(buildConditionsCsv(input))
  // The mean of 4 and 9: the unrated case does not count as a 0, which is not on the scale.
  assert.equal(rows.find(r => r.Condition === 'E_I').Mean_Mental_Effort, '6.5')
  // No rated case in the cell: no mean, rather than a mean of 0.
  assert.equal(rows.find(r => r.Condition === 'D_NI').Mean_Mental_Effort, '')
})

test('no exported column is named after the old 0-10 scale', () => {
  for (const { name, content } of Object.values(buildAllNormalizedCsvs(makeInput(), 'p1'))) {
    assert.deepEqual(csvHeaders(content).filter(header => /likert|_10$/i.test(header)), [], name)
  }
})

test('the guide gives the mental-effort rating as 1 to 9, with the ends of the scale of Paas', () => {
  const rows = codebookRows()
  const rating = rows.find(([file, column]) => file === 'cases.csv' && column === 'Mental_Effort')
  const mean = rows.find(([file, column]) => file === 'conditions.csv' && column === 'Mean_Mental_Effort')
  assert.ok(rating && mean)
  assert.equal(rating[2], '1..9')
  assert.equal(mean[2], '1..9')
  assert.match(rating[3], /Paas/)
  assert.match(rating[3], /very, very low mental effort/)
  assert.match(rating[3], /very, very high mental effort/)
  assert.match(mean[3], /unrated|without a rating/i)
  // Nothing in the guide still describes the rating on the old scale.
  for (const [file, column, unit, description] of rows) {
    assert.doesNotMatch(`${column} ${description}`, /likert/i, `${file} ${column}`)
    assert.doesNotMatch(description, /rating[^.]*0 ?(-|to|\.\.) ?10/i, `${file} ${column}`)
    if (/Mental_Effort/.test(column)) assert.notEqual(unit, '0..10', `${file} ${column}`)
  }
})

test('dossiers.csv records whether the dossier clock ran out', () => {
  const input = makeInput()
  input.dossiers[2].timedOut = true
  const rows = parseCsv(buildDossiersCsv(input))
  const byKey = Object.fromEntries(rows.map(r => [r.Dossier_Key, r]))
  assert.equal(byKey['1_D_NI_International Mobility (Ph.D.)'].Timed_Out, 'TRUE')
  assert.equal(byKey['1_E_I_International Mobility (Ph.D.)'].Timed_Out, 'FALSE')
})

// ADR 0005: each level with its two figures, the rules judged correctly and the time on the cases.
test('dossiers.csv gives the correct rules, the rules and the time on the cases of each dossier', () => {
  const rows = parseCsv(buildDossiersCsv(makeInput()))
  assert.deepEqual(rows.map(r => [r.Dossier_Key, r.Correct_Rules, r.Total_Rules, r.Time_Ms]), [
    ['W_T_1', '2', '3', '12480'],
    ['1_E_I_International Mobility (Ph.D.)', '4', '6', '24960'],
    ['1_D_NI_International Mobility (Ph.D.)', '2', '3', '12480']
  ])
})

// The questionnaire asks Performance as success, from low to high (NasaTlxModal), the
// other way round from the other five subscales: the scores reverse-code it.
test('nasa_tlx.csv reports RTLX with Performance reverse-coded, alongside the weighted score', () => {
  const files = buildAllNormalizedCsvs(makeInput(), 'p1')
  const row = parseCsv(files.nasaTlx.content)[0]
  // (70 + 20 + 60 + (100 - 40) + 65 + 30) / 6
  assert.equal(row.RTLX, '50.83')
  // The raw rating stays as the participant gave it.
  assert.equal(row.Performance, '40')
  assert.equal(row.OverallScore, '52.67')
})

test('nasa_tlx.csv weighted contributions add up to the weighted score, Performance reverse-coded', () => {
  const input = makeInput()
  // As the questionnaire computes it: Σ(rating × weight) / 15 with 100 - Performance,
  // (70×5 + 20×0 + 60×4 + 60×3 + 65×2 + 30×1) / 15 = 62.
  input.dossiers[0].nasaTlx = { ...input.dossiers[0].nasaTlx, overallScore: 62 }
  const row = parseCsv(buildAllNormalizedCsvs(input, 'p1').nasaTlx.content)[0]

  assert.equal(row.PerformanceWeighted, '12')
  const contributions = ['Mental', 'Physical', 'Temporal', 'Performance', 'Effort', 'Frustration']
    .reduce((sum, dim) => sum + Number(row[`${dim}Weighted`]), 0)
  assert.ok(Math.abs(contributions - Number(row.OverallScore)) < 0.02, `${contributions} vs ${row.OverallScore}`)
})

test('Trial_Number runs 1..n in the order the participant met the cases', () => {
  const rows = parseCsv(buildCasesCsv(makeInput()))
  const trials = rows.map(r => [r.Case_Number, Number(r.Trial_Number)])
  // W_T_1 started first, then 1_E_I (seed 5), then 1_D_NI (seed 4)
  assert.deepEqual(trials, [
    ['W1.1', 1],
    ['1_E_I_1.1', 2], ['1_E_I_1.2', 3],
    ['1_D_NI_1.1', 4]
  ])
})

/**
 * The interrupted Easy block of the simulated session of 23 November (version A): the
 * participant leaves IntPhD at its case 2, works through Prof and SpinOff, and comes
 * back to Prof 3 and then IntPhD 3.
 */
function makeInterruptedBlock () {
  const input = makeInput()
  const at = minute => `2026-01-01T10:${String(minute).padStart(2, '0')}:00.000Z`
  const opened = (caseNumber, minute) => makeCase(caseNumber, {
    laps: [{ lapNumber: 1, sessionTimeMs: 12480, sessionTimeSecs: 12, startedAt: at(minute), endedAt: at(minute + 1) }],
    markEvents: [{ ruleId: 'rule_1', mark: 'PASS', sequence: 1, elapsedMs: 1800, sinceResumeMs: 1800, lapNumber: 1, isRevision: false }]
  })
  const dossier = (orderIndex, call, label, minute, cases) => ({
    ...input.dossiers[1],
    orderIndex,
    dossierKey: `${call}_E_I_${label}`,
    dossierName: `Exp 24-00${call} ${label}`,
    startedAt: at(minute),
    cases
  })
  input.dossiers = [
    input.dossiers[0],
    dossier(5, 1, 'IntPhD', 1, [opened('1_E_I_1.1', 1), opened('1_E_I_1.2', 3), opened('1_E_I_1.3', 41)]),
    dossier(6, 2, 'Prof', 5, [opened('2_E_I_2.1', 5), opened('2_E_I_2.2', 7), opened('2_E_I_2.3', 37)]),
    dossier(7, 3, 'SpinOff', 9, [opened('3_E_I_3.1', 9), opened('3_E_I_3.2', 11), opened('3_E_I_3.3', 13)])
  ]
  return input
}

test('in a block with interruptions Trial_Number follows when each case was first opened, not the order of the dossiers', () => {
  const rows = parseCsv(buildFullExperimentCsv(makeInterruptedBlock()))
  assert.deepEqual(
    rows.map(r => [r.Case_Number, r.Dossier_Order, r.Trial_Number]),
    [
      ['1_E_I_1.1', '1', '1'], ['1_E_I_1.2', '1', '2'],
      ['2_E_I_2.1', '2', '3'], ['2_E_I_2.2', '2', '4'],
      ['3_E_I_3.1', '3', '5'], ['3_E_I_3.2', '3', '6'], ['3_E_I_3.3', '3', '7'],
      ['2_E_I_2.3', '2', '8'],
      ['1_E_I_1.3', '1', '9']
    ]
  )
  // cases.csv and rule_events.csv count the warmup case too, which came first.
  const cases = parseCsv(buildCasesCsv(makeInterruptedBlock()))
  assert.equal(cases.find(r => r.Case_Number === 'W1.1').Trial_Number, '1')
  assert.equal(cases.find(r => r.Case_Number === '2_E_I_2.3').Trial_Number, '9')
  assert.equal(cases.find(r => r.Case_Number === '1_E_I_1.3').Trial_Number, '10')
  const marks = parseCsv(buildRuleEventsCsv(makeInterruptedBlock()))
  assert.ok(marks.length > 0)
  for (const r of marks) {
    assert.equal(r.Trial_Number, cases.find(c => c.Case_Number === r.Case_Number).Trial_Number)
  }
})

test('the cases of the dossiers never started come last, dossier by dossier, whatever their laps say', () => {
  const input = makeInterruptedBlock()
  input.dossiers[2].startedAt = ''
  input.dossiers[3].startedAt = ''
  const rows = parseCsv(buildCasesCsv(input))
  assert.deepEqual(
    rows.map(r => [r.Case_Number, Number(r.Trial_Number)]).sort((a, b) => a[1] - b[1]).map(([c]) => c),
    ['W1.1', '1_E_I_1.1', '1_E_I_1.2', '1_E_I_1.3',
      '2_E_I_2.1', '2_E_I_2.2', '2_E_I_2.3', '3_E_I_3.1', '3_E_I_3.2', '3_E_I_3.3']
  )
})

test('a first case without a lap time goes just before the next case of its dossier', () => {
  const input = makeInterruptedBlock()
  // SpinOff 1 has no lap time; the dossier start, by another clock, is not used.
  input.dossiers[3].cases[0] = makeCase('3_E_I_3.1')
  input.dossiers[3].startedAt = '2026-01-01T09:00:00.000Z'
  const rows = parseCsv(buildFullExperimentCsv(input))
  assert.deepEqual(
    rows.map(r => r.Case_Number).slice(4, 7),
    ['3_E_I_3.1', '3_E_I_3.2', '3_E_I_3.3']
  )
})

test('a case never opened in a started dossier comes right after the case before it', () => {
  const input = makeInterruptedBlock()
  // Prof 3 was never opened: no laps, no time.
  input.dossiers[2].cases[2] = makeCase('2_E_I_2.3', { laps: [] })
  const rows = parseCsv(buildFullExperimentCsv(input))
  assert.deepEqual(
    rows.map(r => r.Case_Number),
    ['1_E_I_1.1', '1_E_I_1.2', '2_E_I_2.1', '2_E_I_2.2', '2_E_I_2.3',
      '3_E_I_3.1', '3_E_I_3.2', '3_E_I_3.3', '1_E_I_1.3']
  )
})

test('events.csv lists the events in time order, each in its dossier, case and lap', () => {
  const input = makeInput()
  input.events = [
    { type: 'VERDICT', occurredAt: '2026-01-01T10:00:20.000Z', dossierOrderIndex: 5, caseNumber: '1_E_I_1.1', lapNumber: 2, detail: 'REJECT' },
    { type: 'DOSSIER_CHOSEN', occurredAt: '2026-01-01T09:00:10.000Z', dossierOrderIndex: 0, caseNumber: 'W1.1', lapNumber: 1, detail: '1_E_I_International Mobility (Ph.D.)' }
  ]

  const rows = parseCsv(buildEventsCsv(input))

  assert.deepEqual(rows.map(r => [r.Event_Type, r.Occurred_At]), [
    ['DOSSIER_CHOSEN', '2026-01-01T09:00:10.000Z'],
    ['VERDICT', '2026-01-01T10:00:20.000Z']
  ])
  const [chosen, verdict] = rows
  assert.equal(chosen.Phase, 'WARMUP')
  assert.equal(chosen.Detail, '1_E_I_International Mobility (Ph.D.)')
  assert.equal(verdict.Participant_ID, 'p1')
  assert.equal(verdict.Dossier_OrderIndex, '5')
  assert.equal(verdict.Dossier_Key, '1_E_I_International Mobility (Ph.D.)')
  assert.equal(verdict.Dossier_Name, 'Exp 24-003 IntPhD')
  assert.equal(verdict.Phase, 'EXPERIMENTAL')
  assert.equal(verdict.Call_Label, 'IntPhD')
  assert.equal(verdict.Condition, 'E_I')
  assert.equal(verdict.Case_Number, '1_E_I_1.1')
  assert.equal(verdict.Case_Index, '1')
  assert.equal(verdict.Lap_Number, '2')
  assert.equal(verdict.Detail, 'REJECT')
})

test('events.csv keeps events outside any dossier, and lists simultaneous ones in the order they happen', () => {
  const input = makeInput()
  const confirmedAt = '2026-01-01T10:01:00.000Z'
  input.events = [
    { type: 'DOSSIER_SUSPENDED', occurredAt: confirmedAt, dossierOrderIndex: 5, caseNumber: '1_E_I_1.2', lapNumber: 1, detail: null },
    { type: 'DOSSIER_CHANGE_CONFIRMED', occurredAt: confirmedAt, dossierOrderIndex: 5, caseNumber: '1_E_I_1.2', lapNumber: 1, detail: '1_D_NI_International Mobility (Ph.D.)' },
    { type: 'DOSSIER_CHOSEN', occurredAt: '2026-01-01T08:59:00.000Z', dossierOrderIndex: null, caseNumber: null, lapNumber: null, detail: 'W_T_1' }
  ]

  const rows = parseCsv(buildEventsCsv(input))

  assert.deepEqual(rows.map(r => r.Event_Type), ['DOSSIER_CHOSEN', 'DOSSIER_CHANGE_CONFIRMED', 'DOSSIER_SUSPENDED'])
  const outside = rows[0]
  assert.equal(outside.Participant_ID, 'p1')
  assert.equal(outside.Dossier_Key, '')
  assert.equal(outside.Phase, '')
  assert.equal(outside.Case_Number, '')
  assert.equal(outside.Lap_Number, '')
  assert.equal(outside.Detail, 'W_T_1')
})

test('the export ships events.csv, explained in the codebook and the README', () => {
  const { buildCodebookCsv, buildReadme } = require('./export-codebook')
  const { PARTICIPANT_EVENT_TYPES } = require('../../lib/participant-events')

  const files = buildAllNormalizedCsvs(makeInput(), 'p1_20260101')
  assert.equal(files.events.name, 'p1_20260101_events.csv')

  const codebook = buildCodebookCsv()
  for (const column of ['Event_Type', 'Occurred_At', 'Case_Number', 'Lap_Number', 'Detail']) {
    assert.ok(codebook.includes(`"events.csv","${column}"`), `codebook lacks ${column}`)
  }
  for (const type of PARTICIPANT_EVENT_TYPES) {
    assert.ok(codebook.includes(`"events.csv","Event_Type = ${type}"`), `codebook lacks ${type}`)
  }
  assert.match(buildReadme('p1', '2026-01-01T12:00:00.000Z'), /events\.csv/)
})

test('a cancelled change reaches events.csv as two events and no suspension', () => {
  const input = makeInput()
  input.events = [
    { type: 'DOSSIER_CHOSEN', occurredAt: '2026-01-01T10:00:30.000Z', dossierOrderIndex: 5, caseNumber: '1_E_I_1.2', lapNumber: 1, detail: '1_D_NI_International Mobility (Ph.D.)' },
    { type: 'DOSSIER_CHANGE_CANCELLED', occurredAt: '2026-01-01T10:00:41.000Z', dossierOrderIndex: 5, caseNumber: '1_E_I_1.2', lapNumber: 1, detail: '1_D_NI_International Mobility (Ph.D.)' }
  ]

  const rows = parseCsv(buildEventsCsv(input))

  assert.deepEqual(rows.map(r => [r.Event_Type, r.Case_Number, r.Lap_Number]), [
    ['DOSSIER_CHOSEN', '1_E_I_1.2', '1'],
    ['DOSSIER_CHANGE_CANCELLED', '1_E_I_1.2', '1']
  ])
  assert.ok(rows.every(r => r.Event_Type !== 'DOSSIER_SUSPENDED'))
})

test('events of the warmup dossiers carry Phase WARMUP; the start and end of the experiment, no dossier at all', () => {
  const input = makeInput()
  input.events = [
    { type: 'EXPERIMENT_STARTED', occurredAt: '2026-01-01T08:58:00.000Z', dossierOrderIndex: null, caseNumber: null, lapNumber: null, detail: null },
    { type: 'DOSSIER_CHOSEN', occurredAt: '2026-01-01T08:59:00.000Z', dossierOrderIndex: 0, caseNumber: null, lapNumber: null, detail: 'W_T_1' },
    { type: 'RATING_CONFIRMED', occurredAt: '2026-01-01T09:00:20.000Z', dossierOrderIndex: 0, caseNumber: 'W1.1', lapNumber: 1, detail: '4' },
    { type: 'NASA_TLX_SUBMITTED', occurredAt: '2026-01-01T09:01:00.000Z', dossierOrderIndex: 0, caseNumber: 'W1.1', lapNumber: null, detail: null },
    { type: 'EXPERIMENT_FINISHED', occurredAt: '2026-01-01T12:00:00.000Z', dossierOrderIndex: null, caseNumber: null, lapNumber: null, detail: null }
  ]

  const rows = parseCsv(buildEventsCsv(input))

  assert.deepEqual(rows.map(r => [r.Event_Type, r.Phase, r.Dossier_Key]), [
    ['EXPERIMENT_STARTED', '', ''],
    ['DOSSIER_CHOSEN', 'WARMUP', 'W_T_1'],
    ['RATING_CONFIRMED', 'WARMUP', 'W_T_1'],
    ['NASA_TLX_SUBMITTED', 'WARMUP', 'W_T_1'],
    ['EXPERIMENT_FINISHED', '', '']
  ])
})

test('the codebook keeps the boss message type reserved, not yet in use', () => {
  const { buildCodebookCsv } = require('./export-codebook')
  const row = buildCodebookCsv().split('\n').find(line => line.startsWith('"events.csv","Event_Type = BOSS_MESSAGE_SENT"'))

  assert.ok(row, 'the codebook has no BOSS_MESSAGE_SENT row')
  assert.match(row, /Reserved/)
})

test('the guide of the PDF is the codebook: every column of it, with its unit and its words, file by file, and nothing else', () => {
  const guide = buildReportGuide()

  for (const { file, entries } of guide.fields) {
    assert.ok(entries.every(e => e.file === file), `the ${file} part of the guide holds columns of other files`)
  }
  const explained = guideEntries(guide).map(e => [e.file, e.column, e.unit, e.description])
  const sorted = rows => rows.map(row => JSON.stringify(row)).sort()
  assert.deepEqual(sorted(explained), sorted(codebookRows()))
})

test('the guide gathers the times of every file first: when dossiers, laps, marks and events happened, the resumption time and the time left', () => {
  const guide = buildReportGuide()
  const times = guide.times.map(e => `${e.file} ${e.column}`)

  for (const time of [
    'dossiers.csv Session_Started_At', 'dossiers.csv Session_Finished_At',
    'case_laps.csv Lap_Started_At', 'case_laps.csv Lap_Ended_At',
    'rule_events.csv Occurred_At', 'events.csv Occurred_At',
    'cases.csv Resumption_Lag_Ms', 'rule_events.csv Since_Resume_Ms',
    'dossiers.csv Remaining_Time_Secs', 'cases.csv RemainingTime_Secs'
  ]) {
    assert.ok(times.includes(time), `${time} is not among the times`)
  }
  // Every column named as a time (…At, …_Ms, …_Secs) is among them, and nothing else is.
  const namedAsTimes = guideEntries(guide).filter(e => /(At|_Ms|_Secs)$/.test(e.column)).map(e => `${e.file} ${e.column}`)
  assert.deepEqual([...times].sort(), namedAsTimes.sort())
})

test('the guide explains every column of every exported file', () => {
  const explained = guideEntries()
  for (const { name, content } of Object.values(buildAllNormalizedCsvs(makeInput(), 'p1'))) {
    const file = name.slice('p1_'.length)
    const headers = csvHeaders(content)
    // An entry explains one column, or a run of them written "first .. last".
    const explains = (column, header) => {
      const [first, last] = column.split(' .. ')
      if (last === undefined) return column === header
      const at = headers.indexOf(header)
      return headers.includes(first) && headers.indexOf(first) <= at && at <= headers.indexOf(last)
    }
    const unexplained = headers.filter(header =>
      !explained.some(e => (e.file === file || e.file === ALL_FILES) && explains(e.column, header)))
    assert.deepEqual(unexplained, [], `${file} has columns the guide does not explain`)
  }
})

// #10: full_experiment.csv, one row per experimental case, ready for pandas.
const { buildFullExperimentCsv } = require('./export-normalized')

const FULL_EXPERIMENT_COLUMNS = [
  'Participant_ID', 'Version', 'Call', 'Difficulty', 'Interruption', 'Condition', 'Case_Set',
  'Dossier_Name', 'Case_Number', 'Case_Index', 'Dossier_Order', 'Trial_Number',
  'Decision', 'Correct_Decision', 'Decision_Correct', 'Case_Accuracy', 'Correct_Rules', 'Wrong_Rules', 'Total_Rules',
  'Failed_Rule_IDs', 'Marked_Failed_Rule_IDs', 'Wrong_Rule_IDs',
  'Time_Ms', 'First_Action_Ms', 'Laps', 'Mark_Revisions',
  'Interrupted', 'Resumption_Lag_Ms',
  'Case_Started_At', 'Case_Finished_At', 'Case_Duration_Ms', 'Suspended_At', 'Resumed_At', 'Suspensions',
  'Mental_Effort',
  'NASA_MentalDemand', 'NASA_PhysicalDemand', 'NASA_TemporalDemand', 'NASA_Performance', 'NASA_Effort',
  'NASA_Frustration', 'RTLX', 'TLX_Weighted',
  'Timed_Out'
]

test('full_experiment.csv has one row per experimental case, with the agreed columns in order and no warmup', () => {
  const csv = buildFullExperimentCsv(makeInput())
  assert.ok(csv.startsWith(BOM))
  assert.deepEqual(csvHeaders(csv), FULL_EXPERIMENT_COLUMNS)
  assert.deepEqual(parseCsv(csv).map(r => r.Case_Number), ['1_E_I_1.1', '1_E_I_1.2', '1_D_NI_1.1'])
})

test('full_experiment.csv gives each case its factors, accuracy, time and interleaving under the agreed names', () => {
  const row = parseCsv(buildFullExperimentCsv(makeInput('A'))).find(r => r.Case_Number === '1_E_I_1.1')
  assert.deepEqual(
    { ...row },
    {
      Participant_ID: 'p1', Version: 'A', Call: '1', Difficulty: 'E', Interruption: 'I', Condition: 'E_I', Case_Set: '2',
      Dossier_Name: 'Exp 24-003 IntPhD', Case_Number: '1_E_I_1.1', Case_Index: '1', Dossier_Order: '1', Trial_Number: '1',
      Decision: 'REJECT', Correct_Decision: 'REJECT', Decision_Correct: 'TRUE', Case_Accuracy: '0.6667',
      Correct_Rules: '2', Wrong_Rules: '1', Total_Rules: '3',
      // rule_3 is breached but was left as PASS.
      Failed_Rule_IDs: 'rule_2;rule_3', Marked_Failed_Rule_IDs: 'rule_2', Wrong_Rule_IDs: 'rule_3',
      Time_Ms: '12480', First_Action_Ms: '1800', Laps: '2', Mark_Revisions: '1',
      Interrupted: 'TRUE', Resumption_Lag_Ms: '3400',
      // The fixture laps carry no clock times, as in data recorded before they existed.
      Case_Started_At: '', Case_Finished_At: '', Case_Duration_Ms: '', Suspended_At: '', Resumed_At: '', Suspensions: '1',
      Mental_Effort: '6',
      // Performance as answered; RTLX = (70 + 20 + 60 + (100 - 40) + 65 + 30) / 6.
      NASA_MentalDemand: '70', NASA_PhysicalDemand: '20', NASA_TemporalDemand: '60', NASA_Performance: '40',
      NASA_Effort: '65', NASA_Frustration: '30', RTLX: '50.83', TLX_Weighted: '52.67',
      Timed_Out: 'FALSE'
    }
  )
})

test('full_experiment.csv repeats the NASA-TLX and the clock of a dossier on each of its cases', () => {
  const input = makeInput()
  input.dossiers[1].timedOut = true
  const rows = parseCsv(buildFullExperimentCsv(input)).filter(r => r.Case_Number.startsWith('1_E_I_'))
  assert.equal(rows.length, 2)
  for (const r of rows) {
    assert.equal(r.TLX_Weighted, '52.67')
    assert.equal(r.NASA_MentalDemand, '70')
    assert.equal(r.Timed_Out, 'TRUE')
  }
})

test('full_experiment.csv counts the experimental dossiers only, in the order lived, and lists the cases in that order', () => {
  const input = makeInput()
  // The Difficult dossier is started first this time, and the warmup comes before both.
  input.dossiers[2].startedAt = '2026-01-01T09:30:00.000Z'
  const rows = parseCsv(buildFullExperimentCsv(input))
  assert.deepEqual(
    rows.map(r => [r.Case_Number, r.Dossier_Order, r.Trial_Number]),
    [['1_D_NI_1.1', '1', '1'], ['1_E_I_1.1', '2', '2'], ['1_E_I_1.2', '2', '3']]
  )
})

test('full_experiment.csv leaves a missing NASA-TLX and a missing rating empty, never 0', () => {
  const input = makeInput()
  input.dossiers[1].nasaTlx = null
  input.dossiers[1].cases[1] = makeCase('1_E_I_1.2', { mentalEffort: '' })
  const rows = parseCsv(buildFullExperimentCsv(input))
  const unrated = rows.find(r => r.Case_Number === '1_E_I_1.2')
  assert.equal(unrated.Mental_Effort, '')
  for (const column of ['NASA_MentalDemand', 'NASA_PhysicalDemand', 'NASA_TemporalDemand', 'NASA_Performance',
    'NASA_Effort', 'NASA_Frustration', 'RTLX', 'TLX_Weighted']) {
    assert.equal(unrated[column], '', column)
  }
  assert.equal(rows.find(r => r.Case_Number === '1_D_NI_1.1').TLX_Weighted, '52.67')
})

test('the guide explains every column of full_experiment.csv: its renamed ones itself, the others as in the file they come from', () => {
  const explained = guideEntries()
  const headers = csvHeaders(buildFullExperimentCsv(makeInput()))
  // An entry explains one column, or a run of them written "first .. last".
  const explains = (column, header) => {
    const [first, last] = column.split(' .. ')
    if (last === undefined) return column === header
    const at = headers.indexOf(header)
    return headers.includes(first) && headers.indexOf(first) <= at && at <= headers.indexOf(last)
  }
  const own = explained.filter(e => e.file === 'full_experiment.csv').map(e => e.column)
  const elsewhere = explained.filter(e => [ALL_FILES, 'cases.csv', 'dossiers.csv'].includes(e.file)).map(e => e.column)
  const unexplained = headers.filter(header => ![...own, ...elsewhere].some(column => explains(column, header)))
  assert.deepEqual(unexplained, [])
  // The 1-36 and 1-12 numbering differs from the other files, which count the warmup.
  for (const header of ['Dossier_Order', 'Trial_Number', 'Time_Ms', 'Marked_Failed_Rule_IDs', 'NASA_Performance', 'TLX_Weighted']) {
    assert.ok(own.some(column => explains(column, header)), `${header} has no entry of its own`)
  }
  const overview = explained.find(e => e.file === 'full_experiment.csv' && e.column === '(row per case)')
  assert.ok(overview, 'no overview entry for full_experiment.csv')
  assert.doesNotMatch(overview.description, /legacy|wide/i)
})

test('full_experiment.csv gives no order to the cases of a dossier never started, and lists them last', () => {
  const input = makeInput()
  input.dossiers[2].startedAt = ''
  const rows = parseCsv(buildFullExperimentCsv(input))
  assert.deepEqual(
    rows.map(r => [r.Case_Number, r.Dossier_Order, r.Trial_Number]),
    [['1_E_I_1.1', '1', '1'], ['1_E_I_1.2', '1', '2'], ['1_D_NI_1.1', '', '']]
  )
})

test('full_experiment.csv gives the clock times of a case: start, verdict, wall-clock duration, suspension and return', () => {
  const input = makeInput()
  const d = input.dossiers[1]
  const c = d.cases[0]
  c.laps = [
    { lapNumber: 1, sessionTimeMs: 5200, sessionTimeSecs: 5, startedAt: '2026-01-01T10:00:00.000Z', endedAt: '2026-01-01T10:00:05.200Z' },
    { lapNumber: 2, sessionTimeMs: 7280, sessionTimeSecs: 7, startedAt: '2026-01-01T10:01:00.000Z', endedAt: '2026-01-01T10:01:07.280Z' }
  ]
  input.events = [
    { type: 'DOSSIER_SUSPENDED', occurredAt: '2026-01-01T10:00:05.200Z', dossierOrderIndex: d.orderIndex, caseNumber: c.caseNumber, lapNumber: 1, detail: null },
    { type: 'VERDICT', occurredAt: '2026-01-01T10:01:07.280Z', dossierOrderIndex: d.orderIndex, caseNumber: c.caseNumber, lapNumber: 2, detail: 'REJECT' }
  ]
  const row = parseCsv(buildFullExperimentCsv(input)).find(r => r.Case_Number === c.caseNumber)
  assert.deepEqual(
    [row.Case_Started_At, row.Case_Finished_At, row.Case_Duration_Ms, row.Suspended_At, row.Resumed_At, row.Suspensions, row.Time_Ms],
    // 67.28 s by the clock, 12.48 s of it working on the case.
    ['2026-01-01T10:00:00.000Z', '2026-01-01T10:01:07.280Z', '67280', '2026-01-01T10:00:05.200Z', '2026-01-01T10:01:00.000Z', '1', '12480']
  )
})

test('full_experiment.csv leaves the suspension empty for a case never interrupted; a reload is not a suspension', () => {
  const input = makeInput()
  const d = input.dossiers[1]
  const c = d.cases[0]
  c.laps = [
    { lapNumber: 1, sessionTimeMs: 5200, sessionTimeSecs: 5, startedAt: '2026-01-01T10:00:00.000Z', endedAt: '2026-01-01T10:00:05.200Z' },
    { lapNumber: 2, sessionTimeMs: 7280, sessionTimeSecs: 7, startedAt: '2026-01-01T10:00:09.000Z', endedAt: '2026-01-01T10:00:16.280Z' }
  ]
  input.events = [
    { type: 'PAGE_RELOADED', occurredAt: '2026-01-01T10:00:05.200Z', dossierOrderIndex: d.orderIndex, caseNumber: c.caseNumber, lapNumber: 1, detail: null },
    { type: 'VERDICT', occurredAt: '2026-01-01T10:00:16.280Z', dossierOrderIndex: d.orderIndex, caseNumber: c.caseNumber, lapNumber: 2, detail: 'REJECT' }
  ]
  const row = parseCsv(buildFullExperimentCsv(input)).find(r => r.Case_Number === c.caseNumber)
  assert.deepEqual(
    [row.Interrupted, row.Suspended_At, row.Resumed_At, row.Suspensions, row.Case_Duration_Ms],
    ['FALSE', '', '', '0', '16280']
  )
})

test('full_experiment.csv gives no verdict time nor duration to a case left without a verdict', () => {
  const input = makeInput()
  const c = makeCase('1_E_I_1.2', { decision: '' })
  c.laps = [{ lapNumber: 1, sessionTimeMs: 4000, sessionTimeSecs: 4, startedAt: '2026-01-01T10:00:00.000Z', endedAt: '2026-01-01T10:00:04.000Z' }]
  input.dossiers[1].cases[1] = c
  const row = parseCsv(buildFullExperimentCsv(input)).find(r => r.Case_Number === '1_E_I_1.2')
  assert.deepEqual([row.Case_Started_At, row.Case_Finished_At, row.Case_Duration_Ms], ['2026-01-01T10:00:00.000Z', '', ''])
})

// #67: full_experiment.xlsx, the rows of full_experiment.csv to open with a double click
// in an Excel that, set to Spanish, does not split a comma-separated CSV.
const { buildFullExperimentXlsx } = require('./export-normalized')
const { readSheet } = require('read-excel-file/node')

/** What a cell of full_experiment.csv must be in the .xlsx: empty, a boolean, a number or the text itself. */
function asSpreadsheetCell (text) {
  if (text === '') return null
  if (text === 'TRUE' || text === 'FALSE') return text === 'TRUE'
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : text
}

/** An input with every kind of cell: numbers, decimals, booleans, text, and empty ones. */
function makeInputWithGaps () {
  const input = makeInput()
  input.dossiers[1].nasaTlx = null
  input.dossiers[1].cases[1] = makeCase('1_E_I_1.2', { mentalEffort: '' })
  return input
}

test('full_experiment.xlsx has the headers and values of full_experiment.csv, numbers as numbers and empty cells empty', async () => {
  const input = makeInputWithGaps()
  const csv = buildFullExperimentCsv(input)
  const headers = csvHeaders(csv)
  const [sheetHeaders, ...sheetRows] = await readSheet(await buildFullExperimentXlsx(input), { trim: false })
  assert.deepEqual(sheetHeaders, FULL_EXPERIMENT_COLUMNS)
  assert.deepEqual(sheetRows, parseCsv(csv).map(row => headers.map(h => asSpreadsheetCell(row[h]))))

  const cell = (caseNumber, column) => sheetRows.find(r => r[headers.indexOf('Case_Number')] === caseNumber)[headers.indexOf(column)]
  assert.equal(cell('1_E_I_1.1', 'Time_Ms'), 12480)
  assert.equal(cell('1_E_I_1.1', 'Case_Accuracy'), 0.6667)
  assert.equal(cell('1_E_I_1.1', 'Mental_Effort'), 6)
  assert.equal(cell('1_E_I_1.1', 'Interrupted'), true)
  assert.equal(cell('1_E_I_1.1', 'Failed_Rule_IDs'), 'rule_2;rule_3')
  assert.equal(cell('1_E_I_1.2', 'Mental_Effort'), null)
  assert.equal(cell('1_E_I_1.2', 'TLX_Weighted'), null)
})

test('the README says the .xlsx is for looking and the CSVs for analysing, and how to open a CSV in an Excel set to Spanish', () => {
  const { buildReadme } = require('./export-codebook')
  const readme = buildReadme('p1', '2026-01-01T12:00:00.000Z')
  assert.match(readme, /full_experiment\.csv\s+one row per experimental case/)
  assert.match(readme, /full_experiment\.xlsx\s+the same rows/)
  assert.match(readme, /full_experiment\.xlsx is for looking at the data in Excel; analyse the CSVs/)
  assert.match(readme, /Datos > Obtener datos > Desde texto\/CSV/)
  assert.match(readme, /with comma as the delimiter/)
})

test('README.txt lists the PDF and says the ZIP holds every other file of the folder', () => {
  const { buildReadme } = require('./export-codebook')
  const readme = buildReadme('p1', '2026-01-01T12:00:00.000Z')
  assert.match(readme, /full_experiment\.pdf\s+readable report/)
  assert.match(readme, /full_experiment\.zip\s+every other file of the folder, this README and the PDF\s+included/)
})

/** The text files inside a ZIP, as an .xlsx is, by name. */
function unzipText (zip) {
  const { unzip } = require('../../lib/unzip-fixture')
  return Object.fromEntries(Object.entries(unzip(zip)).map(([name, data]) => [name, data.toString('utf8')]))
}

test('full_experiment.xlsx keeps the header row in view and has filters on it, to sort and filter', async () => {
  const files = unzipText(await buildFullExperimentXlsx(makeInput()))
  const sheet = files['xl/worksheets/sheet1.xml']
  assert.match(sheet, /<pane\b(?=[^>]*\bySplit="1")(?=[^>]*\btopLeftCell="A2")(?=[^>]*\bstate="frozen")[^>]*\/>/)
  // 44 columns, A to AR, and the header row with the 3 experimental cases of the fixture.
  assert.match(sheet, /<autoFilter ref="A1:AR4"\/>/)
  // The range of the filters is also named in the workbook, as Excel writes it, and only once:
  // Excel takes a second <definedNames> for a damaged file.
  const workbook = files['xl/workbook.xml']
  assert.equal(workbook.match(/<definedNames\b/g).length, 1)
  assert.match(workbook, /<definedName name="_xlnm\._FilterDatabase" localSheetId="0" hidden="1">'full_experiment'!\$A\$1:\$AR\$4<\/definedName>/)
})

// ADR 0005: performance, accuracy divided by seconds, is gone. The NASA-TLX subscale of
// that name is another thing and stays.
test('no exported column is a performance score: the only Performance is the NASA-TLX subscale', () => {
  const files = [
    ...Object.values(buildAllNormalizedCsvs(makeInput(), 'p1')),
    { name: 'p1_full_experiment.csv', content: buildFullExperimentCsv(makeInput()) }
  ]
  const performance = files.flatMap(({ name, content }) =>
    csvHeaders(content).filter(header => /performance/i.test(header)).map(header => `${name.slice('p1_'.length)} ${header}`))
  assert.deepEqual(performance.sort(), [
    'full_experiment.csv NASA_Performance',
    'nasa_tlx.csv Performance', 'nasa_tlx.csv PerformanceWeight', 'nasa_tlx.csv PerformanceWeighted'
  ])
})

test('the codebook and the README explain no performance score, nor warn about one', () => {
  const { buildReadme } = require('./export-codebook')
  const scores = codebookRows().filter(row => /(Case|Dossier|Mean|Global)_Performance|accuracy\/second/.test(row.join(' ')))
  assert.deepEqual(scores, [])
  assert.doesNotMatch(buildReadme('p1', '2026-01-01T12:00:00.000Z'), /Performance/)
})
