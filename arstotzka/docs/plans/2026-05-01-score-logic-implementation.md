# Score Logic Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the verdict-mode UI with a per-rule Pass/Denied checklist, persist per-case timing/accuracy/performance, eliminate time penalties, and switch the leaderboard to a higher-is-better performance metric.

**Architecture:**
- New per-rule response table replaces the old "breached rules" table.
- New columns on `DossierCaseResponse` for `correctRulesCount`, `totalRulesCount`, `caseAccuracy`, `casePerformance`.
- Wallclock-based per-case timer (uses `Date.now()` deltas + visibility-aware accumulation, NOT `setTimeout` ticks for accuracy).
- Timer pauses while NASA-TLX or Likert modal is open.
- Score formula: `casePerformance = caseAccuracy / timeSpent`; `dossierPerformance = avg(casePerformance)`; `globalPerformance = avg(casePerformance over all cases)`. Higher is better. No penalties.

**Tech Stack:** Next.js 14, React, Prisma (SQLite), TypeScript, Tailwind CSS

---

### Task 1: Update Prisma schema for new scoring fields

**Files:**
- Modify: `arstotzka/prisma/schema.prisma`

**Step 1: Read current schema**

Run: read `prisma/schema.prisma` to see current state.

**Step 2: Modify `DossierCaseResponse` model**

Find the `DossierCaseResponse` model (around line 85). Add 4 new fields after `isCorrect`:

```prisma
model DossierCaseResponse {
  id     String      @id @default(cuid())
  userId String
  user   User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  caseId String
  case   DossierCase @relation(fields: [caseId], references: [id], onDelete: Cascade)

  decision             String
  verdictMode          String?
  timeSpent            Int
  likert_scale_case_10 Int?
  interruptionFlag     Boolean                           @default(false)
  breachedRules        DossierCaseResponseBreachedRule[]
  ruleResponses        DossierCaseRuleResponse[]

  decisionCorrect    Boolean @default(false)
  rulesCorrect       Boolean @default(false)
  isCorrect          Boolean @default(false)

  correctRulesCount  Int     @default(0)
  totalRulesCount    Int     @default(0)
  caseAccuracy       Float   @default(0)
  casePerformance    Float   @default(0)

  createdAt DateTime @default(now())

  @@unique([userId, caseId])
}
```

**Step 3: Add new `DossierCaseRuleResponse` model**

Add this model AFTER `DossierCaseResponseBreachedRule` (around line 116):

```prisma
model DossierCaseRuleResponse {
  id         String              @id @default(cuid())
  responseId String
  response   DossierCaseResponse @relation(fields: [responseId], references: [id], onDelete: Cascade)
  ruleId     String
  userMark   String              // "PASS" or "DENIED"
  correctMark String             // "PASS" or "DENIED"
  isCorrect  Boolean             @default(false)

  @@unique([responseId, ruleId])
}
```

**Step 4: Generate migration**

Run from `arstotzka/`:
```bash
cd arstotzka
npx prisma migrate dev --name add_score_logic_fields
```

Expected: migration created successfully, Prisma client regenerated.

**Step 5: Commit**

```bash
cd arstotzka
git add prisma/schema.prisma prisma/migrations
git commit -m "feat(db): add per-rule responses and case accuracy/performance fields"
```

---

### Task 2: Add accuracy/performance computation to verdict.ts

**Files:**
- Modify: `arstotzka/src/app/dashboard/verdict.ts`

**Step 1: Add new function at end of file**

Append to `arstotzka/src/app/dashboard/verdict.ts`:

