# Scoring System Design

**Date:** 2026-04-28
**Status:** Approved, ready for implementation plan
**Scope:** Per-dossier performance display + global leaderboard

---

## Goal

Add two complementary scoring views to the experiment:

1. **Per-dossier breakdown**: each participant sees, at the end of the experiment, how many cases they got right and the time spent on each dossier.
2. **Global leaderboard**: a public ranking comparing participants by total time + a fixed penalty per failed case. Accessible from the welcome screen.

The experiment must remain single-blind during execution: participants see no correctness information until they have completed both the dossiers and the end-questionnaire (preserves locus-of-control validity).

---

## Decisions taken during brainstorming

| # | Decision | Choice |
|---|---|---|
| 1 | Granularity of "correct" | **Per case** (a dossier with 4 cases gives 4 independent correctness booleans) |
| 2 | What counts as a correct case | **Verdict + exact rule set** (APPROVE/REJECT must match AND set of breached rules must equal `failedRule` set) |
| 3 | When results are shown to participant | **Only at the end**, after the end-questionnaire |
| 4 | Time base for leaderboard | **Sum of `TaskSession.elapsedTime`** across all completed dossier sessions |
| 5 | Penalty model | **60 seconds per failed case**, hardcoded |
| 6 | Who appears in leaderboard | Only users who **completed** the experiment (`experimentFinishedAt != null` AND every dossier has a `COMPLETED` session) |
| 7 | Identification | **Full username** (`participant-013`); current user's row highlighted if eligible |
| 8 | Where the final results screen lives | **Replaces the current `/end-questionnaire/thank-you`** (so it's reached after locus-of-control questionnaire, not before) |

---

## Architecture

### Data model changes — `prisma/schema.prisma`

Three new fields on `DossierCaseResponse` (all additive, all default `false` for safe migration):

```prisma
model DossierCaseResponse {
  // existing fields unchanged...
  decisionCorrect Boolean @default(false)  // verdict matches correctDecision
  rulesCorrect    Boolean @default(false)  // breached rules set matches exactly
  isCorrect       Boolean @default(false)  // decisionCorrect && rulesCorrect
}
```

**Why three booleans, not one:** keeping `decisionCorrect` and `rulesCorrect` separately is essentially free in storage and lets us answer richer analytics questions later without re-parsing CSVs (e.g. "what fraction of participants got the verdict right but mis-identified which rule was broken?"). `isCorrect` is denormalised for fast aggregation in the leaderboard query.

### Correctness evaluator — `src/app/dashboard/verdict.ts`

New pure helper, fully unit-tested:

```ts
export function evaluateCaseCorrectness(args: {
  userDecision: "APPROVE" | "REJECT";
  userBreachedRuleIds: string[];
  correctDecision: "APPROVE" | "REJECT";
  failedRule: string | null;
}): {
  decisionCorrect: boolean;
  rulesCorrect: boolean;
  isCorrect: boolean;
};
```

**Algorithm:**

1. `correctSet` = `failedRule ? failedRule.split(/,\s*/).filter(Boolean) : []` → `Set<string>` (empty when APPROVE).
2. `userSet` = `new Set(userBreachedRuleIds)` (empty when `verdictMode = NO_RULES_BREACHED`).
3. `decisionCorrect` = `userDecision === correctDecision`.
4. `rulesCorrect` = `correctSet.size === userSet.size` AND every member of `correctSet` is in `userSet`.
5. `isCorrect` = `decisionCorrect && rulesCorrect`.

**Edge cases covered by tests:**

- APPROVE correct, no rules selected → `isCorrect = true`.
- APPROVE correct, but user marked rules → `decisionCorrect = true, rulesCorrect = false, isCorrect = false`.
- REJECT with one failed rule, user marks exactly that one → `isCorrect = true`.
- REJECT with one failed rule, user marks a different one → `decisionCorrect = true, rulesCorrect = false`.
- REJECT with two failed rules, user marks only one (subset) → `rulesCorrect = false`.
- REJECT with two failed rules, user marks both + an extra (superset) → `rulesCorrect = false`.
- Correct verdict was REJECT, user chose APPROVE → `decisionCorrect = false`.
- `failedRule = "rule_2, rule_4"` (with space) parses to `{rule_2, rule_4}`.
- `failedRule = ""` or `null` → empty set.

### Where correctness is computed — `src/app/dashboard/actions.ts:109-165`

In `submitCaseDecision`, before the upsert, fetch the case ground truth and compute:

```ts
const caseGroundTruth = await tx.dossierCase.findUniqueOrThrow({
  where: { id: caseId },
  select: { correctDecision: true, failedRule: true },
});
const correctness = evaluateCaseCorrectness({
  userDecision: decision,
  userBreachedRuleIds: breachedRuleIds,
  correctDecision: caseGroundTruth.correctDecision,
  failedRule: caseGroundTruth.failedRule,
});
```

Then write the three booleans alongside the existing fields in the upsert payload.

**Single source of truth:** correctness is calculated once, at submit time, and stored. The leaderboard never recomputes it. This makes the failure-penalty constant trivially adjustable — only the aggregation step needs to change.

### Scoring helper — `src/lib/scoring.ts` (new module)

```ts
export const FAILURE_PENALTY_SECONDS = 60;

export type DossierBreakdown = {
  dossierId: string;
  dossierName: string;
  orderIndex: number;
  correctCases: number;
  totalCases: number;
  timeSeconds: number;        // TaskSession.elapsedTime for this dossier
};

export type UserScore = {
  userId: string;
  username: string;
  experimentFinishedAt: Date;
  baseTimeSeconds: number;       // Σ TaskSession.elapsedTime over COMPLETED dossier sessions
  failedCases: number;            // count of DossierCaseResponse.isCorrect = false
  penaltySeconds: number;         // failedCases * FAILURE_PENALTY_SECONDS
  finalScoreSeconds: number;      // baseTime + penalty
  perDossier: DossierBreakdown[];
};

export async function computeUserScore(userId: string): Promise<UserScore>;
export async function computeLeaderboard(): Promise<UserScore[]>;
```

**Eligibility filter** for `computeLeaderboard`:

A user appears iff:
- `user.experimentFinishedAt IS NOT NULL`, AND
- For every `Dossier` in the system there exists a `TaskSession` with `userId, taskType = "DOSSIER", taskId = dossierId, status = "COMPLETED"`.

**Sort order:** `finalScoreSeconds` ASC; ties broken by `experimentFinishedAt` ASC (whoever finished earlier in wall-clock wins).

### Backfill script — `prisma/scripts/backfill-correctness.ts`

One-shot script run after the migration. Iterates every existing `DossierCaseResponse`, joins to `DossierCase`, computes the three booleans with `evaluateCaseCorrectness`, and writes them. Idempotent (re-running yields identical results). Without this, participants who completed the experiment before the migration appear in the leaderboard with zero failed cases (which would be wrong) — running the backfill makes their data consistent.

---

## UI changes

### A. Welcome screen — `src/app/page.tsx`

Add a discreet button below the participant-ID form: **"View leaderboard"** / **"Ver clasificación"**. Links to `/leaderboard`. No auth required.

### B. Leaderboard page — `src/app/leaderboard/page.tsx` (new)

Server component fetching `computeLeaderboard()`. Renders:

- Header with explanation: *"Score = total time on dossiers + 60 seconds per failed case. Only participants who completed the experiment appear here."*
- Table:

  | # | Participant | Dossier time | Failed cases | Penalty | **Final score** |
  |---|---|---|---|---|---|

- If a `auth_user_id` cookie is present and corresponds to a row in the table, that row is highlighted and scrolled into view on mount.
- "Back" button → `/`.

### C. Final results screen — replaces `src/app/end-questionnaire/thank-you/page.tsx`

After end-questionnaire submission the user lands here. The page:

1. Existing thank-you copy.
2. Per-dossier breakdown table (data from `computeUserScore(currentUserId)`):

   | Dossier | Cases correct | Time | Status |
   |---|---|---|---|
   | Dossier 1 | 3/4 | 2:15 | ✗ |
   | Dossier 2 | 4/4 | 3:01 | ✓ |

   "Status" is ✓ only if all cases in that dossier were correct.
3. Final score block: *"Base time 12:34 + penalty 1:00 = **13:34**. Position #N in leaderboard."*
4. Button: **"View full leaderboard"** → `/leaderboard`.
5. Existing logout button.

### D. i18n — `src/lib/i18n.ts`

All new strings (button labels, table headers, status terms) added to both EN and ES dictionaries to keep parity with the bilingual welcome design.

---

## Routing summary

| Route | New / changed | Auth |
|---|---|---|
| `/` | Adds leaderboard button | None (existing) |
| `/leaderboard` | **New** | None (public) |
| `/end-questionnaire/thank-you` | Page body replaced with results screen | Existing (auth required) |

No API routes added.

---

## Risks & confirmations

1. **`failedRule` parsing**: stored as `"rule_2, rule_4"` (comma-space). Regex `/,\s*/` covers it; explicit tests for both `","` and `", "` separators.
2. **Tie-breaking** in leaderboard: deterministic via `experimentFinishedAt`.
3. **Public leaderboard**: usernames like `participant-013` are already anonymised — confirmed acceptable.
4. **Penalty constant**: hardcoded to `60` in `src/lib/scoring.ts` per user decision; changing it later is a one-line edit because correctness booleans are stored, not the penalty itself.
5. **Backfill timing**: must run before any participant accesses the new leaderboard, otherwise pre-existing finishers appear with artificially zero failed cases.

---

## Out of scope

- Showing correctness during the experiment (deliberate, preserves single-blind design).
- Scoring participants based on partial-credit rule matching (decided against — strict equality only).
- Per-case time as a leaderboard component (only per-dossier `elapsedTime` used).
- Auth on the leaderboard page (deliberately public).
- Scoring for the future "Report task" mode (not yet implemented; this design is dossier-scoped).

---

## Next step

Invoke the **writing-plans** skill to turn this design into a phased TDD implementation plan with explicit checkpoints.
