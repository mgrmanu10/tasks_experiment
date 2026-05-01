# Dossiers Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the current `dossiers.json` (10 dossiers / 30 cases) with a redesigned set of 12 dossiers / 36 cases, generate 36 synthetic PDFs for Topic 2 and Topic 3, and wire those PDFs as `Attachment` records via the seed.

**Architecture:** Pure data + script change. The Prisma schema, the dashboard UI, and the runtime contract are untouched. We add (a) a new JSON file with the 36 cases following the design doc, (b) a `pdfkit`-based generator script that writes 36 PDFs to `/public/attachments/cases/`, (c) an extension to the seed that reads attachment metadata from the JSON itself (the JSON references PDFs by relative path), and (d) a JSON-shape integrity test that runs in `npm test`.

**Tech Stack:** TypeScript, ts-node, Prisma, pdfkit, `node --test` runner.

**Design doc:** `docs/plans/2026-04-29-dossiers-redesign-design.md` — read it before starting any task. The breach matrix in §5.3 and the case-by-case data in §5.4 are the single source of truth.

---

## Pre-flight

Before Task 1, the engineer should:

1. Open `docs/plans/2026-04-29-dossiers-redesign-design.md` and read sections §4 (Decisions Log), §5.2 (Rule sets), §5.3 (Breach matrix), §5.4 (Visible data per case). These contain every value that goes into the JSON.
2. Confirm the current branch is `develop` and the working tree is clean (or that unrelated changes are stashed).
3. Run `npm test` once to capture the current passing baseline. Note the count of passing tests.
4. Run `npm run dev` briefly to confirm the app boots; then stop it.

---

## Task 1: Add JSON-shape integrity test (failing)

**Why first:** TDD. We write the test that validates the new JSON structure before producing the JSON. The test fails until Task 2 lands the new JSON.

**Files:**
- Create: `src/dossiers.test.js`
- Read-only reference: `prisma/seed/seed_data/dossiers.json`

**Step 1: Write the failing test**

```js
// src/dossiers.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

const dossiersPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')

function loadDossiers () {
  return JSON.parse(fs.readFileSync(dossiersPath, 'utf8'))
}

test('there are exactly 12 dossiers', () => {
  const dossiers = loadDossiers()
  assert.equal(dossiers.length, 12)
})

test('each dossier has 3 cases', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    assert.equal(d.cases.length, 3, `dossier ${d.name} should have 3 cases`)
  }
})

test('total case count is 36', () => {
  const dossiers = loadDossiers()
  const total = dossiers.reduce((acc, d) => acc + d.cases.length, 0)
  assert.equal(total, 36)
})

test('orderIndex is unique and contiguous from 1 to 12', () => {
  const dossiers = loadDossiers()
  const indexes = dossiers.map((d) => d.orderIndex).sort((a, b) => a - b)
  assert.deepEqual(indexes, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
})

test('Easy dossiers have 3 rules and Difficult dossiers have 6 rules', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    const isEasy = /(^|_)E_(NI|I)_/.test(d.name) || / E[_ ]/.test(d.name)
    const expected = isEasy ? 3 : 6
    assert.equal(d.rules.length, expected, `${d.name} expected ${expected} rules, got ${d.rules.length}`)
  }
})

test('every case failedRules entry references a rule that exists in the dossier', () => {
  const dossiers = loadDossiers()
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
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      const expected = failed.length === 0 ? 'APPROVE' : 'REJECT'
      assert.equal(c.correctDecision, expected, `${d.name} ${c.caseNumber} mismatch`)
    }
  }
})

test('each dossier has exactly 1 APPROVE and 2 REJECT cases', () => {
  const dossiers = loadDossiers()
  for (const d of dossiers) {
    const approves = d.cases.filter((c) => c.correctDecision === 'APPROVE').length
    const rejects = d.cases.filter((c) => c.correctDecision === 'REJECT').length
    assert.equal(approves, 1, `${d.name} should have 1 APPROVE`)
    assert.equal(rejects, 2, `${d.name} should have 2 REJECT`)
  }
})

test('every rule across the full dataset is breached at least once', () => {
  const dossiers = loadDossiers()
  // Group rules by topic prefix (1, 2, 3) and difficulty (E, D)
  // Each rule_X must be breached at least once across all 36 cases.
  // We check per dossier, then aggregate.
  const usage = {}
  for (const d of dossiers) {
    const ruleIds = d.rules.map((r) => r.id)
    for (const c of d.cases) {
      const failed = Array.isArray(c.failedRules) ? c.failedRules : []
      for (const id of failed) {
        const key = `${d.name}::${id}`
        usage[key] = (usage[key] || 0) + 1
      }
    }
    // For Each rule of this dossier, check at least one case across the dataset breaks it
    // (we check across same difficulty + topic since rules are scoped per dossier)
    for (const rid of ruleIds) {
      // Sum breaches of this rule across all dossiers that share the same rule definition
      // Approximation: same rule id should appear breached at least once in this dossier OR another dossier of same name family
      // Simpler global check: at least one case anywhere has this rid
      const anyBreach = dossiers.some((dd) =>
        dd.cases.some((cc) => Array.isArray(cc.failedRules) && cc.failedRules.includes(rid))
      )
      assert.ok(anyBreach, `${rid} (used by ${d.name}) is never breached anywhere in the dataset`)
    }
  }
})
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --test-name-pattern="dossiers"`
Expected: at least the "there are exactly 12 dossiers" test FAILS (current JSON has 10).