```typescript
export type RuleMark = 'PASS' | 'DENIED'

export type RuleResponseEvaluation = {
  ruleId: string
  userMark: RuleMark
  correctMark: RuleMark
  isCorrect: boolean
}

export type CaseScoreEvaluation = {
  decision: 'APPROVE' | 'REJECT'
  decisionCorrect: boolean
  rulesCorrect: boolean
  isCorrect: boolean
  correctRulesCount: number
  totalRulesCount: number
  caseAccuracy: number
  casePerformance: number
  ruleEvaluations: RuleResponseEvaluation[]
}

export function evaluateCaseScore(args: {
  userMarks: ReadonlyArray<{ ruleId: string; mark: RuleMark }>
  availableRuleIds: readonly string[]
  correctDecision: string
  failedRule: string | null | undefined
  timeSpentSeconds: number
}): CaseScoreEvaluation {
  const failedSet = new Set(
    (args.failedRule ?? '')
      .split(/,\s*/)
      .map(s => s.trim())
      .filter(Boolean)
  )

  // Build correct mark per rule: DENIED if rule is in failedSet, PASS otherwise
  const correctByRule = new Map<string, RuleMark>()
  for (const ruleId of args.availableRuleIds) {
    correctByRule.set(ruleId, failedSet.has(ruleId) ? 'DENIED' : 'PASS')
  }

  // Build user marks map
  const userByRule = new Map<string, RuleMark>()
  for (const m of args.userMarks) {
    if (correctByRule.has(m.ruleId)) userByRule.set(m.ruleId, m.mark)
  }

  // Evaluate each rule
  const ruleEvaluations: RuleResponseEvaluation[] = []
  let correctRulesCount = 0
  for (const ruleId of args.availableRuleIds) {
    const correctMark = correctByRule.get(ruleId)!
    const userMark = userByRule.get(ruleId) ?? 'PASS'
    const isCorrect = userMark === correctMark
    if (isCorrect) correctRulesCount++
    ruleEvaluations.push({ ruleId, userMark, correctMark, isCorrect })
  }

  const totalRulesCount = args.availableRuleIds.length
  const caseAccuracy = totalRulesCount > 0 ? correctRulesCount / totalRulesCount : 0

  // Decision derived from user marks: REJECT if any DENIED, else APPROVE
  const userDecision: 'APPROVE' | 'REJECT' = ruleEvaluations.some(r => r.userMark === 'DENIED') ? 'REJECT' : 'APPROVE'
  const decisionCorrect = userDecision === args.correctDecision
  const rulesCorrect = correctRulesCount === totalRulesCount
  const isCorrect = decisionCorrect && rulesCorrect

  // Performance = accuracy / timeSpent. Use 1s minimum to avoid divide-by-zero.
  const safeTime = Math.max(args.timeSpentSeconds, 1)
  const casePerformance = caseAccuracy / safeTime

  return {
    decision: userDecision,
    decisionCorrect,
    rulesCorrect,
    isCorrect,
    correctRulesCount,
    totalRulesCount,
    caseAccuracy,
    casePerformance,
    ruleEvaluations
  }
}
```

**Step 2: Write unit tests**

Create `arstotzka/src/app/dashboard/score-evaluation.test.js`:

```javascript
const test = require('node:test')
const assert = require('node:assert')
const { evaluateCaseScore } = require('./verdict.ts')

test('all rules PASS, correct decision APPROVE', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'rule_2', mark: 'PASS' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'APPROVE',
    failedRule: null,
    timeSpentSeconds: 30
  })
  assert.equal(result.decision, 'APPROVE')
  assert.equal(result.isCorrect, true)
  assert.equal(result.caseAccuracy, 1.0)
  assert.equal(result.correctRulesCount, 2)
  assert.equal(result.totalRulesCount, 2)
  assert.ok(result.casePerformance > 0)
})

test('one rule DENIED correctly, REJECT decision', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'PASS' },
      { ruleId: 'rule_2', mark: 'DENIED' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2',
    timeSpentSeconds: 60
  })
  assert.equal(result.decision, 'REJECT')
  assert.equal(result.isCorrect, true)
  assert.equal(result.caseAccuracy, 1.0)
})

test('partial accuracy: marked wrong rule', () => {
  const result = evaluateCaseScore({
    userMarks: [
      { ruleId: 'rule_1', mark: 'DENIED' },
      { ruleId: 'rule_2', mark: 'PASS' }
    ],
    availableRuleIds: ['rule_1', 'rule_2'],
    correctDecision: 'REJECT',
    failedRule: 'rule_2',
    timeSpentSeconds: 60
  })
  assert.equal(result.correctRulesCount, 0)
  assert.equal(result.caseAccuracy, 0)
  assert.equal(result.isCorrect, false)
})

test('safe time prevents divide-by-zero', () => {
  const result = evaluateCaseScore({
    userMarks: [{ ruleId: 'rule_1', mark: 'PASS' }],
    availableRuleIds: ['rule_1'],
    correctDecision: 'APPROVE',
    failedRule: null,
    timeSpentSeconds: 0
  })
  assert.ok(Number.isFinite(result.casePerformance))
})
```

**Step 3: Run tests**

Run from `arstotzka/`:
```bash
cd arstotzka
npm test -- src/app/dashboard/score-evaluation.test.js
```

Expected: all 4 tests pass.

