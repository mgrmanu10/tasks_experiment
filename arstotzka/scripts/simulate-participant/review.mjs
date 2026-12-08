#!/usr/bin/env node
/**
 * Checks the export of a simulated participant (simulate.mjs) against the material in
 * dossiers.json, against what the participant did (scenario.json) and against
 * docs/EXPORTS.md. Prints one line per check; every "FAIL" is a finding. Exits with 1
 * when any check fails.
 *
 *   node scripts/simulate-participant/review.mjs --export <participant export folder>
 *     [--sim media/Simulation] [--previous <folder of earlier exports>]
 *
 * --sim is the --out of simulate.mjs: scenario.json, the file the participant's browser
 * downloaded (the ZIP alone) and those downloaded from the panel. --previous lists the Dossiers_Version
 * of earlier exports, which must differ when the rules have changed.
 *
 * The expected chain columns are worked out again from dossiers.json, the way
 * docs/EXPORTS.md describes them, not with the export's own code.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const APP = path.resolve(HERE, '..', '..')
const require = createRequire(path.join(APP, 'package.json'))
const readXlsx = require('read-excel-file/node')

const argOf = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const DIR = argOf('export')
if (!DIR) {
  console.error('Usage: review.mjs --export <participant export folder> [--sim <simulate.mjs --out>] [--previous <folder>]')
  process.exit(1)
}
const SIM = path.resolve(argOf('sim', path.join(APP, 'media', 'Simulation')))
const PREVIOUS = argOf('previous')
const DOSSIERS = JSON.parse(fs.readFileSync(path.join(APP, 'prisma', 'seed', 'seed_data', 'dossiers.json'), 'utf8'))
const SCENARIO = JSON.parse(fs.readFileSync(path.join(SIM, 'scenario.json'), 'utf8'))

let fails = 0
const check = (cond, msg, detail = '') => {
  if (!cond) fails++
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}${detail !== '' ? ` — ${detail}` : ''}`)
}
const section = title => console.log(`\n=== ${title}`)

/** The rows of an export CSV: UTF-8 with BOM, every field quoted, "\n" between rows. */
function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const all = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n') { row.push(cell); all.push(row); row = []; cell = '' }
    else if (ch !== '\r') cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); all.push(row) }
  const [headers = [], ...body] = all
  return { headers, raw: body, rows: body.map(r => Object.fromEntries(headers.map((h, k) => [h, r[k]]))) }
}

