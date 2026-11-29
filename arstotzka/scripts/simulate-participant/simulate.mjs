#!/usr/bin/env node
/**
 * Simulated participant (#106): a whole session played in a real browser against a
 * running copy of the platform, with the boss's messages of messages.py.
 *
 * It signs up, answers the initial questionnaire, reads the tutorial, does the warmup,
 * rests through the baseline video, works the 12 experimental dossiers in the order of
 * the messages and ends on the results page. On the way it does what a participant does
 * when things go wrong, each at a fixed place of the plan:
 *   - the 4 interruptions of the plan (case 2 of IntPhD and of Prof in both I blocks);
 *   - time running out in the first D_NI dossier and in the Prof dossier of the D_I
 *     block, there after the interruption;
 *   - revisions of marks (one after the resumption, one after «Volver» on the rating);
 *   - a reload in the middle of a case, and another one with a NASA-TLX open;
 *   - a cancelled change of dossier and a rating typed out of range.
 * Then it takes the experimenter panel at four points, downloads the export from the
 * panel and writes what it did to scenario.json, which review.mjs checks the export
 * against.
 *
 * Never run it against the database of the experiment: it signs up a participant,
 * which takes a version (A/B) and shifts the alternation. It refuses to start when the
 * panel already lists anybody, but an empty database of the experiment looks the same
 * as a test one: README.md describes the test copy it is meant for.
 *
 *   EXPERIMENTER_PASSWORD=<the test server's> node scripts/simulate-participant/simulate.mjs \
 *     [--base http://localhost:3106] [--out media/Simulation] [--user participant-sim]
 *     [--seed 106] [--channel msedge|chrome] [--headed]
 */
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const APP = path.resolve(HERE, '..', '..')
const REPO = path.resolve(APP, '..')

const argOf = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const BASE = argOf('base', 'http://localhost:3106')
const OUT = path.resolve(argOf('out', path.join(APP, 'media', 'Simulation')))
const USER = argOf('user', 'participant-sim')
const SEED = Number(argOf('seed', '106'))
const CHANNEL = argOf('channel', 'msedge')
const PASSWORD = process.env.EXPERIMENTER_PASSWORD
if (!PASSWORD) {
  console.error('Set EXPERIMENTER_PASSWORD to the experimenter password of the test server.')
  process.exit(1)
}

const DOSSIERS = JSON.parse(fs.readFileSync(path.join(APP, 'prisma', 'seed', 'seed_data', 'dossiers.json'), 'utf8'))
fs.mkdirSync(path.join(OUT, 'downloads'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'panel'), { recursive: true })
fs.writeFileSync(path.join(OUT, 'sim.log'), '')

// Deterministic, so a run with the same seed makes the same marks and ratings.
let state = SEED
const rnd = () => { state = (state * 1103515245 + 12345) & 0x7fffffff; return state / 0x7fffffff }
const between = (a, b) => Math.round(a + rnd() * (b - a))
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const log = (...parts) => {
  const line = `[${new Date().toISOString()}] ${parts.join(' ')}`
  console.log(line)
  fs.appendFileSync(path.join(OUT, 'sim.log'), line + '\n')
}
const scenario = []
const record = entry => {
  scenario.push({ at: new Date().toISOString(), ...entry })
  fs.writeFileSync(path.join(OUT, 'scenario.json'), JSON.stringify(scenario, null, 1))
}

const dossierNamed = name => {
  const d = DOSSIERS.find(x => x.displayName === name)
  if (!d) throw new Error(`No dossier called ${name} in dossiers.json`)
  return d
}

/** The boss's messages for `version` and `seed`, as messages.py sends them. */
function bossPlan(version, seed) {
  const code = [
    'import sys, json',
    'sys.path.insert(0, sys.argv[1])',
    'import messages',
    "steps, order = messages.plan_session('es', sys.argv[2], int(sys.argv[3]))",
    "print(json.dumps({'order': order, 'steps': [dict(number=s.number, block=s.block, urgent=s.urgent, expect=list(s.expect), text=s.text) for s in steps]}))"
  ].join('\n')
  return JSON.parse(execFileSync(process.env.PYTHON || 'python', ['-I', '-c', code, REPO, version, String(seed)], { encoding: 'utf8' }))
}

/**
 * What happens in each case (`<code name>#<case index from 0>`) and each NASA-TLX, by
 * the place of the dossier in the plan, so that any version and seed get the same events.
 */