**Step 4: Commit**

```bash
cd arstotzka
git add src/app/dashboard/verdict.ts src/app/dashboard/score-evaluation.test.js
git commit -m "feat(scoring): add evaluateCaseScore for per-rule accuracy and performance"
```

---

### Task 3: Rewrite scoring.ts (no penalties, performance-based)

**Files:**
- Modify: `arstotzka/src/lib/scoring.ts`
- Modify: `arstotzka/src/lib/scoring.test.js`

**Step 1: Replace scoring.ts contents**

Replace the entire contents of `arstotzka/src/lib/scoring.ts` with:

```typescript
import prisma from './prisma'

// ---------- Pure helpers ----------

export type RankableScore = {
  userId: string
  globalPerformance: number
  experimentFinishedAt: Date
}

export function rankUserScores<T extends RankableScore>(scores: readonly T[]): T[] {
  return [...scores].sort((a, b) => {
    if (a.globalPerformance !== b.globalPerformance) return b.globalPerformance - a.globalPerformance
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

export function computeDossierPerformance(casePerformances: readonly number[]): number {
  if (casePerformances.length === 0) return 0
  return casePerformances.reduce((sum, p) => sum + p, 0) / casePerformances.length
}

export function computeGlobalPerformance(allCasePerformances: readonly number[]): number {
  if (allCasePerformances.length === 0) return 0
  return allCasePerformances.reduce((sum, p) => sum + p, 0) / allCasePerformances.length
}

// ---------- DB-touching aggregations ----------

export type DossierBreakdown = {
  dossierId: string
  dossierName: string
  orderIndex: number
  correctCases: number
  totalCases: number
  timeSeconds: number
  dossierAccuracy: number
  dossierPerformance: number
}

export type UserScore = {
  userId: string
  username: string
  experimentFinishedAt: Date
  totalTimeSeconds: number
  totalCorrectRules: number
  totalRules: number
  globalAccuracy: number
  globalPerformance: number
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

  const responses = await prisma.dossierCaseResponse.findMany({
    where: { userId },
    select: {
      caseId: true,
      isCorrect: true,
      timeSpent: true,
      caseAccuracy: true,
      casePerformance: true,
      correctRulesCount: true,
      totalRulesCount: true
    }
  })
  const responseByCase = new Map(responses.map(r => [r.caseId, r]))

  let totalTimeSeconds = 0
  let totalCorrectRules = 0
  let totalRules = 0
  const allCasePerformances: number[] = []
  const perDossier: DossierBreakdown[] = []

  for (const d of dossiers) {
    let dossierTime = 0
    let correctCases = 0
    const dossierPerformances: number[] = []

    for (const c of d.cases) {
      const r = responseByCase.get(c.id)
      if (r) {
        dossierTime += r.timeSpent
        if (r.isCorrect) correctCases++
        dossierPerformances.push(r.casePerformance)
        allCasePerformances.push(r.casePerformance)
        totalCorrectRules += r.correctRulesCount
        totalRules += r.totalRulesCount
      } else {
        // missing response: count zero performance
        dossierPerformances.push(0)
        allCasePerformances.push(0)
      }
    }

    totalTimeSeconds += dossierTime
    const dossierAccuracy = d.cases.length > 0 ? correctCases / d.cases.length : 0
    const dossierPerformance = computeDossierPerformance(dossierPerformances)

    perDossier.push({
      dossierId: d.id,
      dossierName: d.name,
      orderIndex: d.orderIndex,
      correctCases,
      totalCases: d.cases.length,
      timeSeconds: dossierTime,
      dossierAccuracy,
      dossierPerformance
    })
  }

  const globalAccuracy = totalRules > 0 ? totalCorrectRules / totalRules : 0
  const globalPerformance = computeGlobalPerformance(allCasePerformances)

  return {
    userId: user.id,
    username: user.username,
    experimentFinishedAt: user.experimentFinishedAt,
    totalTimeSeconds,
    totalCorrectRules,
    totalRules,
    globalAccuracy,
    globalPerformance,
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
      experimentFinishedAt: true,
      sessions: { where: { taskType: 'DOSSIER', status: 'COMPLETED' }, select: { taskId: true } }
    }
  })

  const eligibleUserIds = candidateUsers
    .filter(u =>
      isUserEligibleForLeaderboard({
        experimentFinishedAt: u.experimentFinishedAt,
        completedDossierIds: new Set(u.sessions.map(s => s.taskId)),
        allDossierIds
      })
    )
    .map(u => u.id)

  const scores = await Promise.all(eligibleUserIds.map(id => computeUserScore(id)))
  return rankUserScores(scores.filter((s): s is UserScore => s !== null))
}
```

