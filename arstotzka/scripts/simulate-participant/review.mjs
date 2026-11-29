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
 * --sim is the --out of simulate.mjs: scenario.json, the files the participant's browser
 * downloaded and those downloaded from the panel. --previous lists the Dossiers_Version
 * of earlier exports, which must differ when the rules have changed.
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
  const [headers, ...body] = all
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
const csv = table => parseCsv(fs.readFileSync(path.join(DIR, `${prefix}_${table}.csv`), 'utf8'))
const hasBom = buffer => buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf

// ---- What the participant did ----
const plan = SCENARIO.find(e => e.type === 'plan')
const of = type => SCENARIO.filter(e => e.type === type)
const finalMarks = {}
const revisions = {}
for (const e of of('mark')) {
  finalMarks[e.caseNumber] ??= {}
  const before = finalMarks[e.caseNumber][e.row]
  if (before !== undefined && before !== e.mark) revisions[e.caseNumber] = (revisions[e.caseNumber] ?? 0) + 1
  finalMarks[e.caseNumber][e.row] = e.mark
}
const verdicts = Object.fromEntries(of('verdict').map(e => [e.caseNumber, e.decision]))
const ratings = Object.fromEntries(of('rating').map(e => [e.caseNumber, e.rating]))
const leftCases = of('leave').map(e => e.caseNumber)
const reloadedCases = of('reload').map(e => e.caseNumber).filter(Boolean)
const expectedTimeUp = of('expectTimeUp').map(e => e.dossier).sort()
console.log(`Export ${DIR}\nPlan: version ${plan?.version}, seed ${plan?.seed}`)

section('Files (EXPORTS.md §1)')
for (const table of ['baseline', 'dossiers', 'cases', 'case_rules', 'case_laps', 'rule_events', 'events', 'nasa_tlx', 'conditions', 'global', 'codebook', 'full_experiment']) {
  const name = `${prefix}_${table}.csv`
  check(files.includes(name) && hasBom(fs.readFileSync(path.join(DIR, name))), `${table}.csv, with BOM`)
}
for (const ext of ['xlsx', 'pdf', 'zip']) check(files.includes(`${prefix}_full_experiment.${ext}`), `full_experiment.${ext}`)
check(files.includes('README.txt'), 'README.txt')

section('Columns and rows')
const COLUMNS = { baseline: 16, dossiers: 27, cases: 46, case_rules: 28, case_laps: 22, rule_events: 25, events: 20, nasa_tlx: 36, conditions: 19, global: 10, full_experiment: 44 }
const T = {}
for (const [table, columns] of Object.entries(COLUMNS)) {
  T[table] = csv(table)
  check(T[table].headers.length === columns, `${table}.csv: ${columns} columns`, T[table].headers.length)
  const ragged = T[table].raw.filter(r => r.length !== T[table].headers.length).length
  check(ragged === 0, `${table}.csv: every row has every column`, ragged)
}
const caseCount = DOSSIERS.reduce((s, d) => s + d.cases.length, 0)
const ruleCount = DOSSIERS.reduce((s, d) => s + d.rules.length * d.cases.length, 0)
check(T.dossiers.rows.length === DOSSIERS.length, `dossiers.csv: ${DOSSIERS.length} rows`, T.dossiers.rows.length)
check(T.cases.rows.length === caseCount, `cases.csv: ${caseCount} rows`, T.cases.rows.length)
check(T.case_rules.rows.length === ruleCount, `case_rules.csv: ${ruleCount} rows`, T.case_rules.rows.length)
check(T.nasa_tlx.rows.length === DOSSIERS.length, `nasa_tlx.csv: ${DOSSIERS.length} rows`, T.nasa_tlx.rows.length)
check(T.conditions.rows.length === 4, 'conditions.csv: 4 rows', T.conditions.rows.length)
check(T.full_experiment.rows.length === 36, 'full_experiment.csv: 36 rows', T.full_experiment.rows.length)

section('case_rules.csv against the material and the marks')
const wrong = []
for (const r of T.case_rules.rows) {
  const d = DOSSIERS.find(x => x.name === r.Dossier_Key)
  const c = d.cases.find(x => x.caseNumber === r.Case_Number)
  const idx = d.rules.findIndex(x => x.id === r.Rule_ID)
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
    Produced_Value_Type: rule.produces ? (solution?.type ?? rule.produces.type) : '',
    Logical_Form: rule.logicalForm ?? '',
    CorrectMark: failed ? 'DENIED' : 'PASS',
    Breach_Type: failed ? (c.breachTypes?.[rule.id] ?? '') : '',
    UserMark: finalMarks[c.caseNumber]?.[idx] ?? '',
    Outcome: failed ? (r.UserMark === 'DENIED' ? 'HIT' : 'MISS') : (r.UserMark === 'DENIED' ? 'FALSE_ALARM' : 'CORRECT_REJECTION'),
    IsCorrect: r.UserMark === r.CorrectMark ? 'TRUE' : 'FALSE'
  }
  const differing = Object.entries(expected).filter(([k, v]) => r[k] !== v).map(([k, v]) => `${k} «${r[k]}» != «${v}»`)
  if (differing.length) wrong.push(`${r.Case_Number} ${r.Rule_ID}: ${differing.join('; ')}`)
}
check(wrong.length === 0, 'Panel_Position, chain columns, marks, breach types and outcomes', `${wrong.length} rows wrong`)
for (const w of wrong.slice(0, 30)) console.log(`       ${w}`)
const outOfOrder = [...new Set(T.case_rules.rows.map(r => r.Case_Number))]
  .filter(cn => T.case_rules.rows.filter(r => r.Case_Number === cn).some((r, i) => Number(r.Panel_Position) !== i + 1))