function scenarioFor(steps) {
  const cases = {}
  const tlx = {}
  const timeRunsOut = new Set()
  const slow = { readMs: 25000, markMs: [9000, 11000] }
  const opened = block => steps.filter(s => s.block === block && s.expect[0] === 'open').map(s => s.expect[1])
  const switches = block => steps.filter(s => s.block === block && s.expect[0] === 'switch').map(s => s.expect.slice(1))

  const [, warmup2] = opened('WARMUP')
  cases[`${warmup2}#0`] = { revise: { afterMarks: 5, rule: 2 } }

  // D_NI: time runs out in the first dossier (about 75 s a case); the second is
  // reloaded in the middle of case 2 and goes «Volver» from the rating in case 3; the
  // third has a cancelled change in case 1 and a rating out of range in case 2.
  const [dni0, dni1, dni2] = opened('D_NI')
  timeRunsOut.add(dni0)
  cases[`${dni0}#0`] = { ...slow, revise: { afterMarks: 4, rule: 1 } }
  cases[`${dni0}#1`] = { ...slow }
  cases[`${dni0}#2`] = { ...slow }
  cases[`${dni1}#1`] = { reloadAfterMarks: 3 }
  cases[`${dni1}#2`] = { ratingBack: true }
  cases[`${dni2}#0`] = { cancelChangeAfterMarks: 2 }
  cases[`${dni2}#1`] = { invalidRatingFirst: true }

  // E_I: IntPhD is left after 2 marks (the message comes at the first) and its first
  // mark is revised on coming back; Prof is left with its 3 rules marked, so on coming
  // back the first action is the verdict.
  const [[eiIntphd, eiProf], [, eiSpinoff]] = switches('E_I')
  cases[`${eiIntphd}#1`] = { switchAfterMarks: 2, onResume: { revise: { rule: 0 } } }
  cases[`${eiProf}#1`] = { switchAfterMarks: 3, onResume: { waitMs: 4000 } }
  tlx[eiSpinoff] = { usePrevious: true }

  // E_NI: the previous weighting in the first NASA-TLX, a reload with the second one
  // open, and a revision of the first rule after the last one in the third dossier.
  const [eni0, eni1, eni2] = opened('E_NI')
  tlx[eni0] = { usePrevious: true }
  tlx[eni1] = { reloadOpen: true }
  cases[`${eni2}#2`] = { revise: { afterMarks: 3, rule: 0 } }

  // D_I: both left at their first mark; time runs out in Prof, after the interruption.
  const [[diIntphd, diProf], [, diSpinoff]] = switches('D_I')
  timeRunsOut.add(diProf)
  cases[`${diIntphd}#1`] = { switchAfterMarks: 1 }
  cases[`${diProf}#0`] = { readMs: 20000, markMs: [8000, 10000] }
  cases[`${diProf}#1`] = { readMs: 8000, switchAfterMarks: 1, onResume: { markMs: [9000, 11000] } }
  cases[`${diProf}#2`] = { readMs: 25000, markMs: [10000, 12000] }
  tlx[diSpinoff] = { usePrevious: true }

  return { cases, tlx, timeRunsOut }
}

// ---- Browser ----
// When the browser closes, playwright-core leaves an internal promise of the closed page
// rejected with TargetClosedError, which Node treats as fatal. Anything else still is.
process.on('unhandledRejection', err => {
  if (err?.name === 'TargetClosedError') return
  console.error(err)
  process.exitCode = 1
})
const browser = await chromium.launch({ channel: CHANNEL, headless: !process.argv.includes('--headed') })
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true, locale: 'es-ES', timezoneId: 'Europe/Madrid' })
await ctx.addCookies([{ name: 'arstotzka_lang', value: 'es', url: BASE }])
const page = await ctx.newPage()
page.setDefaultTimeout(120000)
// The beforeunload warning of every page: a reload goes ahead.
page.on('dialog', d => { log('DIALOG', d.type(), JSON.stringify(d.message())); d.accept().catch(() => {}) })
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log(`console.${m.type()}`, m.text().slice(0, 600).replace(/\s+/g, ' ')) })
page.on('pageerror', e => log('PAGEERROR', e.message))
page.on('download', async dl => {
  const target = path.join(OUT, 'downloads', dl.suggestedFilename())
  await dl.saveAs(target)
  log('download', target)
})
const panelCtx = await browser.newContext({ viewport: { width: 1600, height: 1200 } })