**Step 2: Replace scoring.test.js**

Replace `arstotzka/src/lib/scoring.test.js` with:

```javascript
const test = require('node:test')
const assert = require('node:assert')
const { rankUserScores, isUserEligibleForLeaderboard, computeDossierPerformance, computeGlobalPerformance } = require('./scoring.ts')

test('rank ranks higher performance first', () => {
  const scores = [
    { userId: 'a', globalPerformance: 0.01, experimentFinishedAt: new Date('2025-01-01') },
    { userId: 'b', globalPerformance: 0.02, experimentFinishedAt: new Date('2025-01-02') }
  ]
  const ranked = rankUserScores(scores)
  assert.equal(ranked[0].userId, 'b')
  assert.equal(ranked[1].userId, 'a')
})

test('rank tiebreak by earlier finish', () => {
  const scores = [
    { userId: 'a', globalPerformance: 0.05, experimentFinishedAt: new Date('2025-01-02') },
    { userId: 'b', globalPerformance: 0.05, experimentFinishedAt: new Date('2025-01-01') }
  ]
  const ranked = rankUserScores(scores)
  assert.equal(ranked[0].userId, 'b')
})

test('eligible requires finished and all completed', () => {
  const all = new Set(['d1', 'd2'])
  assert.equal(isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: all
  }), true)
  assert.equal(isUserEligibleForLeaderboard({
    experimentFinishedAt: new Date(),
    completedDossierIds: new Set(['d1']),
    allDossierIds: all
  }), false)
  assert.equal(isUserEligibleForLeaderboard({
    experimentFinishedAt: null,
    completedDossierIds: new Set(['d1', 'd2']),
    allDossierIds: all
  }), false)
})

test('dossier performance is the mean', () => {
  assert.equal(computeDossierPerformance([0.02, 0.04, 0.06]), 0.04)
  assert.equal(computeDossierPerformance([]), 0)
})

test('global performance is mean of all cases', () => {
  assert.equal(computeGlobalPerformance([0.01, 0.02, 0.03, 0.04]), 0.025)
  assert.equal(computeGlobalPerformance([]), 0)
})
```

**Step 3: Run tests**

Run from `arstotzka/`:
```bash
cd arstotzka
npm test -- src/lib/scoring.test.js
```

Expected: all 5 tests pass.

**Step 4: Commit**

```bash
cd arstotzka
git add src/lib/scoring.ts src/lib/scoring.test.js
git commit -m "feat(scoring): replace penalties with performance-based score"
```

---

### Task 4: Update submitCaseDecision to persist new fields

**Files:**
- Modify: `arstotzka/src/app/dashboard/actions.ts`

**Step 1: Read actions.ts**

Run: read `arstotzka/src/app/dashboard/actions.ts`.

**Step 2: Update `submitCaseDecision` signature and body**

Find the `submitCaseDecision` function (around line 127). Replace its data type and implementation:

The new signature accepts `ruleMarks` instead of `breachedRuleIds` + `verdictMode`. Update the data type:

```typescript
type SubmitCaseDecisionInput = {
  sessionId: string
  caseId: string
  ruleMarks: { ruleId: string; mark: 'PASS' | 'DENIED' }[]
  timeSpent: number
  likertScaleCase10: number
  remainingTime: number
  elapsedTime: number
  nextCaseIndex: number
  isDossierComplete: boolean
}
```

Replace the body to:
1. Load case with rules from parent dossier
2. Call `evaluateCaseScore` from verdict.ts
3. Persist all the new fields
4. Replace per-rule responses in new `DossierCaseRuleResponse` table