/** The entries of a ZIP: name, DOS date and time as stored, and content. */
function unzip(buffer) {
  let eocd = buffer.length - 22
  while (eocd >= 0 && buffer.readUInt32LE(eocd) !== 0x06054b50) eocd--
  const count = buffer.readUInt16LE(eocd + 10)
  let at = buffer.readUInt32LE(eocd + 16)
  const entries = []
  for (let k = 0; k < count; k++) {
    const method = buffer.readUInt16LE(at + 10)
    const time = buffer.readUInt16LE(at + 12)
    const date = buffer.readUInt16LE(at + 14)
    const size = buffer.readUInt32LE(at + 20)
    const nameLength = buffer.readUInt16LE(at + 28)
    const extraLength = buffer.readUInt16LE(at + 30)
    const commentLength = buffer.readUInt16LE(at + 32)
    const local = buffer.readUInt32LE(at + 42)
    const name = buffer.toString('utf8', at + 46, at + 46 + nameLength)
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28)
    const data = buffer.subarray(start, start + size)
    entries.push({
      name,
      year: (date >> 9) + 1980, month: (date >> 5) & 0x0f, day: date & 0x1f,
      hour: time >> 11, minute: (time >> 5) & 0x3f,
      content: method === 8 ? zlib.inflateRawSync(data) : data
    })
    at += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

const files = fs.readdirSync(DIR)
const prefix = path.basename(DIR)
const fileOf = name => path.join(DIR, `${prefix}_${name}`)
const hasBom = buffer => buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf
// A missing file is a FAIL of the file checks; the checks that read it then find no rows.
const csv = table => (fs.existsSync(fileOf(`${table}.csv`)) ? parseCsv(fs.readFileSync(fileOf(`${table}.csv`), 'utf8')) : parseCsv(''))
const isExperimental = caseNumber => !caseNumber.startsWith('W')

// ---- What the participant did ----
const plan = SCENARIO.find(e => e.type === 'plan')
const recorded = type => SCENARIO.filter(e => e.type === type)
const finalMarks = {}
const revisions = {}
const reloadsLosingMarks = []
for (const e of SCENARIO) {
  if (e.type === 'mark') {
    finalMarks[e.caseNumber] ??= {}
    const before = finalMarks[e.caseNumber][e.row]
    if (before !== undefined && before !== e.mark) revisions[e.caseNumber] = (revisions[e.caseNumber] ?? 0) + 1
    finalMarks[e.caseNumber][e.row] = e.mark
  }
  // A reload restores the marks made before it.
  if (e.type === 'afterReload') {
    const before = e.marks.map((_, row) => finalMarks[e.caseNumber]?.[row] ?? null)
    if (JSON.stringify(before) !== JSON.stringify(e.marks)) reloadsLosingMarks.push(`${e.caseNumber}: ${JSON.stringify(before)} → ${JSON.stringify(e.marks)}`)
  }
}
const verdicts = Object.fromEntries(recorded('verdict').map(e => [e.caseNumber, e.decision]))
const ratings = Object.fromEntries(recorded('rating').map(e => [e.caseNumber, e.rating]))
const leftCases = recorded('leave').map(e => e.caseNumber)
const reloadedCases = recorded('reload').map(e => e.caseNumber).filter(Boolean)
const expectedTimeUp = recorded('expectTimeUp').map(e => e.dossier).sort()
const dossierOfCase = caseNumber => DOSSIERS.find(d => d.cases.some(c => c.caseNumber === caseNumber))
console.log(`Export ${DIR}\nPlan: version ${plan?.version}, seed ${plan?.seed}`)

section('Files (EXPORTS.md §1)')
for (const table of ['baseline', 'dossiers', 'cases', 'case_rules', 'case_laps', 'rule_events', 'events', 'nasa_tlx', 'conditions', 'global', 'codebook', 'full_experiment']) {
  const file = fileOf(`${table}.csv`)
  check(fs.existsSync(file) && hasBom(fs.readFileSync(file)), `${table}.csv, with BOM`)
}
for (const ext of ['xlsx', 'pdf', 'zip']) check(fs.existsSync(fileOf(`full_experiment.${ext}`)), `full_experiment.${ext}`)
check(files.includes('README.txt'), 'README.txt')

section('Columns and rows')
const COLUMNS = { baseline: 16, dossiers: 27, cases: 46, case_rules: 28, case_laps: 22, rule_events: 25, events: 20, nasa_tlx: 36, conditions: 19, global: 10, full_experiment: 44 }
const tables = {}
for (const [table, columns] of Object.entries(COLUMNS)) {
  tables[table] = csv(table)
  check(tables[table].headers.length === columns, `${table}.csv: ${columns} columns`, tables[table].headers.length)
  const ragged = tables[table].raw.filter(r => r.length !== tables[table].headers.length).length
  check(ragged === 0, `${table}.csv: every row has every column`, ragged)
}
const { cases, case_rules: caseRules, case_laps: caseLaps, dossiers, events, nasa_tlx: nasaTlx, full_experiment: full } = tables
const caseCount = DOSSIERS.reduce((s, d) => s + d.cases.length, 0)
const ruleCount = DOSSIERS.reduce((s, d) => s + d.rules.length * d.cases.length, 0)
check(dossiers.rows.length === DOSSIERS.length, `dossiers.csv: ${DOSSIERS.length} rows`, dossiers.rows.length)
check(cases.rows.length === caseCount, `cases.csv: ${caseCount} rows`, cases.rows.length)
check(caseRules.rows.length === ruleCount, `case_rules.csv: ${ruleCount} rows`, caseRules.rows.length)
check(nasaTlx.rows.length === DOSSIERS.length, `nasa_tlx.csv: ${DOSSIERS.length} rows`, nasaTlx.rows.length)
check(tables.conditions.rows.length === 4, 'conditions.csv: 4 rows', tables.conditions.rows.length)
check(full.rows.length === 36, 'full_experiment.csv: 36 rows', full.rows.length)

section('case_rules.csv against the material and the marks')
const wrong = []
for (const r of caseRules.rows) {
  const d = DOSSIERS.find(x => x.name === r.Dossier_Key)
  const c = d?.cases.find(x => x.caseNumber === r.Case_Number)
  const idx = d ? d.rules.findIndex(x => x.id === r.Rule_ID) : -1
  if (!c || idx < 0) { wrong.push(`${r.Dossier_Key} ${r.Case_Number} ${r.Rule_ID}: not in the material`); continue }
  const rule = d.rules[idx]
  const producerOf = new Map(d.rules.filter(x => x.produces).map(x => [x.produces.id, x.id]))
  const usedInDossier = rule.produces && d.rules.some(x => (x.uses ?? []).includes(rule.produces.id))
  const solution = rule.produces ? c.chainSolutions?.[rule.produces.id] : undefined
  const failed = c.failedRules.includes(rule.id)
  const expected = {
    Panel_Position: String(idx + 1),
    Chain_Position: rule.chainPosition === undefined ? '' : String(rule.chainPosition),
    Inherits_From: (rule.uses ?? []).map(v => producerOf.get(v)).filter(Boolean).join(';'),
    Produced_Value: usedInDossier ? (solution?.value ?? '') : '',
    Produced_Value_Type: rule.produces?.type ?? '',
    Logical_Form: rule.logicalForm ?? '',
    CorrectMark: failed ? 'DENIED' : 'PASS',
    Breach_Type: failed ? (c.breachTypes?.[rule.id] ?? '') : '',
    UserMark: finalMarks[c.caseNumber]?.[idx] ?? '',
    Outcome: failed ? (r.UserMark === 'DENIED' ? 'HIT' : 'MISS') : (r.UserMark === 'DENIED' ? 'FALSE_ALARM' : 'CORRECT_REJECTION'),
    IsCorrect: r.UserMark === r.CorrectMark ? 'TRUE' : 'FALSE'
  }
  const differing = Object.entries(expected).filter(([k, v]) => r[k] !== v).map(([k, v]) => `${k} «${r[k]}» != «${v}»`)
  if (solution && solution.type !== rule.produces.type) differing.push(`material: ${rule.produces.id} is ${rule.produces.type} in the rule and ${solution.type} in the case`)
  if (differing.length) wrong.push(`${r.Case_Number} ${r.Rule_ID}: ${differing.join('; ')}`)
}
check(caseRules.rows.length > 0 && wrong.length === 0, 'Panel_Position, chain columns, marks, breach types and outcomes', `${wrong.length} rows wrong`)
for (const w of wrong.slice(0, 30)) console.log(`       ${w}`)
const outOfOrder = [...new Set(caseRules.rows.map(r => r.Case_Number))]
  .filter(cn => caseRules.rows.filter(r => r.Case_Number === cn).some((r, i) => Number(r.Panel_Position) !== i + 1))
check(outOfOrder.length === 0, 'the rules of each case go in panel order', outOfOrder.join(', '))

section('cases.csv and case_laps.csv against what the participant did')
const caseWrong = []
for (const r of cases.rows) {
  const k = r.Case_Number
  if (verdicts[k] && r.Decision !== verdicts[k]) caseWrong.push(`${k}: Decision ${r.Decision} != ${verdicts[k]}`)
  if (ratings[k] !== undefined && Number(r.Mental_Effort) !== ratings[k]) caseWrong.push(`${k}: Mental_Effort ${r.Mental_Effort} != ${ratings[k]}`)
  if (Number(r.Mark_Revisions || 0) !== (revisions[k] ?? 0)) caseWrong.push(`${k}: Mark_Revisions ${r.Mark_Revisions} != ${revisions[k] ?? 0}`)
  const interrupted = leftCases.includes(k)
  if ((r.Interrupted === 'TRUE') !== interrupted) caseWrong.push(`${k}: Interrupted ${r.Interrupted}`)
  if (interrupted && !(Number(r.Resumption_Lag_Ms) > 0)) caseWrong.push(`${k}: no Resumption_Lag_Ms`)
  if (!interrupted && r.Resumption_Lag_Ms !== '') caseWrong.push(`${k}: Resumption_Lag_Ms without an interruption`)
  const laps = 1 + leftCases.filter(x => x === k).length + reloadedCases.filter(x => x === k).length
  if (Number(r.Laps_Count) !== laps) caseWrong.push(`${k}: Laps_Count ${r.Laps_Count} != ${laps}`)
}
check(cases.rows.length > 0 && caseWrong.length === 0, `Decision, Mental_Effort, Mark_Revisions, Interrupted (${leftCases.length} cases left), Resumption_Lag_Ms and Laps_Count`, caseWrong.join(' | '))
check(reloadsLosingMarks.length === 0, `a reload keeps the marks of the case (${recorded('afterReload').length} reloads)`, reloadsLosingMarks.join(' | '))
const endReasonWrong = [
  ...leftCases.map(cn => [cn, 'SWITCH']),
  ...reloadedCases.map(cn => [cn, 'RELOAD'])
].filter(([cn, reason]) => caseLaps.rows.find(l => l.Case_Number === cn && l.Lap_Number === '1')?.Lap_End_Reason !== reason)
check(endReasonWrong.length === 0, 'Lap_End_Reason of the first lap: SWITCH when the case was left, RELOAD when it was reloaded', endReasonWrong.map(([cn, r]) => `${cn} not ${r}`).join(', '))
check(caseLaps.rows.length > 0 && caseLaps.rows.every(r => r.Lap_End_Reason && r.Lap_Started_At && r.Lap_Ended_At), 'every lap has its start, end and Lap_End_Reason')
const lapSums = cases.rows.filter(c => caseLaps.rows.filter(l => l.Case_Number === c.Case_Number).reduce((s, l) => s + Number(l.Session_Time_Ms), 0) !== Number(c.TimeSpent_Ms))
check(lapSums.length === 0, 'the laps of each case add up to TimeSpent_Ms', lapSums.map(c => c.Case_Number).join(', '))
const experimentalByTrial = cases.rows.filter(r => r.Phase === 'EXPERIMENTAL').sort((a, b) => Number(a.Trial_Number) - Number(b.Trial_Number))
const firstLapStart = cn => caseLaps.rows.filter(l => l.Case_Number === cn).map(l => l.Lap_Started_At).sort()[0]
check(experimentalByTrial.every((r, i, a) => i === 0 || firstLapStart(a[i - 1].Case_Number) <= firstLapStart(r.Case_Number)), 'Trial_Number follows the first lap of each case')
check(tables.rule_events.rows.length === recorded('mark').length, `rule_events.csv: one row per mark (${recorded('mark').length})`, tables.rule_events.rows.length)

section('dossiers.csv and events.csv')
const timedOut = dossiers.rows.filter(r => r.Timed_Out === 'TRUE').map(r => r.Dossier_Name).sort()
check(JSON.stringify(timedOut) === JSON.stringify(expectedTimeUp), `Timed_Out in ${expectedTimeUp.join(', ')}`, timedOut.join(', '))
check(dossiers.rows.length > 0 && dossiers.rows.every(r => r.Session_Status === 'COMPLETED'), 'every dossier COMPLETED')
const dossierWrong = []
for (const r of dossiers.rows) {
  const d = DOSSIERS.find(x => x.name === r.Dossier_Key)
  if (!d) { dossierWrong.push(`${r.Dossier_Key}: not in the material`); continue }
  const ofDossier = list => list.filter(cn => d.cases.some(c => c.caseNumber === cn)).length
  const expected = {
    Total_Rules: String(d.rules.length * d.cases.length),
    Cases_Interrupted: String(ofDossier(leftCases)),
    Total_Laps: String(d.cases.length + ofDossier(leftCases) + ofDossier(reloadedCases))
  }
  for (const [k, v] of Object.entries(expected)) if (r[k] !== v) dossierWrong.push(`${r.Dossier_Name}: ${k} ${r[k]} != ${v}`)
}
check(dossierWrong.length === 0, 'Total_Rules, Cases_Interrupted and Total_Laps of each dossier', dossierWrong.join(' | '))
const count = {}
for (const r of events.rows) count[r.Event_Type] = (count[r.Event_Type] ?? 0) + 1
console.log(`  ${JSON.stringify(count)}`)
const expectedCounts = {
  EXPERIMENT_STARTED: 1,
  EXPERIMENT_FINISHED: 1,
  DOSSIER_TIME_UP: expectedTimeUp.length,
  PAGE_RELOADED: recorded('reload').length,
  DOSSIER_CHANGE_CANCELLED: recorded('cancel').length,
  DOSSIER_SUSPENDED: leftCases.length,
  // Coming back to a case left, and reopening the dossier after a reload in a case.
  DOSSIER_RESUMED: leftCases.length + reloadedCases.length,
  RATING_BACK: recorded('ratingBack').length,
  VERDICT: recorded('verdict').length,
  RATING_CONFIRMED: recorded('rating').length,
  NASA_TLX_SUBMITTED: recorded('nasaTlx').length,
  // Once per dossier, and again after the reload with it open.
  NASA_TLX_OPENED: recorded('nasaTlx').length + recorded('reload').filter(e => !e.caseNumber).length
}
for (const [type, n] of Object.entries(expectedCounts)) check((count[type] ?? 0) === n, `${type}: ${n}`, count[type] ?? 0)
check(events.rows.every((r, i, a) => i === 0 || a[i - 1].Occurred_At <= r.Occurred_At), 'events in time order')

section('nasa_tlx.csv')
for (const r of nasaTlx.rows) {
  const given = recorded('nasaTlx').find(e => e.dossier === r.Dossier_Name)
  const stored = ['MentalDemand', 'PhysicalDemand', 'TemporalDemand', 'Performance', 'Effort', 'Frustration'].map(h => Number(r[h]))
  check(given && JSON.stringify(stored) === JSON.stringify(given.ratings0to10.map(v => v * 10)) && r.Weights_Sum === '15', `${r.Dossier_Name}: ratings as given, weights add up to 15`, stored.join(','))
}

section('full_experiment.csv and .xlsx')
check(full.rows.length > 0 && full.rows.every((r, i) => Number(r.Trial_Number) === i + 1), 'Trial_Number 1..36, in row order')
const dossierOrders = [...new Set(full.rows.map(r => Number(r.Dossier_Order)))].sort((a, b) => a - b)
check(JSON.stringify(dossierOrders) === JSON.stringify(Array.from({ length: 12 }, (_, i) => i + 1)), 'Dossier_Order 1..12', dossierOrders.join(','))
check(full.rows.every(r => r.Case_Number && isExperimental(r.Case_Number)), 'no warmup case')
const suspensionsWrong = full.rows.filter(r => Number(r.Suspensions) !== leftCases.filter(cn => cn === r.Case_Number).length || (r.Suspensions !== '0') !== Boolean(r.Suspended_At && r.Resumed_At))
check(suspensionsWrong.length === 0, 'Suspensions, Suspended_At and Resumed_At of the cases left', suspensionsWrong.map(r => r.Case_Number).join(', '))
const timedOutRows = full.rows.filter(r => (r.Timed_Out === 'TRUE') !== expectedTimeUp.includes(dossierOfCase(r.Case_Number)?.displayName))
check(timedOutRows.length === 0, 'Timed_Out on the three cases of each dossier that ran out of time', timedOutRows.map(r => r.Case_Number).join(', '))
if (fs.existsSync(fileOf('full_experiment.xlsx'))) {
  const sheets = await (readXlsx.default ?? readXlsx)(fileOf('full_experiment.xlsx'))
  const sheet = sheets[0]?.data ?? sheets
  check(JSON.stringify(sheet[0]) === JSON.stringify(full.headers), 'xlsx: the headers of the CSV')
  const cellDiffs = []
  sheet.slice(1).forEach((row, i) => row.forEach((x, k) => {
    const shown = x === null || x === undefined ? '' : x === true ? 'TRUE' : x === false ? 'FALSE' : String(x)
    const c = full.raw[i]?.[k]
    if (shown !== c && !(c !== '' && Number(c) === Number(shown))) cellDiffs.push(`row ${i + 1} ${sheet[0][k]}`)
  }))
  check(sheet.length - 1 === full.rows.length && cellDiffs.length === 0, 'xlsx: the rows and cells of the CSV', cellDiffs.slice(0, 5).join(', '))
}

section('global.csv')
const globalRow = tables.global.rows[0] ?? {}
console.log(`  ${JSON.stringify(globalRow)}`)
check(globalRow.Total_Rules === '162', 'Total_Rules 162', globalRow.Total_Rules)
if (!PREVIOUS) {
  console.log('  (no --previous: Dossiers_Version not compared)')
} else {
  const earlier = fs.readdirSync(PREVIOUS)
    .map(folder => path.join(PREVIOUS, folder))
    .filter(folder => fs.statSync(folder).isDirectory())
    .flatMap(folder => fs.readdirSync(folder).filter(f => f.endsWith('_global.csv')).map(f => parseCsv(fs.readFileSync(path.join(folder, f), 'utf8')).rows[0]?.Dossiers_Version))
    .filter(Boolean)
  if (earlier.length === 0) {
    console.log(`  (no earlier export with Dossiers_Version in ${PREVIOUS}: not compared)`)
  } else {
    console.log(`  earlier Dossiers_Version: ${[...new Set(earlier)].join(', ')}`)
    check(!earlier.includes(globalRow.Dossiers_Version), 'Dossiers_Version differs from the earlier exports', globalRow.Dossiers_Version)
  }
}

section('Experimenter panel')
// What the panel should count at each snapshot: what the participant had sent by then.
const panelWrong = []
let nasaSent = 0
let rated = 0
for (const e of SCENARIO) {
  if (e.type === 'nasaTlx' && !dossierNamed(e.dossier).name.startsWith('W_')) nasaSent++
  if (e.type === 'rating' && isExperimental(e.caseNumber)) rated++
  if (e.type !== 'panel') continue
  const expected = { nasaTlx: `${nasaSent}/12`, ratings: `${rated}/36`, verdicts: `${rated}/36`, missing: (12 - nasaSent) + 2 * (36 - rated) }
  const differing = Object.entries(expected).filter(([k, v]) => e[k] !== v)
  console.log(`  ${e.label}: NASA-TLX ${e.nasaTlx}, ratings ${e.ratings}, verdicts ${e.verdicts}, missing ${e.missing}`)
  if (differing.length) panelWrong.push(`${e.label}: ${differing.map(([k, v]) => `${k} ${e[k]} != ${v}`).join(', ')}`)
}
check(recorded('panel').length > 0 && panelWrong.length === 0, `completeness at each of the ${recorded('panel').length} snapshots`, panelWrong.join(' | '))

section('ZIP and downloads')
const zipName = `${prefix}_full_experiment.zip`
if (fs.existsSync(path.join(DIR, zipName))) {
  const entries = unzip(fs.readFileSync(path.join(DIR, zipName)))
  const others = files.filter(f => f !== zipName).sort()
  check(JSON.stringify(entries.map(e => e.name).sort()) === JSON.stringify(others), 'the ZIP holds every other file of the folder')
  check(entries.every(e => fs.existsSync(path.join(DIR, e.name)) && fs.readFileSync(path.join(DIR, e.name)).equals(e.content)), 'each file in the ZIP equals the one in the folder')
  const finished = new Date(globalRow.Experiment_Finished_At).getTime()
  const badDates = entries.filter(e => e.month < 1 || e.month > 12 || !(Math.abs(Date.UTC(e.year, e.month - 1, e.day, e.hour, e.minute) - finished) <= 2 * 24 * 3600 * 1000))
  check(badDates.length === 0, 'the files in the ZIP are dated on the day of the export',
    badDates.slice(0, 1).map(e => `${e.name} ${e.year}-${e.month}-${e.day} ${e.hour}:${e.minute}`).join(''))
}
const downloadsDir = path.join(SIM, 'downloads')
if (fs.existsSync(downloadsDir)) {
  const downloads = fs.readdirSync(downloadsDir)
  check(downloads.length === 1 && downloads[0] === zipName, "the participant's browser downloads the ZIP alone", downloads.join(', '))
  if (downloads.includes(zipName)) {
    // The panel downloads afterwards export again: the PDF, the .xlsx and the README
    // carry the time they were generated, so only the CSVs are compared byte for byte.
    const entries = unzip(fs.readFileSync(path.join(downloadsDir, zipName)))
    const others = files.filter(f => f !== zipName).sort()
    check(JSON.stringify(entries.map(e => e.name).sort()) === JSON.stringify(others), "the downloaded ZIP holds every other file of the folder")
    const csvs = entries.filter(e => e.name.endsWith('.csv'))
    const differing = csvs.filter(e => !(hasBom(e.content) && fs.existsSync(path.join(DIR, e.name)) && fs.readFileSync(path.join(DIR, e.name)).equals(e.content)))
    check(csvs.length > 0 && differing.length === 0, "each CSV in the downloaded ZIP has a BOM and equals the folder one", differing.map(e => e.name).join(', '))
  }
}
const fromPanel = path.join(SIM, 'panel', `download_${prefix}_full_experiment.csv`)
if (fs.existsSync(fromPanel) && fs.existsSync(fileOf('full_experiment.csv'))) {
  check(fs.readFileSync(fromPanel).equals(fs.readFileSync(fileOf('full_experiment.csv'))), 'the CSV downloaded from the panel equals the folder one')
}

console.log(`\n${fails} FAIL`)
process.exitCode = fails ? 1 : 0

function dossierNamed(name) {
  return DOSSIERS.find(d => d.displayName === name) ?? { name: '' }
}