/** The experimenter panel as text (and a screenshot); null if it cannot be read. */
async function readPanel(label) {
  const p = await panelCtx.newPage()
  try {
    await p.goto(`${BASE}/experimenter`)
    if (await p.locator('#password').count()) {
      await p.fill('#password', PASSWORD)
      await p.getByRole('button', { name: 'Enter' }).click()
      await p.getByText('Next signup').waitFor()
    }
    const text = await p.locator('main').innerText()
    if (label) {
      fs.writeFileSync(path.join(OUT, 'panel', `${label}.txt`), text)
      await p.screenshot({ path: path.join(OUT, 'panel', `${label}.png`), fullPage: true })
      // The completeness of the participant's row: NASA-TLX, ratings, verdicts, missing items.
      const row = text.slice(text.indexOf(USER))
      const counts = /(\d+)\/(\d+)\s+(\d+)\/(\d+)\s+(\d+)\/(\d+)\s+(?:(\d+) items|(nothing))/.exec(row)
      record({
        type: 'panel',
        label,
        nasaTlx: counts && `${counts[1]}/${counts[2]}`,
        ratings: counts && `${counts[3]}/${counts[4]}`,
        verdicts: counts && `${counts[5]}/${counts[6]}`,
        missing: counts && (counts[8] ? 0 : Number(counts[7]))
      })
      log('panel snapshot', label)
    }
    return text
  } catch (e) {
    log('panel snapshot FAILED', label, e.message)
    return null
  } finally {
    await p.close()
  }
}

// ---- The dashboard ----
const select = () => page.locator('aside select').first()
const rows = () => page.locator('section table tbody tr')
const selectReady = () => page.waitForFunction(() => { const s = document.querySelector('aside select'); return s && !s.disabled })

async function caseIndex() {
  const m = /Progreso: (\d+) \/ (\d+)/.exec(await page.getByText(/Progreso: \d+ \/ \d+/).innerText())
  return Number(m[1]) - 1
}

/** Picks a dossier in the list: the confirmation opens. With no name, any other dossier still to do. */
async function chooseDossier(name) {
  await selectReady()
  const value = await select().evaluate((s, n) => {
    const options = [...s.options].filter(o => o.value && !o.disabled && o.value !== s.value)
    return (n ? options.find(o => o.textContent.startsWith(n)) : options[0])?.value
  }, name ?? null)
  if (!value) throw new Error(`No option for ${name ?? 'another dossier'}`)
  const label = await select().evaluate((s, v) => [...s.options].find(o => o.value === v).textContent, value)
  await select().selectOption(value)
  await page.getByRole('button', { name: 'Confirmar y comenzar' }).waitFor()
  return label
}

async function openDossier(name, how) {
  log('OPEN', name, how)
  await chooseDossier(name)
  await sleep(between(800, 1600))
  await page.getByRole('button', { name: 'Confirmar y comenzar' }).click()
  record({ type: 'confirm', dossier: name, how })
  await page.locator('h3', { hasText: name }).waitFor()
  await selectReady()
  await rows().first().waitFor()
}

async function cancelledChange() {
  const label = await chooseDossier(null)
  log('CANCELLED CHANGE to', label)
  record({ type: 'choose', dossier: label })
  await sleep(3000)
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
  record({ type: 'cancel', dossier: label })
}

async function marksOnScreen() {
  return rows().evaluateAll(trs => trs.map(tr => {
    const radios = tr.querySelectorAll('input[type=radio]')
    return radios[0].checked ? 'PASS' : radios[1].checked ? 'DENIED' : null
  }))
}

async function mark(dossier, caseIdx, row, value, why) {
  await rows().nth(row).locator('input[type=radio]').nth(value === 'PASS' ? 0 : 1).click()
  record({ type: 'mark', dossier: dossier.displayName, caseNumber: dossier.cases[caseIdx].caseNumber, row, ruleId: dossier.rules[row].id, mark: value, why })
}

const flip = m => (m === 'PASS' ? 'DENIED' : 'PASS')