check(outOfOrder.length === 0, 'the rules of each case go in panel order', outOfOrder.join(', '))

section('cases.csv against what the participant did')
const caseWrong = []
for (const r of T.cases.rows) {
  const k = r.Case_Number
  if (verdicts[k] && r.Decision !== verdicts[k]) caseWrong.push(`${k}: Decision ${r.Decision} != ${verdicts[k]}`)
  if (ratings[k] !== undefined && Number(r.Mental_Effort) !== ratings[k]) caseWrong.push(`${k}: Mental_Effort ${r.Mental_Effort} != ${ratings[k]}`)
  if (Number(r.Mark_Revisions || 0) !== (revisions[k] ?? 0)) caseWrong.push(`${k}: Mark_Revisions ${r.Mark_Revisions} != ${revisions[k] ?? 0}`)
  const interrupted = leftCases.includes(k)
  if ((r.Interrupted === 'TRUE') !== interrupted) caseWrong.push(`${k}: Interrupted ${r.Interrupted}`)
  if (interrupted && !(Number(r.Resumption_Lag_Ms) > 0)) caseWrong.push(`${k}: no Resumption_Lag_Ms`)
  if (!interrupted && r.Resumption_Lag_Ms !== '') caseWrong.push(`${k}: Resumption_Lag_Ms without an interruption`)
  if (reloadedCases.includes(k) && Number(r.Laps_Count) < 2) caseWrong.push(`${k}: reloaded but Laps_Count ${r.Laps_Count}`)
}
check(caseWrong.length === 0, `Decision, Mental_Effort, Mark_Revisions, Interrupted (${leftCases.length} cases left), Resumption_Lag_Ms and reloads`, caseWrong.join(' | '))
const trialOrder = T.cases.rows.filter(r => r.Phase === 'EXPERIMENTAL').sort((a, b) => Number(a.Trial_Number) - Number(b.Trial_Number))
const firstLapStart = Object.fromEntries(Object.entries(Object.groupBy(T.case_laps.rows, r => r.Case_Number))
  .map(([cn, laps]) => [cn, laps.map(l => l.Lap_Started_At).sort()[0]]))
check(trialOrder.every((r, i, a) => i === 0 || firstLapStart[a[i - 1].Case_Number] <= firstLapStart[r.Case_Number]), 'Trial_Number follows the first lap of each case')

section('dossiers.csv and events.csv')
const timedOut = T.dossiers.rows.filter(r => r.Timed_Out === 'TRUE').map(r => r.Dossier_Name).sort()
check(JSON.stringify(timedOut) === JSON.stringify(expectedTimeUp), `Timed_Out in ${expectedTimeUp.join(', ')}`, timedOut.join(', '))
check(T.dossiers.rows.every(r => r.Session_Status === 'COMPLETED'), 'every dossier COMPLETED')
const count = {}
for (const r of T.events.rows) count[r.Event_Type] = (count[r.Event_Type] ?? 0) + 1
console.log(`  ${JSON.stringify(count)}`)
const expectedCounts = {
  EXPERIMENT_STARTED: 1,
  EXPERIMENT_FINISHED: 1,
  DOSSIER_TIME_UP: expectedTimeUp.length,
  PAGE_RELOADED: of('reload').length,
  DOSSIER_CHANGE_CANCELLED: of('cancel').length,
  DOSSIER_SUSPENDED: leftCases.length,
  RATING_BACK: of('ratingBack').length,
  VERDICT: of('verdict').length,
  RATING_CONFIRMED: of('rating').length,
  NASA_TLX_SUBMITTED: of('nasaTlx').length
}
for (const [type, n] of Object.entries(expectedCounts)) check((count[type] ?? 0) === n, `${type}: ${n}`, count[type] ?? 0)
check(T.events.rows.every((r, i, a) => i === 0 || a[i - 1].Occurred_At <= r.Occurred_At), 'events in time order')
check(T.case_laps.rows.every(r => r.Lap_End_Reason && r.Lap_Started_At && r.Lap_Ended_At), 'every lap has its start, end and Lap_End_Reason')
const lapSums = T.cases.rows.filter(c => T.case_laps.rows.filter(l => l.Case_Number === c.Case_Number).reduce((s, l) => s + Number(l.Session_Time_Ms), 0) !== Number(c.TimeSpent_Ms))
check(lapSums.length === 0, 'the laps of each case add up to TimeSpent_Ms', lapSums.map(c => c.Case_Number).join(', '))
check(T.rule_events.rows.length === of('mark').length, `rule_events.csv: one row per mark (${of('mark').length})`, T.rule_events.rows.length)