**Step 3: Commit the failing test**

```bash
git add src/dossiers.test.js
git commit -m "test: add JSON-shape integrity tests for dossiers (failing)"
```

---

## Task 2: Replace dossiers.json with the 12-dossier dataset

**Files:**
- Modify: `prisma/seed/seed_data/dossiers.json` (full rewrite)

**Step 1: Read the current file (for backup reference)**

Run: `git show HEAD:arstotzka/prisma/seed/seed_data/dossiers.json > /tmp/dossiers.old.json` (Windows: copy via Get-Content). Just so the engineer has a reference.

**Step 2: Replace the file content**

The new file has the structure:

```json
[
  {
    "orderIndex": 1,
    "name": "1_E_NI_International Mobility (Ph.D.)",
    "description": "Evaluate international mobility requests for doctoral stays.",
    "rules": [
      { "id": "rule_1", "text": "Duration must be >= 90 and <= 180 natural days." },
      { "id": "rule_2", "text": "Requested budget must be <= 6000 EUR." },
      { "id": "rule_3", "text": "The Memo topic must be related to Computer Science." }
    ],
    "cases": [
      {
        "caseNumber": "1.1",
        "visibleData": [
          { "label": "Destination", "value": "Germany" },
          { "label": "Start Mobility", "value": "15/05/2026" },
          { "label": "End Mobility", "value": "30/08/2026" },
          { "label": "Budget", "value": "4500 EUR" },
          { "label": "Accredited Language", "value": "German B2" },
          { "label": "Memo", "value": "After two years of preliminary work with Prof. Schmidt at the Department of Modern History of TU Berlin, this stay will allow me to consult primary archival sources for the final chapter of my thesis on 19th-century European labor movements.", "fullWidth": true }
        ],
        "correctDecision": "REJECT",
        "failedRules": ["rule_3"]
      }
      // ... 1.2 and 1.3
    ]
  }
  // ... 11 more dossiers
]
```

**The full content for all 12 dossiers MUST be transcribed from `docs/plans/2026-04-29-dossiers-redesign-design.md` §5.4.** Use the design doc as the single source of truth.

**Specific transcription rules:**