/** Changes the mark of `row` to the other value: a revision of the mark. */
async function reviseMark(dossier, caseIdx, row, why) {
  await mark(dossier, caseIdx, row, flip((await marksOnScreen())[row]), why)
}
const rightMark = (dossier, caseIdx, row) =>
  dossier.cases[caseIdx].failedRules.includes(dossier.rules[row].id) ? 'DENIED' : 'PASS'

async function reloadPage(caseNumber, why) {
  log('RELOAD', why)
  record({ type: 'reload', caseNumber, why })
  await Promise.all([
    page.waitForEvent('load'),
    page.evaluate(() => location.reload()).catch(() => {})
  ])
  // Not 'networkidle': with no dossier open the aquarium video keeps streaming.
  await sleep(3000)
}

/**
 * Marks the rules still unmarked, about 1 in 8 wrong. Returns 'left' when the case is left
 * for another dossier, 'reloaded' after reloading the page, and 'done' otherwise.
 */
async function markRules(dossier, caseIdx, opts) {
  const n = dossier.rules.length
  const markMs = opts.markMs ?? (n > 3 ? [900, 2200] : [1200, 2800])
  const caseNumber = dossier.cases[caseIdx].caseNumber
  const already = (await marksOnScreen()).filter(Boolean).length
  for (let row = already; row < n; row++) {
    const right = rightMark(dossier, caseIdx, row)
    const value = rnd() < 0.12 ? flip(right) : right
    await mark(dossier, caseIdx, row, value, value === right ? 'right' : 'wrong')
    const marked = row + 1
    if (opts.revise?.afterMarks === marked) {
      await sleep(between(1000, 2000))
      await reviseMark(dossier, caseIdx, opts.revise.rule, 'revision')
    }
    if (opts.cancelChangeAfterMarks === marked) { await sleep(1500); await cancelledChange() }
    if (opts.reloadAfterMarks === marked) {
      await sleep(1500)
      await reloadPage(caseNumber, `${caseNumber} after ${marked} marks`)
      return 'reloaded'
    }
    if (opts.switchAfterMarks === marked) {
      record({ type: 'leave', dossier: dossier.displayName, caseNumber })
      return 'left'
    }
    if (row < n - 1) await sleep(between(...markMs))
  }
  return 'done'
}

async function verdictAndRating(dossier, caseIdx, opts) {
  const caseNumber = dossier.cases[caseIdx].caseNumber
  const approve = (await marksOnScreen()).every(m => m === 'PASS')
  await page.getByRole('button', { name: approve ? 'Aprobar' : 'Denegar', exact: true }).click()
  record({ type: 'verdict', dossier: dossier.displayName, caseNumber, decision: approve ? 'APPROVE' : 'REJECT' })
  const input = page.locator('#mental-effort-rating')
  await input.waitFor()
  await sleep(between(1500, 3000))
  if (opts.ratingBack) {
    await page.getByRole('button', { name: 'Volver', exact: true }).click()
    record({ type: 'ratingBack', caseNumber })
    await sleep(1500)
    await reviseMark(dossier, caseIdx, dossier.rules.length - 1, 'revision after Volver')
    await sleep(1200)
    return verdictAndRating(dossier, caseIdx, { ...opts, ratingBack: false })
  }
  if (opts.invalidRatingFirst) {
    await input.fill('0')
    await page.getByRole('button', { name: 'Confirmar y guardar' }).click()
    await sleep(1000)
    const shown = await page.locator('p.text-red-600').allInnerTexts()
    log('RATING OUT OF RANGE:', JSON.stringify(shown))
    record({ type: 'invalidRating', caseNumber, shown })
  }
  const rating = dossier.rules.length > 3 ? between(5, 9) : between(1, 6)
  await input.fill(String(rating))
  await page.getByRole('button', { name: 'Confirmar y guardar' }).click()
  record({ type: 'rating', caseNumber, rating })
  await input.waitFor({ state: 'hidden' })
}