section('nasa_tlx.csv')
for (const r of T.nasa_tlx.rows) {
  const given = of('nasaTlx').find(e => e.dossier === r.Dossier_Name)
  const stored = ['MentalDemand', 'PhysicalDemand', 'TemporalDemand', 'Performance', 'Effort', 'Frustration'].map(h => Number(r[h]))
  check(given && JSON.stringify(stored) === JSON.stringify(given.ratings0to10.map(v => v * 10)) && r.Weights_Sum === '15', `${r.Dossier_Name}: ratings as given, weights add up to 15`, stored.join(','))
}

section('full_experiment.csv and .xlsx')
const fe = T.full_experiment
check(fe.rows.every((r, i) => Number(r.Trial_Number) === i + 1), 'Trial_Number 1..36, in row order')
check(new Set(fe.rows.map(r => r.Dossier_Order)).size === 12, 'Dossier_Order 1..12')
check(fe.rows.every(r => r.Case_Number && !r.Case_Number.startsWith('W')), 'no warmup case')
const sheets = await (readXlsx.default ?? readXlsx)(path.join(DIR, `${prefix}_full_experiment.xlsx`))
const sheet = sheets[0]?.data ?? sheets
check(JSON.stringify(sheet[0]) === JSON.stringify(fe.headers), 'xlsx: the headers of the CSV')
const cellDiffs = []
sheet.slice(1).forEach((row, i) => row.forEach((x, k) => {
  const shown = x === null || x === undefined ? '' : x === true ? 'TRUE' : x === false ? 'FALSE' : String(x)
  const c = fe.raw[i]?.[k]
  if (shown !== c && !(c !== '' && Number(c) === Number(shown))) cellDiffs.push(`row ${i + 1} ${sheet[0][k]}`)
}))
check(sheet.length - 1 === fe.rows.length && cellDiffs.length === 0, 'xlsx: the rows and cells of the CSV', cellDiffs.slice(0, 5).join(', '))

section('global.csv')
const g = T.global.rows[0]
console.log(`  ${JSON.stringify(g)}`)
check(g.Total_Rules === '162', 'Total_Rules 162', g.Total_Rules)
if (PREVIOUS) {
  const earlier = fs.readdirSync(PREVIOUS)
    .map(folder => path.join(PREVIOUS, folder))
    .filter(folder => fs.statSync(folder).isDirectory())
    .flatMap(folder => fs.readdirSync(folder).filter(f => f.endsWith('_global.csv')).map(f => parseCsv(fs.readFileSync(path.join(folder, f), 'utf8')).rows[0]?.Dossiers_Version))
    .filter(Boolean)
  console.log(`  earlier Dossiers_Version: ${[...new Set(earlier)].join(', ') || 'none'}`)
  check(!earlier.includes(g.Dossiers_Version), 'Dossiers_Version differs from the earlier exports', g.Dossiers_Version)
}

section('ZIP and downloads')
const zipName = `${prefix}_full_experiment.zip`
const entries = unzip(fs.readFileSync(path.join(DIR, zipName)))
const others = files.filter(f => f !== zipName).sort()
check(JSON.stringify(entries.map(e => e.name).sort()) === JSON.stringify(others), 'the ZIP holds every other file of the folder')
check(entries.every(e => fs.readFileSync(path.join(DIR, e.name)).equals(e.content)), 'each file in the ZIP equals the one in the folder')
const finished = new Date(g.Experiment_Finished_At)
const badDates = entries.filter(e => {
  const stamp = Date.UTC(e.year, e.month - 1, e.day, e.hour, e.minute)
  return e.month < 1 || e.month > 12 || Math.abs(stamp - finished.getTime()) > 2 * 24 * 3600 * 1000
})
check(badDates.length === 0, 'the files in the ZIP are dated on the day of the export',
  badDates.slice(0, 1).map(e => `${e.name} ${e.year}-${e.month}-${e.day} ${e.hour}:${e.minute}`).join(''))
const downloaded = path.join(SIM, 'downloads', `${prefix}_full_experiment.csv`)
if (fs.existsSync(downloaded)) {
  check(hasBom(fs.readFileSync(downloaded)), "the CSV downloaded by the participant's browser has a BOM")
}
const fromPanel = path.join(SIM, 'panel', `download_${prefix}_full_experiment.csv`)
if (fs.existsSync(fromPanel)) {
  check(fs.readFileSync(fromPanel).equals(fs.readFileSync(path.join(DIR, `${prefix}_full_experiment.csv`))), 'the CSV downloaded from the panel equals the folder one')
}

console.log(`\n${fails} FAIL`)
process.exitCode = fails ? 1 : 0
