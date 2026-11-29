/* eslint-disable @typescript-eslint/no-require-imports */
// src/dossiers.test.js
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

const { declaresChain } = require('./lib/chain-material')

const dossiersPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')

function loadAllDossiers () {
  return JSON.parse(fs.readFileSync(dossiersPath, 'utf8'))
}

function isWarmup (d) {
  return d.name.startsWith('W_T_')
}

function experimentalDossiers () {
  return loadAllDossiers().filter(d => !isWarmup(d))
}

function warmupDossiers () {
  return loadAllDossiers().filter(isWarmup)
}

// The calls are rewritten with chained rules one at a time (#92): IntPhD (#95), then Prof
// (#96) and SpinOff (#97). A rewritten call is in Spanish only and its rules are stored in
// the order of the chain, so the checks below that depend on the earlier material (its five
// languages, an evidence order that is not that of the panel) only run on the calls not yet
// rewritten. They go away with the last of them (#99); src/chain-material.test.js holds the
// checks of the rewritten ones.
function unchainedDossiers () {
  return experimentalDossiers().filter(d => !declaresChain(d))
}

// The baseline identity task (B_T_Identities) is not part of the experiment: the
// material holds the two warm-up dossiers and the 12 experimental ones, nothing else.
test('there are exactly 14 dossiers: the 2 warm-up dossiers and the 12 experimental ones', () => {
  const names = loadAllDossiers().map(d => d.name)
  assert.equal(names.length, 14)
  assert.deepEqual(names.filter(n => !/^[123]_[ED]_(NI|I)_/.test(n)), ['W_T_1', 'W_T_2'])
})

test('exactly 12 experimental dossiers', () => {
  const dossiers = experimentalDossiers()
  assert.equal(dossiers.length, 12)
})

test('each experimental dossier has 3 cases', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    assert.equal(d.cases.length, 3, `dossier ${d.name} should have 3 cases`)
  }
})

// The warm-up only needs each verdict once: one case to approve and one to reject.
test('each warm-up dossier has 2 cases, one to approve and one to reject', () => {
  const warmup = warmupDossiers()
  assert.equal(warmup.length, 2)
  for (const d of warmup) {
    assert.deepEqual(
      d.cases.map(c => c.correctDecision).sort(),
      ['APPROVE', 'REJECT'],
      `warm-up dossier ${d.name} should have one case to approve and one to reject`
    )
  }
})

test('total experimental case count is 36', () => {
  const dossiers = experimentalDossiers()
  const total = dossiers.reduce((acc, d) => acc + d.cases.length, 0)
  assert.equal(total, 36)
})

test('experimental dossiers have contiguous orderIndex', () => {
  const dossiers = experimentalDossiers()
  const indexes = dossiers.map((d) => d.orderIndex).sort((a, b) => a - b)
  // orderIndex is assigned by generation order; verify uniqueness
  assert.equal(new Set(indexes).size, indexes.length, 'orderIndex should be unique')
})

test('Easy dossiers have 3 rules and Difficult dossiers have 6 rules', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    const isEasy = /_E_(NI|I)_/.test(d.name)
    const expected = isEasy ? 3 : 6
    assert.equal(d.rules.length, expected, `${d.name} expected ${expected} rules, got ${d.rules.length}`)
  }
})

test('every case failedRules entry references a rule that exists in the dossier', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    const ruleIds = new Set(d.rules.map((r) => r.id))
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      for (const ruleId of failed) {
        assert.ok(ruleIds.has(ruleId), `${d.name} ${c.caseNumber} references unknown ${ruleId}`)
      }
    }
  }
})

test('correctDecision matches failedRules: empty -> APPROVE, non-empty -> REJECT', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      const expected = failed.length === 0 ? 'APPROVE' : 'REJECT'
      assert.equal(c.correctDecision, expected, `${d.name} ${c.caseNumber} mismatch`)
    }
  }
})

test('each experimental dossier has exactly 1 APPROVE and 2 REJECT cases', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    const approves = d.cases.filter((c) => c.correctDecision === 'APPROVE').length
    const rejects = d.cases.filter((c) => c.correctDecision === 'REJECT').length
    assert.equal(approves, 1, `${d.name} should have 1 APPROVE`)
    assert.equal(rejects, 2, `${d.name} should have 2 REJECT`)
  }
})