async function nasaTlx(name, what, { last, afterWarmup }) {
  const modal = page.locator('#nasa-modal-content')
  await modal.waitFor()
  if (what.reloadOpen) {
    await sleep(2000)
    await reloadPage(null, `NASA-TLX of ${name} open`)
    await modal.waitFor()
  }
  await sleep(1500)
  const values = Array.from({ length: 6 }, () => between(1, 9))
  // React reads a range input from its input event, with the value set natively.
  await modal.locator('input[type=range]').evaluateAll((inputs, vals) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    inputs.forEach((input, k) => {
      setValue.call(input, String(vals[k]))
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
  }, values)
  await sleep(800)
  await page.getByRole('button', { name: 'Continuar a la parte 2' }).click()
  let usedPrevious = false
  const loadPrevious = page.getByRole('button', { name: 'Cargar la ponderación anterior' })
  if (what.usePrevious && await loadPrevious.count() && await loadPrevious.isEnabled()) {
    await loadPrevious.click()
    usedPrevious = true
  } else {
    const pairs = modal.locator('div.grid > div')
    for (let k = 0, count = await pairs.count(); k < count; k++) {
      await pairs.nth(k).locator('button').nth(rnd() < 0.6 ? 0 : 1).click()
    }
  }
  await sleep(800)
  await page.getByRole('button', { name: 'Enviar evaluación' }).click()
  await modal.waitFor({ state: 'hidden' })
  record({ type: 'nasaTlx', dossier: name, ratings0to10: values, usedPrevious })
  log('NASA-TLX sent', name, JSON.stringify(values), usedPrevious ? '(previous weighting)' : '')
  if (afterWarmup) {
    log('baseline video: 2 min')
    await page.getByRole('button', { name: 'Minimizar' }).waitFor({ timeout: 200000 })
    await sleep(1500)
    await page.getByRole('button', { name: 'Minimizar' }).click()
  } else if (!last) {
    await page.getByRole('button', { name: 'Volver al panel' }).click()
  }
}

/** Works the dossier on screen until it is finished ('finished') or left for another ('left'). */
async function workDossier(name, plan, { resumed }) {
  const dossier = dossierNamed(name)
  let first = true
  for (;;) {
    const idx = await caseIndex()
    let opts = plan.cases[`${name}#${idx}`] ?? {}
    if (resumed && first) {
      // Back on the case left: no new switch, and what the resumption brings.
      const onResume = opts.onResume ?? {}
      opts = { ...opts, ...onResume, switchAfterMarks: undefined }
      await sleep(onResume.waitMs ?? between(2000, 4000))
      if (onResume.revise) {
        await reviseMark(dossier, idx, onResume.revise.rule, 'revision after resumption')
        await sleep(between(1200, 2000))
      }
    } else {
      await sleep(opts.readMs ?? between(3000, 6000))
    }
    first = false
    let outcome = await markRules(dossier, idx, opts)
    if (outcome === 'reloaded') {
      // Back on the same case, with its marks restored.
      await rows().first().waitFor()
      await selectReady()
      await sleep(1500)
      const restored = await marksOnScreen()
      log('after reload: case', (await caseIndex()) + 1, 'marks', JSON.stringify(restored))
      record({ type: 'afterReload', caseNumber: dossier.cases[idx].caseNumber, marks: restored })
      await sleep(between(2000, 3000))
      outcome = await markRules(dossier, idx, { ...opts, reloadAfterMarks: undefined })
    }
    if (outcome === 'left') { log('LEAVING', name, 'case', idx + 1); return 'left' }
    await sleep(between(800, 2000))
    await verdictAndRating(dossier, idx, opts)
    if (idx === dossier.cases.length - 1) return 'finished'
    await page.waitForFunction(i => /Progreso: (\d+)/.exec(document.body.innerText)?.[1] === String(i + 2), idx)
  }
}

// ---- The session ----
try {
  const before = await readPanel(null)
  if (before === null) throw new Error(`Cannot read the experimenter panel at ${BASE}: is the test server up, with EXPERIMENTER_PASSWORD?`)
  const signedUp = Number(/(\d+) participants?/.exec(before)?.[1] ?? NaN)
  if (signedUp !== 0) throw new Error(`The panel at ${BASE} lists ${signedUp} participants: run this only on an empty test database (README.md).`)
  const version = /Next signup: version ([AB])/.exec(before)?.[1]
  if (!version) throw new Error('The panel does not say the version of the next signup')
  const { order, steps } = bossPlan(version, SEED)
  const plan = scenarioFor(steps)
  record({ type: 'plan', version, seed: SEED, order })
  for (const name of plan.timeRunsOut) record({ type: 'expectTimeUp', dossier: name })
  log(`version ${version}, seed ${SEED}:`, order.join(' | '))

  log('login')
  await page.goto(BASE)
  await page.fill('#username', USER)
  await page.getByRole('button', { name: 'Acceder al sistema' }).click()
  await page.waitForURL('**/questionnaire')

  log('initial questionnaire')
  await page.fill('#age', '27')
  for (const [sel, idx] of [['#gender', 2], ['#motherLanguage', 1], ['#study', 3], ['select[name=computerUse]', 4], ['select[name=dominantHand]', 1], ['select[name=wearGlasses]', 2], ['select[name=drowsiness]', 2], ['select[name=hunger]', 3]]) {
    await page.locator(sel).selectOption({ index: idx })
  }
  await page.fill('#work', 'Investigadora predoctoral')
  for (const [k, item] of ['timeSinceSmoke', 'timeSinceCaffeine', 'timeSinceAlcohol', 'timeSinceActivity', 'timeSinceStress'].entries()) {
    await page.locator(`input[name=${item}]`).nth([5, 1, 5, 3, 2][k]).check()
  }
  await page.fill('#readyConfirmation', 'estoy preparado')
  await page.getByRole('button', { name: 'Guardar cuestionario' }).click()
  await page.waitForURL('**/dashboard**')

  log('tutorial')
  await page.getByText(/Paso 1\/\d+/).waitFor()
  const totalSteps = Number(/Paso 1\/(\d+)/.exec(await page.getByText(/Paso 1\/\d+/).innerText())[1])
  for (let k = 0; k < totalSteps; k++) {
    await sleep(700)
    await page.getByRole('button', { name: k === totalSteps - 1 ? 'Cerrar' : /Siguiente/ }).last().click()
  }
  await page.getByText(/Paso \d+\/\d+/).waitFor({ state: 'hidden' })

  const warmupLast = steps.filter(s => s.block === 'WARMUP').at(-1).expect[1]
  const iBlocks = steps.filter(s => s.block.endsWith('_I'))
  const lastOfFirstIBlock = iBlocks.filter(s => s.block === iBlocks[0].block).at(-1).expect[1]
  for (const step of steps) {
    // ['open', d], ['resume', d] or ['switch', dossier left, dossier opened]
    const [action, named, opened] = step.expect
    log(`MESSAGE ${step.number} [${step.block}]`, JSON.stringify(step.text))
    record({ type: 'bossMessage', number: step.number, block: step.block, text: step.text })
    await sleep(step.urgent ? between(2000, 3500) : between(1500, 3000))
    const target = action === 'switch' ? opened : named
    await openDossier(target, action)
    const outcome = await workDossier(target, plan, { resumed: action === 'resume' })
    if (outcome !== 'finished') continue
    await nasaTlx(target, plan.tlx[target] ?? {}, { last: step.number === steps.length, afterWarmup: target === warmupLast })
    if (target === warmupLast) await readPanel('1_after_warmup')
    if (target === lastOfFirstIBlock) await readPanel('2_after_first_I_block')
    if (step.number === steps.length - 2) await readPanel('3_two_dossiers_left')
  }

  log('final window')
  await page.getByRole('button', { name: 'Cerrar', exact: true }).waitFor({ timeout: 300000 })
  await sleep(4000)
  fs.writeFileSync(path.join(OUT, 'final_window.txt'), await page.locator('div.fixed.inset-0').last().innerText())
  await page.screenshot({ path: path.join(OUT, 'final_window.png'), fullPage: true })
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click()
  await page.waitForURL('**/thank-you')
  await page.waitForLoadState('load')
  await sleep(3000)
  fs.writeFileSync(path.join(OUT, 'thank_you.txt'), await page.locator('body').innerText())
  await page.screenshot({ path: path.join(OUT, 'thank_you.png'), fullPage: true })

  await readPanel('4_end')
  for (const file of ['csv', 'pdf', 'zip']) {
    const res = await panelCtx.request.get(`${BASE}/experimenter/download?participant=${encodeURIComponent(USER)}&file=${file}`)
    const name = /filename\*=UTF-8''([^;]+)/.exec(res.headers()['content-disposition'] ?? '')?.[1]
    fs.writeFileSync(path.join(OUT, 'panel', `download_${decodeURIComponent(name ?? file)}`), await res.body())
    log('panel download', file, res.status())
  }
  log('DONE')
} catch (e) {
  log('FAILED', e.stack)
  await page.screenshot({ path: path.join(OUT, 'failure.png'), fullPage: true }).catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close().catch(() => {})
}
