# Scoring System Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add per-case correctness tracking, a per-dossier results screen, and a public leaderboard accessible from the welcome page.

**Architecture:** Compute correctness once at submit time and persist three booleans on `DossierCaseResponse`. A new `src/lib/scoring.ts` module aggregates per-user scores using a hardcoded 60s penalty per failed case. A new `/leaderboard` public route renders the global ranking. The existing thank-you page is replaced with a results screen that shows the per-dossier breakdown plus a CTA to the leaderboard. All correctness data is hidden from participants until after the end-questionnaire to preserve single-blind design.

**Tech Stack:** Next.js 14 App Router, React 18, Prisma 5 (SQLite), TypeScript, Tailwind, Node native test runner (`node:test`) with `ts-node/register/transpile-only`.

**Design reference:** `arstotzka/docs/plans/2026-04-28-scoring-system-design.md`

**All commands run from working directory:** `arstotzka/` unless stated otherwise.

---

## Phase 1 — Test infrastructure & schema

### Task 1: Add `npm test` script and verify existing tests run

The repo has tests (`verdict.test.js`) but no `test` script. Add one so every subsequent task can rely on `npm test`.

**Files:**
- Modify: `arstotzka/package.json`

**Step 1: Add the `test` script**

Edit `arstotzka/package.json` `scripts` block to add `"test"`:

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "test": "node --test --test-reporter=spec \"src/**/*.test.js\""
}
```

Note: on Windows PowerShell, the glob is expanded by Node itself thanks to `node:test`'s built-in glob support (Node 20+).

**Step 2: Run the existing tests**

Run: `npm test`
Expected: 3 passing tests from `src/app/dashboard/verdict.test.js` (no-rules verdict, breach verdict requires rules, export formatter).

If this fails on Windows because of the glob, fall back to: `"test": "node --test --test-reporter=spec src/app/dashboard/verdict.test.js"` and add additional file paths in subsequent tasks.

**Step 3: Commit**

```
git add arstotzka/package.json
git commit -m "chore: add npm test script"
```

---

### Task 2: Add correctness booleans to schema and push

**Files:**
- Modify: `arstotzka/prisma/schema.prisma:83-100` (the `DossierCaseResponse` model)

**Step 1: Edit the schema**

After the `breachedRules` field (line 95), and before `createdAt` (line 97), insert three new fields:

```prisma
model DossierCaseResponse {
  id     String      @id @default(cuid())
  userId String
  user   User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  caseId String
  case   DossierCase @relation(fields: [caseId], references: [id], onDelete: Cascade)

  decision             String // "APPROVE" or "REJECT"
  verdictMode          String?
  timeSpent            Int // in seconds spent on this specific case
  likert_scale_case_10 Int? // 0-10 cognitive load rating for this case
  interruptionFlag     Boolean                           @default(false)
  breachedRules        DossierCaseResponseBreachedRule[]

  decisionCorrect Boolean @default(false)
  rulesCorrect    Boolean @default(false)
  isCorrect       Boolean @default(false)

  createdAt DateTime @default(now())

  @@unique([userId, caseId])
}
```

**Step 2: Push the schema change to dev DB**

Run: `npx prisma db push`
Expected: success message ending in `Your database is now in sync with your Prisma schema.` and Prisma Client regenerated. Existing data stays; new columns get `false` for every existing row.

**Step 3: Quick sanity verification**

Run: `npx prisma studio`. Open `DossierCaseResponse`. Confirm the three new boolean columns exist on existing rows. Close Studio.

(Optional non-blocking: if Studio won't open in this environment, instead run `npx prisma db pull --print` and search for `decisionCorrect` in the output.)

**Step 4: Commit**

```
git add arstotzka/prisma/schema.prisma
git commit -m "feat(db): add per-case correctness flags to DossierCaseResponse"
```

---

## Phase 2 — Correctness evaluator (TDD)

### Task 3: Write failing tests for `evaluateCaseCorrectness`

**Files:**
- Create: `arstotzka/src/app/dashboard/correctness.test.js`

**Step 1: Write the test file**

Create `arstotzka/src/app/dashboard/correctness.test.js`:

```js
/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { evaluateCaseCorrectness } = require('./verdict')

test('APPROVE correct, no rules selected', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('APPROVE correct but user marked rules', () => {
  // edge case: user picked APPROVE but somehow had rules selected; rules set must be empty
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: ['rule_2'],
    correctDecision: 'APPROVE',
    failedRule: null
  })
  assert.equal(result.decisionCorrect, true)
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with one failed rule, user marks exactly that one', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('REJECT with one failed rule, user marks a different rule', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_3'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.decisionCorrect, true)
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with two failed rules, user marks only one (subset)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2, rule_4'
  })
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with two failed rules, user marks both plus an extra (superset)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_4', 'rule_5'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2, rule_4'
  })
  assert.equal(result.rulesCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('REJECT with two failed rules, user marks both exactly (any order)', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_4', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2, rule_4'
  })
  assert.deepEqual(result, { decisionCorrect: true, rulesCorrect: true, isCorrect: true })
})