```typescript
import { evaluateCaseScore } from './verdict'

export async function submitCaseDecision(data: SubmitCaseDecisionInput) {
  const userId = cookies().get('auth_user_id')?.value
  if (!userId) throw new Error('Not authenticated')

  const caseRecord = await prisma.dossierCase.findUnique({
    where: { id: data.caseId },
    select: {
      correctDecision: true,
      failedRule: true,
      dossier: { select: { rules: true } }
    }
  })
  if (!caseRecord) throw new Error('Case not found')

  // Parse rules JSON to get rule IDs
  const rulesArray = JSON.parse(caseRecord.dossier.rules) as { id: string; text: string }[]
  const availableRuleIds = rulesArray.map(r => r.id)

  // Evaluate the score
  const evaluation = evaluateCaseScore({
    userMarks: data.ruleMarks,
    availableRuleIds,
    correctDecision: caseRecord.correctDecision,
    failedRule: caseRecord.failedRule,
    timeSpentSeconds: data.timeSpent
  })

  await prisma.$transaction(async (tx) => {
    const upsert = await tx.dossierCaseResponse.upsert({
      where: { userId_caseId: { userId, caseId: data.caseId } },
      create: {
        userId,
        caseId: data.caseId,
        decision: evaluation.decision,
        verdictMode: evaluation.decision === 'APPROVE' ? 'NO_RULES_BREACHED' : 'ONE_OR_MORE_RULES_WERE_BREACHED',
        timeSpent: data.timeSpent,
        likert_scale_case_10: data.likertScaleCase10,
        decisionCorrect: evaluation.decisionCorrect,
        rulesCorrect: evaluation.rulesCorrect,
        isCorrect: evaluation.isCorrect,
        correctRulesCount: evaluation.correctRulesCount,
        totalRulesCount: evaluation.totalRulesCount,
        caseAccuracy: evaluation.caseAccuracy,
        casePerformance: evaluation.casePerformance
      },
      update: {
        decision: evaluation.decision,
        verdictMode: evaluation.decision === 'APPROVE' ? 'NO_RULES_BREACHED' : 'ONE_OR_MORE_RULES_WERE_BREACHED',
        timeSpent: data.timeSpent,
        likert_scale_case_10: data.likertScaleCase10,
        decisionCorrect: evaluation.decisionCorrect,
        rulesCorrect: evaluation.rulesCorrect,
        isCorrect: evaluation.isCorrect,
        correctRulesCount: evaluation.correctRulesCount,
        totalRulesCount: evaluation.totalRulesCount,
        caseAccuracy: evaluation.caseAccuracy,
        casePerformance: evaluation.casePerformance
      }
    })

    // Replace per-rule responses
    await tx.dossierCaseRuleResponse.deleteMany({ where: { responseId: upsert.id } })
    if (evaluation.ruleEvaluations.length > 0) {
      await tx.dossierCaseRuleResponse.createMany({
        data: evaluation.ruleEvaluations.map(r => ({
          responseId: upsert.id,
          ruleId: r.ruleId,
          userMark: r.userMark,
          correctMark: r.correctMark,
          isCorrect: r.isCorrect
        }))
      })
    }

    // Keep legacy breachedRules for backwards compat (only DENIED rules)
    await tx.dossierCaseResponseBreachedRule.deleteMany({ where: { responseId: upsert.id } })
    const deniedRules = evaluation.ruleEvaluations.filter(r => r.userMark === 'DENIED')
    if (deniedRules.length > 0) {
      await tx.dossierCaseResponseBreachedRule.createMany({
        data: deniedRules.map(r => ({ responseId: upsert.id, ruleId: r.ruleId }))
      })
    }
  })

  await prisma.taskSession.update({
    where: { id: data.sessionId },
    data: {
      remainingTime: data.remainingTime,
      elapsedTime: data.elapsedTime,
      currentCaseIndex: data.nextCaseIndex,
      status: data.isDossierComplete ? 'COMPLETED' : 'IN_PROGRESS'
    }
  })

  revalidatePath('/dashboard')
}
```

**Step 3: Verify compiles**

Run from `arstotzka/`:
```bash
cd arstotzka
npx tsc --noEmit --skipLibCheck
```

Expected: no errors in `actions.ts` or `verdict.ts`.

**Step 4: Commit**

```bash
cd arstotzka
git add src/app/dashboard/actions.ts
git commit -m "feat(scoring): persist accuracy and performance via submitCaseDecision"
```

---

### Task 5: Build wallclock-based per-case timer hook

**Files:**
- Create: `arstotzka/src/app/dashboard/hooks/useCaseTimer.ts`

**Step 1: Create the hook**

Create `arstotzka/src/app/dashboard/hooks/useCaseTimer.ts`:

```typescript
'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

type State = {
  accumulatedMs: number
  runStartedAt: number | null  // timestamp when current run started; null when paused
}

export function useCaseTimer() {
  const [, forceTick] = useState(0)
  const stateRef = useRef<State>({ accumulatedMs: 0, runStartedAt: null })
  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Trigger UI re-render every 250ms while running (smooth seconds display)
  useEffect(() => {
    tickIntervalRef.current = setInterval(() => {
      if (stateRef.current.runStartedAt !== null) forceTick(t => t + 1)
    }, 250)
    return () => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current)
    }
  }, [])

  const getElapsedMs = useCallback((): number => {
    const s = stateRef.current
    if (s.runStartedAt === null) return s.accumulatedMs
    return s.accumulatedMs + (Date.now() - s.runStartedAt)
  }, [])

  const start = useCallback(() => {
    if (stateRef.current.runStartedAt === null) {
      stateRef.current.runStartedAt = Date.now()
      forceTick(t => t + 1)
    }
  }, [])

  const pause = useCallback(() => {
    const s = stateRef.current
    if (s.runStartedAt !== null) {
      s.accumulatedMs += Date.now() - s.runStartedAt
      s.runStartedAt = null
      forceTick(t => t + 1)
    }
  }, [])

  const reset = useCallback(() => {
    stateRef.current = { accumulatedMs: 0, runStartedAt: null }
    forceTick(t => t + 1)
  }, [])

  return {
    elapsedMs: getElapsedMs(),
    elapsedSeconds: Math.floor(getElapsedMs() / 1000),
    isRunning: stateRef.current.runStartedAt !== null,
    start,
    pause,
    reset,
    getElapsedMs
  }
}

export function formatCaseTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
```

**Step 2: Verify compiles**

Run from `arstotzka/`:
```bash
cd arstotzka
npx tsc --noEmit --skipLibCheck
```

**Step 3: Commit**

```bash
cd arstotzka
git add src/app/dashboard/hooks/useCaseTimer.ts
git commit -m "feat(timer): add wallclock-based per-case timer hook"
```

---

### Task 6: Replace verdict UI in DashboardClient

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Read the file**

Read `arstotzka/src/app/dashboard/components/DashboardClient.tsx`.

**Step 2: Update state**

Replace these state lines (around lines 81-82):
```typescript
const [verdictMode, setVerdictMode] = useState<VerdictMode | null>(null)
const [breachedRuleIds, setBreachedRuleIds] = useState<string[]>([])
```

With:
```typescript
const [ruleMarks, setRuleMarks] = useState<Record<string, 'PASS' | 'DENIED'>>({})
```

**Step 3: Add useCaseTimer hook**

Add near the top of the component (after `experimentTimer`):
```typescript
import { useCaseTimer, formatCaseTime } from '../hooks/useCaseTimer'
// ...
const caseTimer = useCaseTimer()
```

Remove the old `timeSpentOnCase` state (line 76) and its tick effect (lines 130-134). Replace usage with `caseTimer.elapsedSeconds`.

**Step 4: Update handlers**

Remove `handleVerdictModeChange` and `handleRuleToggle`. Add:
```typescript
const handleRuleMark = (ruleId: string, mark: 'PASS' | 'DENIED') => {
  setRuleMarks(prev => ({ ...prev, [ruleId]: mark }))
}

const allRulesMarked = selectedDossier
  ? selectedDossier.rules.every(r => ruleMarks[r.id])
  : false
const anyDenied = selectedDossier
  ? selectedDossier.rules.some(r => ruleMarks[r.id] === 'DENIED')
  : false
const allPass = selectedDossier && allRulesMarked && !anyDenied
const canApprove = !!allPass
const canReject = !!(allRulesMarked && anyDenied)
```

**Step 5: Replace verdict UI block**

Find the verdict UI (the section with two big buttons "NO_RULES_BREACHED" / "ONE_OR_MORE_RULES_WERE_BREACHED" and the conditional checkboxes, around lines 444-488 of original file). Replace the entire block with a per-rule Pass/Denied table:

```tsx
<div className="md:col-span-2 space-y-4">
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardVerdict}</label>
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            <th className="text-left px-3 py-2">{t.dashboardRules}</th>
            <th className="text-center px-3 py-2 w-24">Pass</th>
            <th className="text-center px-3 py-2 w-24">Denied</th>
          </tr>
        </thead>
        <tbody>
          {currentRules.map((rule, idx) => (
            <tr key={rule.id} className="border-t border-slate-100">
              <td className="px-3 py-3 text-slate-700">
                <span className="font-semibold mr-2">{idx + 1}.</span>{rule.text}
              </td>
              <td className="text-center">
                <input
                  type="radio"
                  name={`rule-${rule.id}`}
                  checked={ruleMarks[rule.id] === 'PASS'}
                  onChange={() => handleRuleMark(rule.id, 'PASS')}
                  className="h-4 w-4 text-green-600 focus:ring-green-500"
                />
              </td>
              <td className="text-center">
                <input
                  type="radio"
                  name={`rule-${rule.id}`}
                  checked={ruleMarks[rule.id] === 'DENIED'}
                  onChange={() => handleRuleMark(rule.id, 'DENIED')}
                  className="h-4 w-4 text-red-600 focus:ring-red-500"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {!allRulesMarked && (
      <p className="mt-2 text-xs text-slate-500">{t.dashboardMarkAllRules || 'Mark every rule before submitting.'}</p>
    )}
  </div>
</div>
```

**Step 6: Update Approve/Reject buttons**

Replace the two buttons (lines ~512-525). Update the `disabled` props:

```tsx
<button
  onClick={() => openLikertModal('APPROVE')}
  disabled={!selectedDossier || !isTimerRunning || !canApprove || showExperimentCompleteModal}
  className="..."
>
  {t.dashboardApprove}
</button>
<button
  onClick={() => openLikertModal('REJECT')}
  disabled={!selectedDossier || !isTimerRunning || !canReject || showExperimentCompleteModal}
  className="..."
>
  {t.dashboardReject}
</button>
```

(Keep existing className strings.)

**Step 7: Add per-case time display**

In the right sidebar (where Time Remaining is shown, around lines 503-509), add below it:

```tsx
<div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100 mt-3">
  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardCaseTime || 'Case time'}</span>
  <strong className="text-3xl font-mono font-bold tracking-tighter text-slate-800">
    {formatCaseTime(caseTimer.elapsedSeconds)}
  </strong>
</div>
```

**Step 8: Wire timer to case lifecycle**

- On dossier start (`handleConfirmDossier`): call `caseTimer.reset(); caseTimer.start()`
- In `openLikertModal`: call `caseTimer.pause()` before showing modal
- On Likert confirm (success path, before next case): call `caseTimer.reset(); caseTimer.start()` for next case
- On NASA-TLX modal close (success): timer was already paused, reset for next dossier
- Replace `timeSpent: timeSpentOnCase` in `submitCaseDecision` call with `timeSpent: caseTimer.elapsedSeconds`

**Step 9: Update submitCaseDecision call**

Find the `submitCaseDecision` call (around line 241). Replace the payload from:
```typescript
verdictMode: ...,
breachedRuleIds: ...,
```

To:
```typescript
ruleMarks: selectedDossier.rules.map(r => ({ ruleId: r.id, mark: ruleMarks[r.id] })),
```

Also remove the `resolveVerdictSubmission` call inside `handleLikertConfirm`. Reset `setRuleMarks({})` after success.

**Step 10: Reset rule marks when changing dossier**

After `setIsTimerRunning(true)` in `handleConfirmDossier`, add:
```typescript
setRuleMarks({})
```

**Step 11: Verify compiles**

Run:
```bash
cd arstotzka
npx tsc --noEmit --skipLibCheck
```

**Step 12: Commit**

```bash
cd arstotzka
git add src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat(ui): replace verdict mode selector with per-rule Pass/Denied table"
```

---

### Task 7: Add i18n translations

**Files:**
- Modify: `arstotzka/src/lib/i18n.ts`

**Step 1: Add translation keys**

Find the English translations object and add:
```typescript
dashboardCaseTime: 'CASE TIME',
dashboardMarkAllRules: 'Please mark every rule (Pass or Denied) before submitting.',
dashboardRulePass: 'Pass',
dashboardRuleDenied: 'Denied',
```

For Spanish:
```typescript
dashboardCaseTime: 'TIEMPO DEL CASO',
dashboardMarkAllRules: 'Marca cada regla (Aprobada o Denegada) antes de enviar.',
dashboardRulePass: 'Aprobada',
dashboardRuleDenied: 'Denegada',
```

Also remove `leaderboardExplanation`, `leaderboardColumnFailedCases`, `leaderboardColumnPenalty`, `leaderboardColumnFinalScore` references that mention penalties, and replace with new keys:

```typescript
// English
leaderboardExplanation: 'Score is your global performance: average accuracy per second across all cases. Higher is better.',
leaderboardColumnGlobalAccuracy: 'Accuracy',
leaderboardColumnGlobalPerformance: 'Performance',
leaderboardColumnTotalTime: 'Total time',

// Spanish
leaderboardExplanation: 'El score es el rendimiento global: precisión media por segundo en todos los casos. Mayor es mejor.',
leaderboardColumnGlobalAccuracy: 'Precisión',
leaderboardColumnGlobalPerformance: 'Rendimiento',
leaderboardColumnTotalTime: 'Tiempo total',
```

**Step 2: Commit**

```bash
cd arstotzka
git add src/lib/i18n.ts
git commit -m "feat(i18n): add new score logic translation keys"
```

---

### Task 8: Update LeaderboardTable for performance metric

**Files:**
- Modify: `arstotzka/src/app/leaderboard/LeaderboardTable.tsx`

**Step 1: Update columns**

Replace the columns to:
1. Rank
2. Participant
3. Accuracy (`globalAccuracy * 100`%)
4. Total time (formatted MM:SS)
5. Performance (`globalPerformance` shown as 4-decimal float, e.g. `0.0123`)

Update the table headers using new translations. Remove failed-cases and penalty columns.

**Step 2: Verify**

Run:
```bash
cd arstotzka
npx tsc --noEmit --skipLibCheck
```

**Step 3: Commit**

```bash
cd arstotzka
git add src/app/leaderboard/LeaderboardTable.tsx
git commit -m "feat(leaderboard): switch to performance-based columns"
```

---

### Task 9: Update ResultsView (thank-you page)

**Files:**
- Modify: `arstotzka/src/app/end-questionnaire/thank-you/ResultsView.tsx`

**Step 1: Update per-dossier breakdown**

Show columns: Dossier / Cases correct / Time / Accuracy / Performance.

**Step 2: Update final score block**

Replace "base time + penalty = total" with showing `globalAccuracy` (%) and `globalPerformance` (decimal).

**Step 3: Commit**

```bash
cd arstotzka
git add src/app/end-questionnaire/thank-you/ResultsView.tsx
git commit -m "feat(results): show accuracy and performance in results view"
```

---

### Task 10: Update CSV/PDF exports

**Files:**
- Modify: `arstotzka/src/app/end-questionnaire/export.ts`
- Modify: `arstotzka/src/app/end-questionnaire/pdf.ts`
- Modify: `arstotzka/src/app/end-questionnaire/actions.ts`
- Modify: `arstotzka/src/app/dashboard/actions.ts` (NASA-TLX CSV section if it exports per-case data)

**Step 1: Add new columns to CSV**

In `export.ts`, add columns per case: `correctRulesCount`, `totalRulesCount`, `caseAccuracy`, `casePerformance`.
Add columns per dossier: `dossierAccuracy`, `dossierPerformance`.
Add globals: `globalAccuracy`, `globalPerformance`.

**Step 2: Update PDF**

In `pdf.ts`, add accuracy and performance columns to the per-dossier and per-case tables.

**Step 3: Verify both still compile**

```bash
cd arstotzka
npx tsc --noEmit --skipLibCheck
```

**Step 4: Commit**

```bash
cd arstotzka
git add src/app/end-questionnaire/ src/app/dashboard/actions.ts
git commit -m "feat(export): add accuracy and performance to CSV and PDF"
```

---

### Task 11: Manual testing

**Step 1: Run migrations and start dev**

```bash
cd arstotzka
npx prisma generate
npm run dev
```

**Step 2: Full flow test**

1. Create test participant, do baseline questionnaire
2. Start dossier, verify:
   - Per-case timer visible below "Time Remaining"
   - Per-case timer keeps running when switching browser tabs (use Visibility API test: switch tab for 10s, return → timer should have advanced ~10s)
   - Rules table shows Pass / Denied radio columns
   - Approve button disabled until all rules marked Pass
   - Reject button disabled until all rules marked AND at least one Denied
3. Submit case, verify Likert modal pauses case timer
4. Complete dossier, verify NASA-TLX modal also keeps timer paused
5. Finish all dossiers
6. Check thank-you page shows accuracy + performance
7. Check leaderboard ranks higher performance first
8. Check CSV/PDF have new columns with values

**Step 3: Verify DB persistence**

Run:
```bash
cd arstotzka
npx prisma studio
```

Inspect `DossierCaseResponse` and `DossierCaseRuleResponse` rows; verify all new columns are populated.

**Step 4: Commit any fixes**

```bash
cd arstotzka
git add -A
git commit -m "fix: address issues found during manual testing"
```