1. **Topic 1 dossiers** (orderIndex 1-4): rules from §5.2 Topic 1, cases from §5.4 Topic 1.
2. **Topic 2 dossiers** (orderIndex 5-8): rules from §5.2 Topic 2, cases from §5.4 Topic 2. Each case includes the `Industry experience` field (always shown — see D8).
3. **Topic 3 dossiers** (orderIndex 9-12): rules from §5.2 Topic 3, cases from §5.4 Topic 3. Each case includes `Tax Domicile`, `PDF (CVA Applier)`, `PDF (Spin-off signatures)` fields (always shown).
4. **`name` field**: matches the dossier-session column from the Excel: `1_E_NI_International Mobility (Ph.D.)`, `1_D_NI_International Mobility (Ph.D.)`, `1_E_I_International Mobility (Ph.D.)`, `1_D_I_International Mobility (Ph.D.)`, then for Topic 2: `2_E_NI_Substitute Adjunct Professor`, etc., then Topic 3: `3_E_NI_Technology Transfer (Spin-off)`, etc.
5. **`description`**: `"Evaluate international mobility requests for doctoral stays."` for Topic 1, `"Evaluate substitute adjunct professor applications."` for Topic 2, `"Review technology transfer and spin-off proposals."` for Topic 3.
6. **`failedRules`**: ALWAYS use the array form `["rule_2", "rule_5"]`. Never use the legacy `failedRule` (string). The seed already prefers `failedRules` when present (see `prisma/seed/seed.ts:36-38`).
7. **`fullWidth: true`**: keep on memo / experience text / business plan (long text fields).
8. **PDF fields in `visibleData`**: store as `{ "label": "PDF (Dean signature)", "value": "✓ Signed by Dean Carlos Méndez" }`. The `value` is the descriptor only; the actual PDF link is added via the `Attachment` table in Task 4.

**Step 3: Run the tests from Task 1**

Run: `npm test -- --test-name-pattern="dossiers"`
Expected: ALL tests in `src/dossiers.test.js` PASS.

**Step 4: Run the full test suite**

Run: `npm test`
Expected: same passing count as the pre-flight baseline + the new dossiers tests passing. No regressions.

**Step 5: Commit**

```bash
git add prisma/seed/seed_data/dossiers.json
git commit -m "feat: rebuild dossiers dataset (12 dossiers, 36 cases)"
```

---

## Task 3: Add attachment manifest to dossiers.json

**Why:** The seed needs to know which PDFs to attach to each case. Today the seed hardcodes the attachment for case 1.1 of dossier 1 (`prisma/seed/seed.ts:42-52`). We replace that with a generic loop that reads attachment metadata from the JSON itself.

**Files:**
- Modify: `prisma/seed/seed_data/dossiers.json` (add `attachments` array per case where applicable)

**Step 1: Add `attachments` arrays to relevant cases**

For each Topic 2 case (12 total), add at the case level:

```json
"attachments": [
  {
    "label": "Dean signature document",
    "fileName": "05_2-1_dean.pdf",
    "filePath": "/attachments/cases/05_2-1_dean.pdf",
    "fileType": "application/pdf"
  }
]
```

For each Topic 3 case (12 total), add at the case level:

```json
"attachments": [
  {
    "label": "CVA of the applier",
    "fileName": "09_3-1_cva.pdf",
    "filePath": "/attachments/cases/09_3-1_cva.pdf",
    "fileType": "application/pdf"
  },
  {
    "label": "Spin-off contract signatures",
    "fileName": "09_3-1_spinoff.pdf",
    "filePath": "/attachments/cases/09_3-1_spinoff.pdf",
    "fileType": "application/pdf"
  }
]
```

For Topic 1 cases (12 total), no `attachments` array (or empty array `[]`).

**Naming convention:** `{orderIndex_2digits}_{caseNumber_dashed}_{type}.pdf`. So orderIndex 9 case 3.1 type CVA → `09_3-1_cva.pdf`.

**Step 2: Add a test asserting the attachments structure**

Append to `src/dossiers.test.js`:

```js
test('Topic 2 cases (orderIndex 5-8) each have exactly 1 attachment (dean PDF)', () => {
  const dossiers = loadDossiers()
  const topic2 = dossiers.filter((d) => d.orderIndex >= 5 && d.orderIndex <= 8)
  for (const d of topic2) {
    for (const c of d.cases) {
      const att = c.attachments || []
      assert.equal(att.length, 1, `${d.name} ${c.caseNumber} should have 1 attachment`)
      assert.match(att[0].fileName, /_dean\.pdf$/)
    }
  }
})

test('Topic 3 cases (orderIndex 9-12) each have exactly 2 attachments (CVA + spinoff)', () => {
  const dossiers = loadDossiers()
  const topic3 = dossiers.filter((d) => d.orderIndex >= 9 && d.orderIndex <= 12)
  for (const d of topic3) {
    for (const c of d.cases) {
      const att = c.attachments || []
      assert.equal(att.length, 2, `${d.name} ${c.caseNumber} should have 2 attachments`)
      const types = att.map((a) => a.fileName).sort().join(',')
      assert.match(types, /_cva\.pdf.*_spinoff\.pdf/)
    }
  }
})

test('Topic 1 cases (orderIndex 1-4) have no attachments', () => {
  const dossiers = loadDossiers()
  const topic1 = dossiers.filter((d) => d.orderIndex >= 1 && d.orderIndex <= 4)
  for (const d of topic1) {
    for (const c of d.cases) {
      const att = c.attachments || []
      assert.equal(att.length, 0, `${d.name} ${c.caseNumber} should have no attachment`)
    }
  }
})

test('all attachment fileNames are unique across the dataset', () => {
  const dossiers = loadDossiers()
  const names = []
  for (const d of dossiers) {
    for (const c of d.cases) {
      for (const a of (c.attachments || [])) {
        names.push(a.fileName)
      }
    }
  }
  const set = new Set(names)
  assert.equal(set.size, names.length, 'duplicate fileNames detected')
  assert.equal(names.length, 36, 'expected 36 attachments total (12 dean + 12 cva + 12 spinoff)')
})
```

**Step 3: Run tests**

Run: `npm test -- --test-name-pattern="dossiers"`
Expected: all PASS.

**Step 4: Commit**

```bash
git add prisma/seed/seed_data/dossiers.json src/dossiers.test.js
git commit -m "feat(seed): add attachment manifest to dossiers JSON"
```

---

## Task 4: Update seed.ts to consume the attachment manifest

**Files:**
- Modify: `prisma/seed/seed.ts`

**Step 1: Read the current seed**

Run: `cat arstotzka/prisma/seed/seed.ts` (or open the file). The current code hardcodes one attachment for orderIndex=1, caseNumber=1.1.

**Step 2: Replace the hardcoded attachment block with a generic loop**

In `prisma/seed/seed.ts`, locate lines ~42-52 (the `if (dossierData.orderIndex === 1 && caseData.caseNumber === '1.1') { ... }` block) and replace with:

```ts
const attachments = Array.isArray(caseData.attachments) ? caseData.attachments : []
for (const att of attachments) {
  await prisma.attachment.create({
    data: {
      caseId: dossierCase.id,
      label: att.label,
      fileName: att.fileName,
      filePath: att.filePath,
      fileType: att.fileType
    }
  })
}
```

**Step 3: Verify the seed compiles (dry run)**

Run: `npx ts-node --transpile-only prisma/seed/seed.ts` against a test DB. **DO NOT run against the dev DB yet** — the PDFs don't exist on disk yet, but the seed only registers paths; it doesn't validate file existence. So this should succeed at the SQL level, but a later test will fail when the app tries to serve a missing PDF.

Easier alternative: run `npx tsc --noEmit prisma/seed/seed.ts` to type-check only.

Expected: no TypeScript errors.

**Step 4: Commit**

```bash
git add prisma/seed/seed.ts
git commit -m "refactor(seed): read attachments from JSON manifest"
```

---

## Task 5: Create PDF generator script — Topic 2 Dean signatures (12 PDFs)

**Why first:** Topic 2 PDFs are the simplest layout. We get the script working on a small batch before scaling to Topic 3.

**Files:**
- Create: `prisma/seed/scripts/generate-case-pdfs.ts`
- Create directory: `public/attachments/cases/`

**Step 1: Create the directory**

Run (PowerShell): `New-Item -ItemType Directory -Force public/attachments/cases | Out-Null`

**Step 2: Write a smoke test for the generator**

Create `src/generate-case-pdfs.test.js`:

```js
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

const casesDir = path.join(__dirname, '..', 'public', 'attachments', 'cases')

test('after running generator, 12 dean PDFs exist (Topic 2)', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('_dean.pdf'))
  assert.equal(files.length, 12, `expected 12 dean PDFs, found ${files.length}`)
  for (const f of files) {
    const stats = fs.statSync(path.join(casesDir, f))
    assert.ok(stats.size > 0, `${f} is empty`)
  }
})
```

This test is `skip`ped when the directory does not exist, so it does not block before the script runs. After Task 5 step 4 it should run and pass.