test('Correct decision was REJECT but user chose APPROVE', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.decisionCorrect, false)
  assert.equal(result.isCorrect, false)
})

test('failedRule with no space after comma also parses', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_4'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2,rule_4'
  })
  assert.equal(result.rulesCorrect, true)
})

test('Empty failedRule string is treated as empty set', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'APPROVE',
    userBreachedRuleIds: [],
    correctDecision: 'APPROVE',
    failedRule: ''
  })
  assert.equal(result.isCorrect, true)
})

test('User submits duplicate rule ids; treated as a set', () => {
  const result = evaluateCaseCorrectness({
    userDecision: 'REJECT',
    userBreachedRuleIds: ['rule_2', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2'
  })
  assert.equal(result.rulesCorrect, true)
})
```

**Step 2: Run the tests to verify they fail**

Run: `npm test`
Expected: existing 3 verdict tests still pass; the new correctness tests all FAIL with `TypeError: evaluateCaseCorrectness is not a function` (or similar — exporting it doesn't exist yet).

**Step 3: Commit**

```
git add arstotzka/src/app/dashboard/correctness.test.js
git commit -m "test: add evaluateCaseCorrectness specs (failing)"
```

---

### Task 4: Implement `evaluateCaseCorrectness`

**Files:**
- Modify: `arstotzka/src/app/dashboard/verdict.ts`

**Step 1: Add the helper**

Append to the END of `arstotzka/src/app/dashboard/verdict.ts`:

```ts
export type CorrectnessEvaluation = {
  decisionCorrect: boolean
  rulesCorrect: boolean
  isCorrect: boolean
}

export function evaluateCaseCorrectness(args: {
  userDecision: 'APPROVE' | 'REJECT'
  userBreachedRuleIds: readonly string[]
  correctDecision: string
  failedRule: string | null | undefined
}): CorrectnessEvaluation {
  const { userDecision, userBreachedRuleIds, correctDecision, failedRule } = args

  const correctSet = new Set(
    (failedRule ?? '')
      .split(/,\s*/)
      .map(s => s.trim())
      .filter(Boolean)
  )
  const userSet = new Set(userBreachedRuleIds)

  const decisionCorrect = userDecision === correctDecision

  let rulesCorrect = correctSet.size === userSet.size
  if (rulesCorrect) {
    for (const rule of correctSet) {
      if (!userSet.has(rule)) {
        rulesCorrect = false
        break
      }
    }
  }

  return {
    decisionCorrect,
    rulesCorrect,
    isCorrect: decisionCorrect && rulesCorrect
  }
}
```

**Step 2: Run tests**

Run: `npm test`
Expected: all tests PASS (3 existing + 11 new correctness tests).

**Step 3: Commit**

```
git add arstotzka/src/app/dashboard/verdict.ts
git commit -m "feat: implement evaluateCaseCorrectness"
```

---

## Phase 3 — Wire correctness into submission flow

### Task 5: Persist correctness in `submitCaseDecision`

**Files:**
- Modify: `arstotzka/src/app/dashboard/actions.ts:109-165`

**Step 1: Update imports**

At the top of `arstotzka/src/app/dashboard/actions.ts`, find the existing import from `./verdict` (it imports `VerdictMode` etc.) and add `evaluateCaseCorrectness`. If no import exists, add:

```ts
import { evaluateCaseCorrectness } from './verdict'
```

**Step 2: Modify `submitCaseDecision`**

Replace the body of the `prisma.$transaction` callback (lines 127–152) with:

```ts
await prisma.$transaction(async tx => {
  const caseGroundTruth = await tx.dossierCase.findUniqueOrThrow({
    where: { id: data.caseId },
    select: { correctDecision: true, failedRule: true }
  })

  const correctness = evaluateCaseCorrectness({
    userDecision: data.decision,
    userBreachedRuleIds: uniqueBreachedRuleIds,
    correctDecision: caseGroundTruth.correctDecision,
    failedRule: caseGroundTruth.failedRule
  })

  const response = await tx.dossierCaseResponse.upsert({
    where: { userId_caseId: { userId: authUserId, caseId: data.caseId } },
    update: {
      decision: data.decision,
      verdictMode: data.verdictMode,
      timeSpent: data.timeSpent,
      likert_scale_case_10: data.likertScaleCase10,
      decisionCorrect: correctness.decisionCorrect,
      rulesCorrect: correctness.rulesCorrect,
      isCorrect: correctness.isCorrect
    },
    create: {
      userId: authUserId,
      caseId: data.caseId,
      decision: data.decision,
      verdictMode: data.verdictMode,
      timeSpent: data.timeSpent,
      likert_scale_case_10: data.likertScaleCase10,
      decisionCorrect: correctness.decisionCorrect,
      rulesCorrect: correctness.rulesCorrect,
      isCorrect: correctness.isCorrect
    }
  })

  await tx.dossierCaseResponseBreachedRule.deleteMany({ where: { responseId: response.id } })
  if (uniqueBreachedRuleIds.length > 0) {
    await tx.dossierCaseResponseBreachedRule.createMany({
      data: uniqueBreachedRuleIds.map(ruleId => ({ responseId: response.id, ruleId }))
    })
  }
})
```

**Step 3: Type check the change**

Run: `npx tsc --noEmit`
Expected: no errors. (If tsc reports no `tsc` available in scripts, run `npx --yes typescript@5 tsc --noEmit` — but typescript is a devDependency, so plain `npx tsc --noEmit` should work.)

**Step 4: Manual smoke test**

Run: `npm run dev`. Log in as a fresh test participant (e.g. `participant-test-001`), complete the baseline questionnaire, and submit one case in the first dossier. In another shell run:

```
npx prisma studio
```

Open the `DossierCaseResponse` table and verify the new `decisionCorrect`/`rulesCorrect`/`isCorrect` columns are populated for that row (not all `false`).

Stop the dev server.

**Step 5: Commit**

```
git add arstotzka/src/app/dashboard/actions.ts
git commit -m "feat: compute and persist case correctness on submit"
```

---

## Phase 4 — Backfill historical data

### Task 6: Write the backfill script

**Files:**
- Create: `arstotzka/prisma/scripts/backfill-correctness.ts`

**Step 1: Write the script**

Create the directory `arstotzka/prisma/scripts/` if it does not exist, then create `backfill-correctness.ts`:

```ts
import { PrismaClient } from '@prisma/client'
import { evaluateCaseCorrectness } from '../../src/app/dashboard/verdict'

const prisma = new PrismaClient()

async function main() {
  const responses = await prisma.dossierCaseResponse.findMany({
    select: {
      id: true,
      decision: true,
      breachedRules: { select: { ruleId: true } },
      case: { select: { correctDecision: true, failedRule: true } }
    }
  })

  console.log(`Backfilling correctness for ${responses.length} responses...`)

  let updated = 0
  for (const r of responses) {
    const userDecision = r.decision === 'APPROVE' || r.decision === 'REJECT' ? r.decision : 'APPROVE'
    const correctness = evaluateCaseCorrectness({
      userDecision,
      userBreachedRuleIds: r.breachedRules.map(b => b.ruleId),
      correctDecision: r.case.correctDecision,
      failedRule: r.case.failedRule
    })

    await prisma.dossierCaseResponse.update({
      where: { id: r.id },
      data: {
        decisionCorrect: correctness.decisionCorrect,
        rulesCorrect: correctness.rulesCorrect,
        isCorrect: correctness.isCorrect
      }
    })
    updated++
  }

  console.log(`Done. Updated ${updated} rows.`)
}

main()
  .catch(err => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

**Step 2: Run the script**

Run: `npx ts-node prisma/scripts/backfill-correctness.ts`
Expected: log line `Backfilling correctness for N responses...` and `Done. Updated N rows.` where N matches the count of existing responses.

**Step 3: Verify idempotency**

Run the same command a second time. Expected: same output, no errors. The script always overwrites with the recomputed values, so re-running is safe.

**Step 4: Spot-check a row**

Run: `npx prisma studio`
Pick one `DossierCaseResponse` row at random; cross-reference `decision` against the related `DossierCase.correctDecision` and verify `decisionCorrect` matches expectation.

**Step 5: Commit**

```
git add arstotzka/prisma/scripts/backfill-correctness.ts
git commit -m "chore: add one-shot backfill script for case correctness"
```

---

## Phase 5 — Scoring helpers (TDD)

### Task 7: Write failing tests for `computeUserScore` and `computeLeaderboard`

**Files:**
- Create: `arstotzka/src/lib/scoring.test.js`

**Step 1: Write the test file**

These tests use a small in-memory fixture rather than the live DB. The scoring module's *pure* parts (penalty math, sorting, eligibility check) are extracted into pure functions that can be tested in isolation. The DB-touching wrappers will be tested via manual smoke test in Task 9.

Create `arstotzka/src/lib/scoring.test.js`:

```js
/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  FAILURE_PENALTY_SECONDS,
  computeFinalScore,
  rankUserScores,
  isUserEligibleForLeaderboard
} = require('./scoring')

test('FAILURE_PENALTY_SECONDS is 60', () => {
  assert.equal(FAILURE_PENALTY_SECONDS, 60)
})

test('computeFinalScore: zero failures = base time', () => {
  const result = computeFinalScore({ baseTimeSeconds: 600, failedCases: 0 })
  assert.deepEqual(result, { baseTimeSeconds: 600, failedCases: 0, penaltySeconds: 0, finalScoreSeconds: 600 })
})

test('computeFinalScore: 3 failures adds 180s penalty', () => {
  const result = computeFinalScore({ baseTimeSeconds: 600, failedCases: 3 })
  assert.deepEqual(result, { baseTimeSeconds: 600, failedCases: 3, penaltySeconds: 180, finalScoreSeconds: 780 })
})

test('rankUserScores: orders ascending by finalScoreSeconds', () => {
  const a = { userId: 'a', finalScoreSeconds: 800, experimentFinishedAt: new Date('2026-01-01T10:00:00Z') }
  const b = { userId: 'b', finalScoreSeconds: 600, experimentFinishedAt: new Date('2026-01-01T11:00:00Z') }
  const c = { userId: 'c', finalScoreSeconds: 700, experimentFinishedAt: new Date('2026-01-01T09:00:00Z') }
  const ranked = rankUserScores([a, b, c])
  assert.deepEqual(ranked.map(r => r.userId), ['b', 'c', 'a'])
})

test('rankUserScores: ties broken by earlier experimentFinishedAt', () => {
  const a = { userId: 'a', finalScoreSeconds: 600, experimentFinishedAt: new Date('2026-01-01T11:00:00Z') }
  const b = { userId: 'b', finalScoreSeconds: 600, experimentFinishedAt: new Date('2026-01-01T10:00:00Z') }
  const ranked = rankUserScores([a, b])
  assert.deepEqual(ranked.map(r => r.userId), ['b', 'a'])
})

test('isUserEligibleForLeaderboard: requires finishedAt and all dossiers completed', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, true)
})

test('isUserEligibleForLeaderboard: false when finishedAt is null', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: null,
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, false)
})

test('isUserEligibleForLeaderboard: false when a dossier is missing a COMPLETED session', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, false)
})

test('isUserEligibleForLeaderboard: extra completed dossier ids are tolerated', () => {
  const eligible = isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1', 'd2', 'd3']),
    allDossierIds: new Set(['d1', 'd2'])
  })
  assert.equal(eligible, true)
})
```

**Step 2: Run the tests**

Run: `npm test`
Expected: all new tests FAIL because `src/lib/scoring.ts` does not exist yet.

**Step 3: Commit**

```
git add arstotzka/src/lib/scoring.test.js
git commit -m "test: add pure scoring helper specs (failing)"
```

---

### Task 8: Implement scoring constants and pure helpers

**Files:**
- Create: `arstotzka/src/lib/scoring.ts`

**Step 1: Write the module**

Create `arstotzka/src/lib/scoring.ts`:

```ts
import prisma from './prisma'

export const FAILURE_PENALTY_SECONDS = 60

// ---------- Pure helpers (unit-tested) ----------

export type FinalScoreInput = { baseTimeSeconds: number; failedCases: number }
export type FinalScoreResult = FinalScoreInput & { penaltySeconds: number; finalScoreSeconds: number }

export function computeFinalScore(input: FinalScoreInput): FinalScoreResult {
  const penaltySeconds = input.failedCases * FAILURE_PENALTY_SECONDS
  return {
    ...input,
    penaltySeconds,
    finalScoreSeconds: input.baseTimeSeconds + penaltySeconds
  }
}

export type RankableScore = {
  userId: string
  finalScoreSeconds: number
  experimentFinishedAt: Date
}

export function rankUserScores<T extends RankableScore>(scores: readonly T[]): T[] {
  return [...scores].sort((a, b) => {
    if (a.finalScoreSeconds !== b.finalScoreSeconds) return a.finalScoreSeconds - b.finalScoreSeconds
    return a.experimentFinishedAt.getTime() - b.experimentFinishedAt.getTime()
  })
}

export function isUserEligibleForLeaderboard(args: {
  experimentFinishedAt: Date | null
  completedDossierIds: ReadonlySet<string>
  allDossierIds: ReadonlySet<string>
}): boolean {
  if (!args.experimentFinishedAt) return false
  for (const id of args.allDossierIds) {
    if (!args.completedDossierIds.has(id)) return false
  }
  return true
}

// ---------- DB-touching aggregations ----------

export type DossierBreakdown = {
  dossierId: string
  dossierName: string
  orderIndex: number
  correctCases: number
  totalCases: number
  timeSeconds: number
}

export type UserScore = {
  userId: string
  username: string
  experimentFinishedAt: Date
  baseTimeSeconds: number
  failedCases: number
  penaltySeconds: number
  finalScoreSeconds: number
  perDossier: DossierBreakdown[]
}

export async function computeUserScore(userId: string): Promise<UserScore | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, experimentFinishedAt: true }
  })
  if (!user || !user.experimentFinishedAt) return null

  const dossiers = await prisma.dossier.findMany({
    select: { id: true, name: true, orderIndex: true, cases: { select: { id: true } } },
    orderBy: { orderIndex: 'asc' }
  })

  const sessions = await prisma.taskSession.findMany({
    where: { userId, taskType: 'DOSSIER', status: 'COMPLETED' },
    select: { taskId: true, elapsedTime: true }
  })
  const elapsedByDossier = new Map(sessions.map(s => [s.taskId, s.elapsedTime]))

  const responses = await prisma.dossierCaseResponse.findMany({
    where: { userId },
    select: { caseId: true, isCorrect: true }
  })
  const correctnessByCase = new Map(responses.map(r => [r.caseId, r.isCorrect]))

  let baseTimeSeconds = 0
  let failedCases = 0
  const perDossier: DossierBreakdown[] = []

  for (const d of dossiers) {
    const time = elapsedByDossier.get(d.id) ?? 0
    let correct = 0
    for (const c of d.cases) {
      const ok = correctnessByCase.get(c.id)
      if (ok) correct++
      else failedCases++
    }
    baseTimeSeconds += time
    perDossier.push({
      dossierId: d.id,
      dossierName: d.name,
      orderIndex: d.orderIndex,
      correctCases: correct,
      totalCases: d.cases.length,
      timeSeconds: time
    })
  }

  const final = computeFinalScore({ baseTimeSeconds, failedCases })

  return {
    userId: user.id,
    username: user.username,
    experimentFinishedAt: user.experimentFinishedAt,
    baseTimeSeconds: final.baseTimeSeconds,
    failedCases: final.failedCases,
    penaltySeconds: final.penaltySeconds,
    finalScoreSeconds: final.finalScoreSeconds,
    perDossier
  }
}

export async function computeLeaderboard(): Promise<UserScore[]> {
  const dossiers = await prisma.dossier.findMany({ select: { id: true } })
  const allDossierIds = new Set(dossiers.map(d => d.id))

  const candidateUsers = await prisma.user.findMany({
    where: { experimentFinishedAt: { not: null } },
    select: {
      id: true,
      sessions: { where: { taskType: 'DOSSIER', status: 'COMPLETED' }, select: { taskId: true } }
    }
  })

  const eligibleUserIds = candidateUsers
    .filter(u =>
      isUserEligibleForLeaderboard({
        experimentFinishedAt: new Date(),
        completedDossierIds: new Set(u.sessions.map(s => s.taskId)),
        allDossierIds
      })
    )
    .map(u => u.id)

  const scores: UserScore[] = []
  for (const id of eligibleUserIds) {
    const s = await computeUserScore(id)
    if (s) scores.push(s)
  }

  return rankUserScores(scores)
}
```

**Step 2: Run tests**

Run: `npm test`
Expected: all new pure-helper tests PASS (the DB-touching functions are not exercised by tests but compile fine).

**Step 3: Type check**

Run: `npx tsc --noEmit`
Expected: no errors.

**Step 4: Commit**

```
git add arstotzka/src/lib/scoring.ts
git commit -m "feat: scoring helpers (penalty math, ranking, leaderboard aggregation)"
```

---

## Phase 6 — i18n strings

### Task 9: Add EN + ES translations for new screens

**Files:**
- Modify: `arstotzka/src/lib/i18n.ts`

**Step 1: Inspect current dictionary structure**

Open `arstotzka/src/lib/i18n.ts` and find the EN dictionary (starts around line 15) and ES dictionary (starts around line 251). Note the exact key style used (camelCase keys, single-line strings).

**Step 2: Add the new keys**

Add these keys to BOTH dictionaries (translate to ES for the second). Place them in a new logical block after the welcome strings.

**EN keys to add:**

```
welcomeLeaderboardButton: 'View leaderboard',
leaderboardTitle: 'Global leaderboard',
leaderboardExplanation: 'Final score = total time spent on dossiers + 60 seconds for each failed case. Only participants who completed the entire experiment are listed.',
leaderboardEmpty: 'No participants have completed the experiment yet.',
leaderboardColumnRank: '#',
leaderboardColumnParticipant: 'Participant',
leaderboardColumnDossierTime: 'Dossier time',
leaderboardColumnFailedCases: 'Failed cases',
leaderboardColumnPenalty: 'Penalty',
leaderboardColumnFinalScore: 'Final score',
leaderboardBackButton: 'Back to home',
resultsTitle: 'Your results',
resultsThanks: 'Thank you for completing the experiment.',
resultsBreakdownTitle: 'Performance per dossier',
resultsColumnDossier: 'Dossier',
resultsColumnCorrect: 'Cases correct',
resultsColumnTime: 'Time',
resultsColumnStatus: 'Status',
resultsStatusAllCorrect: 'All correct',
resultsStatusHasErrors: 'Has errors',
resultsFinalScoreLabel: 'Final score',
resultsFinalScoreFormula: 'Base time {base} + penalty {penalty} = {total}',
resultsLeaderboardCta: 'View full leaderboard',
resultsPositionLabel: 'Position #{n}',
```

**ES translations:**

```
welcomeLeaderboardButton: 'Ver clasificación',
leaderboardTitle: 'Clasificación general',
leaderboardExplanation: 'Puntuación final = tiempo total en los dossiers + 60 segundos por cada case fallado. Solo aparecen los participantes que completaron el experimento entero.',
leaderboardEmpty: 'Aún no hay participantes que hayan completado el experimento.',
leaderboardColumnRank: '#',
leaderboardColumnParticipant: 'Participante',
leaderboardColumnDossierTime: 'Tiempo en dossiers',
leaderboardColumnFailedCases: 'Cases fallados',
leaderboardColumnPenalty: 'Penalización',
leaderboardColumnFinalScore: 'Puntuación final',
leaderboardBackButton: 'Volver al inicio',
resultsTitle: 'Tus resultados',
resultsThanks: 'Gracias por completar el experimento.',
resultsBreakdownTitle: 'Rendimiento por dossier',
resultsColumnDossier: 'Dossier',
resultsColumnCorrect: 'Cases acertados',
resultsColumnTime: 'Tiempo',
resultsColumnStatus: 'Estado',
resultsStatusAllCorrect: 'Todos correctos',
resultsStatusHasErrors: 'Con errores',
resultsFinalScoreLabel: 'Puntuación final',
resultsFinalScoreFormula: 'Tiempo base {base} + penalización {penalty} = {total}',
resultsLeaderboardCta: 'Ver clasificación completa',
resultsPositionLabel: 'Posición #{n}',
```

**Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (If the i18n module uses a `type Dict = Record<...>` union check, both dictionaries must have the same keys — that's why we add to both.)

**Step 4: Commit**

```
git add arstotzka/src/lib/i18n.ts
git commit -m "i18n: add strings for leaderboard and results screens"
```

---

## Phase 7 — Welcome screen leaderboard button

### Task 10: Add `/leaderboard` button under the login form

**Files:**
- Modify: `arstotzka/src/app/page.tsx:56-78` (the form section)

**Step 1: Inspect the existing form layout**

Open `arstotzka/src/app/page.tsx`. Locate the right-aside form section. Note how `useTranslations` (or equivalent) is imported and used to render existing buttons.

**Step 2: Add the leaderboard button**

After the closing tag of the login form (right where the form ends in the right aside), add:

```tsx
<div className="mt-4 text-center">
  <Link
    href="/leaderboard"
    className="text-sm text-slate-600 underline hover:text-slate-900 transition"
  >
    {t('welcomeLeaderboardButton')}
  </Link>
</div>
```

If `Link` is not yet imported, add `import Link from 'next/link'` at the top.

(If `t(...)` is not the function name used in this file, copy the pattern used by the surrounding labels.)

**Step 3: Visual check**

Run: `npm run dev`. Visit `http://localhost:3000/`. Verify the link appears below the login form and routes to `/leaderboard` (which will 404 until Task 11 — that's fine).

Stop the dev server.

**Step 4: Commit**

```
git add arstotzka/src/app/page.tsx
git commit -m "feat(ui): add leaderboard link on welcome page"
```

---

## Phase 8 — Leaderboard page

### Task 11: Create `/leaderboard` route with data fetching

**Files:**
- Create: `arstotzka/src/app/leaderboard/page.tsx`

**Step 1: Write the server component**

Create `arstotzka/src/app/leaderboard/page.tsx`:

```tsx
import Link from 'next/link'
import { cookies } from 'next/headers'
import { computeLeaderboard } from '@/lib/scoring'
import LeaderboardTable from './LeaderboardTable'

export const dynamic = 'force-dynamic'

export default async function LeaderboardPage() {
  const scores = await computeLeaderboard()
  const currentUserId = cookies().get('auth_user_id')?.value ?? null

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-sm text-slate-600 underline">
          ← Back
        </Link>
        <LeaderboardTable scores={scores} currentUserId={currentUserId} />
      </div>
    </main>
  )
}
```

(If the project does not use `@/` alias, use the relative path `../../lib/scoring` instead. Check `tsconfig.json` `paths` to decide.)

**Step 2: Verify the route loads**

Run: `npm run dev`. Visit `http://localhost:3000/leaderboard`.
Expected: page loads (will throw at runtime because `LeaderboardTable` does not exist yet — that's expected and fixed in next task).

Stop the dev server.

**Step 3: Commit**

```
git add arstotzka/src/app/leaderboard/page.tsx
git commit -m "feat(ui): add /leaderboard server route shell"
```

---

### Task 12: Implement `LeaderboardTable` client component

**Files:**
- Create: `arstotzka/src/app/leaderboard/LeaderboardTable.tsx`

**Step 1: Write the component**

Create `arstotzka/src/app/leaderboard/LeaderboardTable.tsx`:

```tsx
'use client'

import { useEffect, useRef } from 'react'
import type { UserScore } from '@/lib/scoring'
import { useTranslations } from '@/lib/i18n'

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function LeaderboardTable({
  scores,
  currentUserId
}: {
  scores: UserScore[]
  currentUserId: string | null
}) {
  const t = useTranslations()
  const myRowRef = useRef<HTMLTableRowElement | null>(null)

  useEffect(() => {
    if (myRowRef.current) {
      myRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [])

  return (
    <section className="mt-4">
      <h1 className="text-2xl font-semibold text-slate-900">{t('leaderboardTitle')}</h1>
      <p className="mt-2 text-sm text-slate-600">{t('leaderboardExplanation')}</p>

      {scores.length === 0 ? (
        <p className="mt-8 text-slate-500">{t('leaderboardEmpty')}</p>
      ) : (
        <table className="mt-6 w-full border-collapse bg-white shadow-sm rounded-md overflow-hidden">
          <thead className="bg-slate-100 text-left text-sm text-slate-700">
            <tr>
              <th className="px-4 py-2">{t('leaderboardColumnRank')}</th>
              <th className="px-4 py-2">{t('leaderboardColumnParticipant')}</th>
              <th className="px-4 py-2">{t('leaderboardColumnDossierTime')}</th>
              <th className="px-4 py-2">{t('leaderboardColumnFailedCases')}</th>
              <th className="px-4 py-2">{t('leaderboardColumnPenalty')}</th>
              <th className="px-4 py-2 font-semibold">{t('leaderboardColumnFinalScore')}</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((s, i) => {
              const isMe = s.userId === currentUserId
              return (
                <tr
                  key={s.userId}
                  ref={isMe ? myRowRef : undefined}
                  className={
                    'border-t text-sm ' +
                    (isMe ? 'bg-amber-100 font-medium' : 'bg-white')
                  }
                >
                  <td className="px-4 py-2">{i + 1}</td>
                  <td className="px-4 py-2">{s.username}</td>
                  <td className="px-4 py-2">{formatSeconds(s.baseTimeSeconds)}</td>
                  <td className="px-4 py-2">{s.failedCases}</td>
                  <td className="px-4 py-2">{formatSeconds(s.penaltySeconds)}</td>
                  <td className="px-4 py-2 font-semibold">{formatSeconds(s.finalScoreSeconds)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
```

(If `useTranslations` does not exist in `i18n.ts`, swap to whatever the project pattern is — likely a hook or context that returns a `t(key)` function. Mirror the pattern used in `page.tsx`.)

**Step 2: Verify route renders**

Run: `npm run dev`. Visit `/leaderboard`.
Expected: page loads with header + explanation. If no users completed the experiment yet, the empty-state text appears. If at least one finisher exists (e.g. `participant-002` from the existing media folder), they appear in the table.

If the cookie `auth_user_id` matches a row, that row is highlighted amber.

**Step 3: Commit**

```
git add arstotzka/src/app/leaderboard/LeaderboardTable.tsx
git commit -m "feat(ui): leaderboard table with current-user highlight"
```

---

## Phase 9 — Final results screen

### Task 13: Inspect and prepare to replace thank-you page

**Files:**
- Read: `arstotzka/src/app/end-questionnaire/thank-you/page.tsx`
- Read: `arstotzka/src/app/actions.ts` (for the `logoutUser` action used by the existing logout button)

**Step 1: Read the file**

Run: `Read end-questionnaire/thank-you/page.tsx`

Note the existing imports, the auth/redirect guards, and the logout button mechanism. We will reuse all guards and the logout button.

**Step 2: Sketch the new layout in a comment**

No code change yet — this task is purely understanding so the next task is mechanical.

(No commit.)

---

### Task 14: Replace thank-you page with results layout

**Files:**
- Modify: `arstotzka/src/app/end-questionnaire/thank-you/page.tsx` (rewrite body, keep auth guards)
- Create: `arstotzka/src/app/end-questionnaire/thank-you/ResultsView.tsx`

**Step 1: Rewrite `page.tsx`**

Replace `arstotzka/src/app/end-questionnaire/thank-you/page.tsx` content while preserving the existing auth-guard pattern (read the file first; then keep the guard block, swap the body):

```tsx
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { computeUserScore, computeLeaderboard } from '@/lib/scoring'
import ResultsView from './ResultsView'

export const dynamic = 'force-dynamic'

export default async function ThankYouPage() {
  const userId = cookies().get('auth_user_id')?.value
  if (!userId) redirect('/')

  const score = await computeUserScore(userId)
  if (!score) {
    // user has not finished: bounce back to dashboard or end-questionnaire
    redirect('/end-questionnaire')
  }

  const leaderboard = await computeLeaderboard()
  const position = leaderboard.findIndex(s => s.userId === userId) + 1 // 1-based, or 0 if missing

  return <ResultsView score={score} position={position} />
}
```

(If the existing file has additional guards — e.g., checking the end-questionnaire was submitted — KEEP them in addition.)

**Step 2: Write `ResultsView.tsx`**

Create `arstotzka/src/app/end-questionnaire/thank-you/ResultsView.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { useTranslations } from '@/lib/i18n'
import type { UserScore } from '@/lib/scoring'
import { logoutUser } from '@/app/actions'

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function ResultsView({ score, position }: { score: UserScore; position: number }) {
  const t = useTranslations()

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header>
          <h1 className="text-3xl font-semibold text-slate-900">{t('resultsTitle')}</h1>
          <p className="mt-2 text-slate-600">{t('resultsThanks')}</p>
        </header>

        <section>
          <h2 className="text-lg font-semibold text-slate-800">{t('resultsBreakdownTitle')}</h2>
          <table className="mt-4 w-full border-collapse bg-white shadow-sm rounded-md overflow-hidden">
            <thead className="bg-slate-100 text-left text-sm text-slate-700">
              <tr>
                <th className="px-4 py-2">{t('resultsColumnDossier')}</th>
                <th className="px-4 py-2">{t('resultsColumnCorrect')}</th>
                <th className="px-4 py-2">{t('resultsColumnTime')}</th>
                <th className="px-4 py-2">{t('resultsColumnStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {score.perDossier.map(d => {
                const allCorrect = d.correctCases === d.totalCases
                return (
                  <tr key={d.dossierId} className="border-t text-sm">
                    <td className="px-4 py-2">{d.dossierName}</td>
                    <td className="px-4 py-2">{d.correctCases}/{d.totalCases}</td>
                    <td className="px-4 py-2">{formatSeconds(d.timeSeconds)}</td>
                    <td className={'px-4 py-2 ' + (allCorrect ? 'text-emerald-700' : 'text-red-700')}>
                      {allCorrect ? t('resultsStatusAllCorrect') : t('resultsStatusHasErrors')}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <section className="rounded-md bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">{t('resultsFinalScoreLabel')}</h2>
          <p className="mt-2 text-slate-700">
            {t('resultsFinalScoreFormula')
              .replace('{base}', formatSeconds(score.baseTimeSeconds))
              .replace('{penalty}', formatSeconds(score.penaltySeconds))
              .replace('{total}', formatSeconds(score.finalScoreSeconds))}
          </p>
          {position > 0 && (
            <p className="mt-1 text-slate-600">
              {t('resultsPositionLabel').replace('{n}', String(position))}
            </p>
          )}
        </section>

        <section className="flex items-center gap-4">
          <Link
            href="/leaderboard"
            className="rounded-md bg-slate-900 px-4 py-2 text-white text-sm hover:bg-slate-800"
          >
            {t('resultsLeaderboardCta')}
          </Link>
          <form action={logoutUser}>
            <button type="submit" className="text-sm text-slate-600 underline">
              Logout
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
```

(If `logoutUser` is not exported from `@/app/actions`, look up its actual location based on the existing thank-you page and import accordingly. Reuse the existing button label from i18n if present.)

**Step 3: Smoke test**

Run: `npm run dev`. Manually drive a fresh participant through the entire experiment, end-questionnaire included, until landing on the new thank-you screen. Verify:
- Per-dossier breakdown matches the actions you took (deliberately fail one case to confirm `correctCases` decrements).
- Final score = base + penalty.
- Position number matches what you'd expect.
- "View full leaderboard" navigates to `/leaderboard` and your row is highlighted.
- Logout works.

Stop the dev server.

**Step 4: Commit**

```
git add arstotzka/src/app/end-questionnaire/thank-you/page.tsx arstotzka/src/app/end-questionnaire/thank-you/ResultsView.tsx
git commit -m "feat(ui): replace thank-you screen with per-dossier results + leaderboard CTA"
```

---

## Phase 10 — Verification

### Task 15: Lint, typecheck, and full-suite run

**Step 1: Lint**

Run: `npm run lint`
Expected: zero errors. Fix any introduced.

**Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: zero errors.

**Step 3: Full test suite**

Run: `npm test`
Expected: all tests pass (verdict + correctness + scoring helpers).

**Step 4: Production build**

Run: `npm run build`
Expected: build completes; new `/leaderboard` route is listed in the build output as a dynamic route.

**Step 5: Manual end-to-end walkthrough**

With dev server running, perform these scenarios:

1. **Anonymous visitor**: navigate to `/leaderboard` directly without logging in. Page renders without error; current-row highlight does not appear.
2. **Mid-experiment participant**: log in as a user who has not finished. Click leaderboard button on welcome page. Confirm they do NOT appear in the list (their experiment is not complete).
3. **Finished participant**: log in as the test user from Task 14, navigate to `/leaderboard` via the welcome button — their row should be highlighted.
4. **Penalty math**: fail two cases on purpose during a fresh run; confirm penalty in the results screen reads `2:00`.
5. **Tie-breaking**: not realistically testable without seeded data; skip.

If everything passes:

**Step 6: Final commit (if anything was tweaked during verification)**

```
git status
# only commit if there are uncommitted changes from fixes
git add -p
git commit -m "fix: address verification feedback"
```

Done.

---

## Out of scope (for future work)

- Showing correctness mid-experiment (would break single-blind design).
- Partial-credit rule scoring (e.g. Jaccard) — current spec is strict equality.
- Auth-protecting the leaderboard.
- Scoring "Report task" mode (not yet implemented in the codebase).
- Caching the leaderboard query — current participant counts are small enough that on-the-fly aggregation is fine.

---

## Files touched (summary)

**New:**
- `arstotzka/src/app/dashboard/correctness.test.js`
- `arstotzka/src/lib/scoring.ts`
- `arstotzka/src/lib/scoring.test.js`
- `arstotzka/prisma/scripts/backfill-correctness.ts`
- `arstotzka/src/app/leaderboard/page.tsx`
- `arstotzka/src/app/leaderboard/LeaderboardTable.tsx`
- `arstotzka/src/app/end-questionnaire/thank-you/ResultsView.tsx`

**Modified:**
- `arstotzka/package.json` (add test script)
- `arstotzka/prisma/schema.prisma` (add 3 booleans)
- `arstotzka/src/app/dashboard/verdict.ts` (add `evaluateCaseCorrectness`)
- `arstotzka/src/app/dashboard/actions.ts` (call evaluator + persist booleans)
- `arstotzka/src/lib/i18n.ts` (new strings for both EN and ES)
- `arstotzka/src/app/page.tsx` (leaderboard link)
- `arstotzka/src/app/end-questionnaire/thank-you/page.tsx` (results layout)