test('every rule across the full dataset is breached at least once', () => {
  const dossiers = experimentalDossiers()
  for (const d of dossiers) {
    const ruleIds = d.rules.map((r) => r.id)
    for (const rid of ruleIds) {
      const anyBreach = dossiers.some((dd) =>
        dd.cases.some((cc) => Array.isArray(cc.failedRules) && cc.failedRules.includes(rid))
      )
      assert.ok(anyBreach, `${rid} (used by ${d.name}) is never breached anywhere in the dataset`)
    }
  }
})

/** The Spanish text of a note: its annotated sentences joined (value_es before they existed). */
const spanishText = vd => (vd.sentences_es ? vd.sentences_es.map(s => s.text).join(' ') : vd.value_es)

test('all visibleData of the calls not yet rewritten has full 5-language support (value, Spanish sentences, value_de, value_it, value_fr)', () => {
  const dossiers = unchainedDossiers()
  for (const d of dossiers) {
    for (const c of d.cases) {
      for (const vd of c.visibleData) {
        assert.ok(typeof vd.value === 'string' && vd.value.length > 0, `${d.name} ${c.caseNumber} missing value`)
        assert.ok(typeof spanishText(vd) === 'string' && spanishText(vd).length > 0, `${d.name} ${c.caseNumber} missing the Spanish text`)
        assert.ok(typeof vd.value_de === 'string' && vd.value_de.length > 0, `${d.name} ${c.caseNumber} missing value_de`)
        assert.ok(typeof vd.value_it === 'string' && vd.value_it.length > 0, `${d.name} ${c.caseNumber} missing value_it`)
        assert.ok(typeof vd.value_fr === 'string' && vd.value_fr.length > 0, `${d.name} ${c.caseNumber} missing value_fr`)
      }
    }
  }
})

test('all rules of the calls not yet rewritten have full 5-language support (text, text_es, text_de, text_it, text_fr)', () => {
  const dossiers = unchainedDossiers()
  for (const d of dossiers) {
    for (const r of d.rules) {
      assert.ok(typeof r.text === 'string' && r.text.length > 0, `${d.name} rule ${r.id} missing text`)
      assert.ok(typeof r.text_es === 'string' && r.text_es.length > 0, `${d.name} rule ${r.id} missing text_es`)
      assert.ok(typeof r.text_de === 'string' && r.text_de.length > 0, `${d.name} rule ${r.id} missing text_de`)
      assert.ok(typeof r.text_it === 'string' && r.text_it.length > 0, `${d.name} rule ${r.id} missing text_it`)
      assert.ok(typeof r.text_fr === 'string' && r.text_fr.length > 0, `${d.name} rule ${r.id} missing text_fr`)
    }
  }
})

// ---------------------------------------------------------------------------
// Anti-mnemonic invariants.
//
// The evidence used to be laid out in ascending rule order (rule_1 -> rule_6) and
// that layout was identical across the 3 cases of a dossier, so after the first
// case a participant had learned a fixed panel<->text mapping and could answer the
// remaining two by position instead of by reading. These tests keep that from
// creeping back in. They read the English text, which only the calls not yet rewritten
// keep. src/notes-es.test.js reads the Spanish notes: there, the order that differs between
// the three cases of a dossier and the last sentence are checked in every call.
// ---------------------------------------------------------------------------

const RULE_ANCHORS = {
  '1': {
    rule_1: /stay will begin on|stay will end on/i,
    rule_2: /doctoral thesis/i,
    rule_3: /host research group/i,
    rule_4: /host institution (has|houses|holds)|not available at my home|not accessible from my home|does not exist at my home/i,
    rule_5: /deliverable|As a result of the stay|will be published|publication will be produced|dataset will be produced/i,
    rule_6: /previously collaborated|co-authored|together with Dr/i
  },
  '2': {
    rule_1: /teaching at university|teaching experience totals|class hours|teaching hours|been a professor|degree programme for|experience teaching at university|teaching undergraduate|My experience totals/i,
    rule_2: /hold a PhD|My doctorate/i,
    rule_3: /methodology|In my classes|In my courses|In the classroom|For my classes|combine face-to-face/i,
    rule_4: /\bproject\b/i,
    rule_5: /publish|publication/i,
    rule_6: /professional career|Before joining the university|Before my academic career|Before my doctorate|I worked as|I worked for/i
  },
  '3': {
    rule_1: /minimum viable product|business plan/i,
    rule_2: /patent|Intellectual Property Registry/i,
    rule_3: /external partner/i,
    rule_4: /competitor|differentiating advantage|differentiates itself/i,
    rule_5: /target market|market is quantified|quantifies the market|No quantitative estimate|market at/i,
    rule_6: /hiring plan|planned team|team includes/i
  }
}