**Step 3: Write the generator script**

Create `prisma/seed/scripts/generate-case-pdfs.ts`:

```ts
import PDFDocument from 'pdfkit'
import * as fs from 'fs'
import * as path from 'path'

const dossiers = require('../seed_data/dossiers.json')

const OUTPUT_DIR = path.join(__dirname, '..', '..', '..', 'public', 'attachments', 'cases')

interface CaseData {
  caseNumber: string
  visibleData: Array<{ label: string; value: string }>
  attachments?: Array<{ fileName: string; label: string }>
}

interface DossierData {
  orderIndex: number
  name: string
  cases: CaseData[]
}

function ensureDir (dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function getValue (visibleData: CaseData['visibleData'], label: string): string {
  const f = visibleData.find((v) => v.label === label)
  return f ? f.value : ''
}

function generateDeanPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const signatureLine = getValue(c.visibleData, 'PDF (Dean signature)')
  // Parse signer name out of the descriptor: "✓ Signed by Dean X" or "✗ Signed by Y (not Dean)"
  const signerMatch = signatureLine.match(/Signed by ([^(]+?)(?:\s*\(.*\))?$/)
  const signerName = signerMatch ? signerMatch[1].trim() : 'Unknown'

  doc.fontSize(16).text('UNIVERSITY OF EXEMPLAR', { align: 'center' })
  doc.fontSize(10).text('Faculty of Academic Affairs', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(12).text('TEACHING EXPERIENCE CERTIFICATE', { align: 'center', underline: true })
  doc.moveDown(2)

  doc.fontSize(11)
  doc.text(`Position applied for: ${getValue(c.visibleData, 'Position')}`)
  doc.text(`Total teaching hours: ${getValue(c.visibleData, 'Experience')}`)
  doc.text(`Highest degree: ${getValue(c.visibleData, 'Degree')}`)
  doc.text(`Availability: ${getValue(c.visibleData, 'Availability')}`)
  doc.moveDown(2)

  doc.text('I hereby certify that the information declared by the applicant is true and accurate to the best of my knowledge.')
  doc.moveDown(4)

  doc.text('_______________________________________')
  doc.text(signerName)
  doc.moveDown(0.5)
  doc.fontSize(9).fillColor('gray')
  doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`)

  doc.end()
}

async function main () {
  ensureDir(OUTPUT_DIR)
  let count = 0
  for (const d of (dossiers as DossierData[])) {
    if (d.orderIndex < 5 || d.orderIndex > 8) continue // Topic 2 only
    for (const c of d.cases) {
      if (!c.attachments) continue
      for (const att of c.attachments) {
        if (!att.fileName.endsWith('_dean.pdf')) continue
        const out = path.join(OUTPUT_DIR, att.fileName)
        generateDeanPdf(d, c, out)
        count++
        console.log(`Generated ${att.fileName}`)
      }
    }
  }
  console.log(`Done. ${count} dean PDFs generated.`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
```

**Step 4: Run the script**

Run: `npx ts-node prisma/seed/scripts/generate-case-pdfs.ts`
Expected: console prints `Generated 05_2-1_dean.pdf`, ..., `Generated 08_2-3_dean.pdf` (12 lines), then `Done. 12 dean PDFs generated.`

**Step 5: Run the smoke test**

Run: `npm test -- --test-name-pattern="dean PDFs"`
Expected: PASS.

**Step 6: Open one PDF manually**

Run: `Invoke-Item public/attachments/cases/05_2-1_dean.pdf`
Expected: PDF opens and shows university header, applicant data, signature with signer's name. Visually correct.

**Step 7: Commit**

```bash
git add prisma/seed/scripts/generate-case-pdfs.ts public/attachments/cases/*_dean.pdf src/generate-case-pdfs.test.js
git commit -m "feat(seed): generate Topic 2 dean signature PDFs"
```

---

## Task 6: Extend generator to Topic 3 — CVA PDFs (12 PDFs)

**Files:**
- Modify: `prisma/seed/scripts/generate-case-pdfs.ts`
- Modify: `src/generate-case-pdfs.test.js`

**Step 1: Add a CVA generator function**

In the script, after `generateDeanPdf`, add:

```ts
function generateCvaPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const cvaDescriptor = getValue(c.visibleData, 'PDF (CVA Applier)')
  const isMissing = cvaDescriptor.startsWith('✗')

  if (isMissing) {
    doc.fontSize(14).fillColor('red').text('CVA — Document not provided', { align: 'center' })
    doc.moveDown(2)
    doc.fontSize(11).fillColor('black').text('The applier did not attach the required Curriculum Vitae Académico (CVA). Decision-making body should treat this dossier as having no CVA evidence.', { align: 'left' })
    doc.end()
    return
  }

  // Parse the descriptor: "✓ CVA - Dr. Marta Ruiz, 8 publications, 2 patents"
  const parsed = cvaDescriptor.replace(/^✓ CVA - /, '').split(',').map((s) => s.trim())
  const namePart = parsed[0] || 'Unknown applier'
  const pubsPart = parsed[1] || ''
  const patentsPart = parsed[2] || ''

  doc.fontSize(16).text('CURRICULUM VITAE ACADÉMICO', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(12).text(`Name: ${namePart}`)
  doc.text(`Affiliation: University of Exemplar — Department of Engineering`)
  doc.moveDown(1)

  doc.fontSize(11).text('Education:')
  doc.fontSize(10).text('  • Ph.D., 2018 — University of Exemplar')
  doc.text('  • M.Sc., 2014 — Politecnico Reference')
  doc.text('  • B.Sc., 2012 — University of Origin')
  doc.moveDown(1)

  doc.fontSize(11).text('Publications:')
  doc.fontSize(10).text(`  • Total: ${pubsPart || 'unspecified'}`)
  doc.text('  • Indexed in Scopus / Web of Science')
  doc.moveDown(1)

  doc.fontSize(11).text('Patents:')
  doc.fontSize(10).text(`  • ${patentsPart || 'No patents declared'}`)
  doc.moveDown(2)

  doc.fontSize(9).fillColor('gray').text('This document is auto-generated for experimental purposes.')

  doc.end()
}
```

**Step 2: Update the main loop to also process CVA PDFs**

In `main()`, replace the inner loop body to handle both filename patterns:

```ts
for (const d of (dossiers as DossierData[])) {
  for (const c of d.cases) {
    if (!c.attachments) continue
    for (const att of c.attachments) {
      const out = path.join(OUTPUT_DIR, att.fileName)
      if (att.fileName.endsWith('_dean.pdf')) {
        generateDeanPdf(d, c, out)
      } else if (att.fileName.endsWith('_cva.pdf')) {
        generateCvaPdf(d, c, out)
      } else {
        continue
      }
      count++
      console.log(`Generated ${att.fileName}`)
    }
  }
}
```

**Step 3: Add test for CVA PDFs**

Append to `src/generate-case-pdfs.test.js`:

```js
test('after running generator, 12 cva PDFs exist (Topic 3)', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('_cva.pdf'))
  assert.equal(files.length, 12, `expected 12 cva PDFs, found ${files.length}`)
  for (const f of files) {
    const stats = fs.statSync(path.join(casesDir, f))
    assert.ok(stats.size > 0, `${f} is empty`)
  }
})
```

**Step 4: Run the script**

Run: `npx ts-node prisma/seed/scripts/generate-case-pdfs.ts`
Expected: 12 dean PDFs (regenerated) + 12 cva PDFs = 24 console lines. `Done. 24 PDFs generated.` (Note: update the final log line in `main` to be generic.)

**Step 5: Run tests**

Run: `npm test -- --test-name-pattern="dean PDFs|cva PDFs"`
Expected: both PASS.

**Step 6: Manually open a "missing CVA" PDF**

Run: `Invoke-Item public/attachments/cases/10_3-2_cva.pdf`
Expected: red text "CVA — Document not provided".

**Step 7: Commit**

```bash
git add prisma/seed/scripts/generate-case-pdfs.ts src/generate-case-pdfs.test.js public/attachments/cases/*_cva.pdf
git commit -m "feat(seed): generate Topic 3 CVA PDFs"
```

---

## Task 7: Extend generator to Topic 3 — Spin-off contract PDFs (12 PDFs)

**Files:**
- Modify: `prisma/seed/scripts/generate-case-pdfs.ts`
- Modify: `src/generate-case-pdfs.test.js`

**Step 1: Add the spin-off generator function**

```ts
function generateSpinoffPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const descriptor = getValue(c.visibleData, 'PDF (Spin-off signatures)')
  // Parse: "✓ Signed by applier + N partners (X, Y, Z)" or "✗ Signed by applier only — partner signature missing"
  const isComplete = descriptor.startsWith('✓')
  const partnersMatch = descriptor.match(/\(([^)]+)\)/)
  const partners = partnersMatch ? partnersMatch[1].split(',').map((s) => s.trim()) : []

  doc.fontSize(16).text('SPIN-OFF CONSTITUTION CONTRACT', { align: 'center' })
  doc.fontSize(10).text('and Patent Co-ownership Annex', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(11).text(`Project name: ${dossier.name.replace(/^\d_[A-Z_]+_/, '')}`)
  doc.text(`Initial capital: ${getValue(c.visibleData, 'Capital')}`)
  doc.text(`Tax domicile: ${getValue(c.visibleData, 'Tax Domicile') || 'Not specified'}`)
  doc.moveDown(2)

  doc.fontSize(12).text('Signatures:', { underline: true })
  doc.moveDown(1)

  doc.fontSize(11).text('Applier:')
  doc.text('  Dr. Applier Name — _________________________ ✓')
  doc.moveDown(1)

  doc.text('Industrial Partners:')
  if (partners.length === 0) {
    doc.fillColor('red').text('  (no partners listed)').fillColor('black')
  } else {
    for (const p of partners) {
      doc.text(`  ${p} — _________________________ ✓`)
    }
  }

  if (!isComplete) {
    doc.moveDown(1)
    doc.fontSize(10).fillColor('red')
    doc.text('NOTE: One or more required signatures are missing. This document is incomplete.')
    doc.fillColor('black')
  }

  doc.moveDown(2)
  doc.fontSize(9).fillColor('gray').text('This document is auto-generated for experimental purposes.')

  doc.end()
}
```

**Step 2: Wire it in the main loop**

Add the third branch:

```ts
} else if (att.fileName.endsWith('_spinoff.pdf')) {
  generateSpinoffPdf(d, c, out)
}
```

**Step 3: Add test**

```js
test('after running generator, 12 spinoff PDFs exist (Topic 3)', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('_spinoff.pdf'))
  assert.equal(files.length, 12, `expected 12 spinoff PDFs, found ${files.length}`)
  for (const f of files) {
    const stats = fs.statSync(path.join(casesDir, f))
    assert.ok(stats.size > 0, `${f} is empty`)
  }
})

test('total of 36 PDFs in cases folder', { skip: !fs.existsSync(casesDir) }, () => {
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith('.pdf'))
  assert.equal(files.length, 36)
})
```

**Step 4: Run the script**

Run: `npx ts-node prisma/seed/scripts/generate-case-pdfs.ts`
Expected: 36 lines + `Done. 36 PDFs generated.`

**Step 5: Run all PDF tests**

Run: `npm test -- --test-name-pattern="PDFs"`
Expected: all PASS, 36 PDFs verified.

**Step 6: Commit**

```bash
git add prisma/seed/scripts/generate-case-pdfs.ts src/generate-case-pdfs.test.js public/attachments/cases/*_spinoff.pdf
git commit -m "feat(seed): generate Topic 3 spin-off contract PDFs"
```

---

## Task 8: Add npm script for PDF generation and seed integration

**Files:**
- Modify: `package.json`

**Step 1: Add `generate:pdfs` script and update prisma seed**

In `package.json`:

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "test": "node --test --test-reporter=spec src",
  "backfill:correctness": "ts-node --compiler-options \"{\\\"module\\\":\\\"commonjs\\\",\\\"moduleResolution\\\":\\\"node\\\"}\" ./prisma/scripts/backfill-correctness.ts",
  "generate:pdfs": "ts-node ./prisma/seed/scripts/generate-case-pdfs.ts",
  "db:reset": "npx prisma migrate reset --force && npm run generate:pdfs"
}
```

(Note: `prisma migrate reset` automatically runs the seed defined under `"prisma": { "seed": ... }` after resetting. The `db:reset` script chains PDF generation **after** so PDFs exist when the seed registers their paths in `Attachment`.)

**Wait — order matters**: PDFs must exist *before* the seed runs (the seed creates `Attachment` rows referencing them). Adjust:

```json
"db:reset": "npm run generate:pdfs && npx prisma migrate reset --force"
```

**Step 2: Test the full reset**

Run: `npm run db:reset`
Expected:
1. PDF generator runs first — 36 lines.
2. Prisma reset runs, then seed runs.
3. Seed log: `Seeding experiment content...`, then `Seeding finished.`
4. SQLite DB now has 12 dossiers, 36 cases, 36 attachments.

**Step 3: Verify counts in the DB**

Run a quick sanity check — open `prisma studio`:
Run: `npx prisma studio`

Open the browser, check:
- `Dossier`: 12 rows.
- `DossierCase`: 36 rows.
- `Attachment`: 36 rows.

Close Studio.

**Step 4: Commit**

```bash
git add package.json
git commit -m "chore: add generate:pdfs and db:reset scripts"
```

---

## Task 9: Manual smoke test in the UI

**No file changes — this is verification only.**

**Step 1: Boot the app**

Run: `npm run dev`. Open `http://localhost:3000`.

**Step 2: Walk through one dossier per topic**

- Log in / create a participant.
- Start a session that includes one Topic 1 dossier (e.g. `1_E_NI`). Verify each of the 3 cases shows: Destination, Start Mobility, End Mobility, Budget, Accredited Language, Memo. No PDF link.
- Start a session that includes one Topic 2 dossier. Verify each case shows the 7 labels including `Industry experience`. Click the "Dean signature document" attachment link. PDF opens in a new tab and matches expected content.
- Start a session that includes one Topic 3 dossier. Verify each case shows the 6 labels. Click both PDF attachments. Both open in new tabs and match expected content.

**Step 3: Document any UI issues**

If something looks broken (overflow, missing label, wrong PDF link), file an issue or fix as a separate commit.

**Step 4: Stop the dev server**

Ctrl+C.

**Step 5: Final commit (if any UI fix was needed)**

```bash
git add <fix>
git commit -m "fix(ui): <description>"
```

If no fix needed, no commit.

---

## Task 10: Verification checklist

Use `superpowers:verification-before-completion` skill to confirm:

- [ ] `npm test` passes with all new tests green and no regressions in `correctness.test.js` / `export.test.js`.
- [ ] `prisma/seed/seed_data/dossiers.json` has 12 dossiers, 36 cases, 36 attachments referenced.
- [ ] `public/attachments/cases/` has exactly 36 PDFs.
- [ ] `npm run db:reset` completes without errors.
- [ ] Manual UI walk-through (Task 9) confirmed at least one dossier per topic renders correctly and PDFs open.
- [ ] No changes to `prisma/schema.prisma`.
- [ ] No changes to `src/app/dashboard/*` rendering code.
- [ ] Commit log is clean: 1 commit per task, conventional-commit-style messages.

If all checks pass, the redesign is complete.

---

## Notes & Edge Cases

- **R5 in Topic 1 / Topic 2** is breached only once across the 36 cases. This was an accepted compromise during brainstorming (see design doc §10).
- **PDF font/encoding**: pdfkit uses Helvetica by default. UTF-8 characters like `✓` and `✗` may render as boxes. If the engineer sees this, the descriptor in `visibleData` already shows the symbol; only the **PDF body** uses these symbols, and only in `generateSpinoffPdf` (the "✓" next to signatures) and `generateCvaPdf` (none). The dean and CVA PDFs do not use these symbols in the body. If rendering is broken, replace with `[OK]` and `[MISSING]` text strings.
- **Filename casing**: Windows is case-insensitive but git is case-sensitive. Use lowercase suffixes (`_dean.pdf`, `_cva.pdf`, `_spinoff.pdf`) consistently to avoid cross-platform issues.
- **Wiping legacy attachment**: the existing `public/attachments/1-1-supporting-note.pdf` is no longer referenced by the new JSON, but the file stays. Optional cleanup: delete it in Task 8. Not strictly required.