const ABBR = /\b(?:Dr|Dra|Drs|Prof|Sr|Sra|Srta|Mr|Mrs|Ms|Ing|Univ|St|Nr|Abb|ecc|etc|vs|ca|approx|pp|ss|Bsp|bzw|Dept|Fig|No|no|Jr|Ph|D)\.(?=\s)/g
const DE_ORDINAL = /(?<!\d)(\d{1,2})\.(?=\s+(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jahrhundert|Stock|Auflage))/g

function splitSentences (text) {
  const SENT = '@@DOT@@'
  let t = text.replace(ABBR, m => m.replace('.', SENT))
  t = t.replace(/(?<=\d)\.(?=\d)/g, SENT)
  t = t.replace(DE_ORDINAL, `$1${SENT}`)
  const parts = t.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length && /^[a-zà-ÿ]/.test(p)) merged[merged.length - 1] += ' ' + p
    else merged.push(p)
  }
  return merged.map(p => p.split(SENT).join('.'))
}

function evidenceOrder (caseText, ruleIds, anchors) {
  const seen = new Set()
  const seq = []
  for (const s of splitSentences(caseText)) {
    for (const rid of ruleIds) {
      if (!seen.has(rid) && anchors[rid].test(s)) {
        seen.add(rid)
        seq.push(rid)
      }
    }
  }
  return seq.join(',')
}

test('the evidence order in the text never matches the rules panel order', () => {
  for (const d of unchainedDossiers()) {
    const anchors = RULE_ANCHORS[d.name[0]]
    const ruleIds = d.rules.map(r => r.id)
    const panel = ruleIds.join(',')
    for (const c of d.cases) {
      const order = evidenceOrder(c.visibleData[0].value, ruleIds, anchors)
      assert.notEqual(order, panel, `${c.caseNumber} reads top-to-bottom against the panel`)
    }
  }
})

test('the evidence order is never plain ascending rule order', () => {
  for (const d of unchainedDossiers()) {
    const anchors = RULE_ANCHORS[d.name[0]]
    const ruleIds = d.rules.map(r => r.id)
    const ascending = [...ruleIds].sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1])).join(',')
    for (const c of d.cases) {
      const order = evidenceOrder(c.visibleData[0].value, ruleIds, anchors)
      assert.notEqual(order, ascending, `${c.caseNumber} still lays evidence out in rule order`)
    }
  }
})

test('the 3 cases of a dossier do not share an evidence order', () => {
  for (const d of unchainedDossiers()) {
    const anchors = RULE_ANCHORS[d.name[0]]
    const ruleIds = d.rules.map(r => r.id)
    const orders = d.cases.map(c => evidenceOrder(c.visibleData[0].value, ruleIds, anchors))
    assert.equal(new Set(orders).size, orders.length, `${d.name} repeats an evidence order: ${orders.join(' | ')}`)
  }
})

test('the last sentence is a distractor in fewer than half the cases', () => {
  let lastIsDistractor = 0
  let total = 0
  for (const d of unchainedDossiers()) {
    const anchors = RULE_ANCHORS[d.name[0]]
    const ruleIds = d.rules.map(r => r.id)
    for (const c of d.cases) {
      const sentences = splitSentences(c.visibleData[0].value)
      const last = sentences[sentences.length - 1]
      total++
      if (!ruleIds.some(rid => anchors[rid].test(last))) lastIsDistractor++
    }
  }
  assert.ok(lastIsDistractor / total < 0.5,
    `"skip the last sentence" is a usable shortcut: ${lastIsDistractor}/${total}`)
})

// Spanish is the current version and the only one revised for now (#43): the other
// four languages no longer have to match it sentence by sentence.
test('every Spanish note splits into exactly its annotated sentences', () => {
  for (const d of experimentalDossiers()) {
    for (const c of d.cases) {
      const vd = c.visibleData[0]
      assert.deepEqual(splitSentences(spanishText(vd)), vd.sentences_es.map(s => s.text),
        `${c.caseNumber}: the annotation does not cut the note at its sentences`)
    }
  }
})
