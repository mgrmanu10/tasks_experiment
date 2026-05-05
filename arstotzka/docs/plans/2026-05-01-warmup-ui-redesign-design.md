# Warmup UI Redesign — Design Document

**Date:** 2026-05-01  
**Branch:** `score_logic`  
**Status:** Approved  

## Problem

The warmup uses the old verdict-mode UI (Approve/Reject toggles + conditional breached-rule checkboxes), while the dashboard now uses a per-rule Pass/Denied radio table. Users trained on the warmup encounter a fundamentally different decision-making interface in the real experiment.

Additionally, the warmup NASA-TLX only shows Part 1 (6 sliders), while the real experiment uses both Part 1 and Part 2 (15 pairwise comparisons). The Likert cognitive-load input is inline rather than a modal.

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Verdict input | Per-rule Pass/Denied radio table | Matches dashboard exactly |
| Likert cognitive load | Modal (same style as dashboard) | Familiarizes users with the real flow |
| NASA-TLX | Part 1 + Part 2 (full) | Same UX as real experiment, no DB persistence |
| Layout | 2-column (sidebar + main) | Keep warmup simpler than dashboard |
| Case timer | Yes, display elapsed time | Users get used to seeing it |
| Stamp animation | No | Keep warmup lightweight |
| DB persistence | None | Everything remains ephemeral React state |

## Changes

### 1. WarmupClient.tsx — Verdict UI overhaul

**Remove:** Approve/Reject toggle buttons, conditional "Breached rules" checkbox box, inline Likert number input, single Submit button.

**Replace with:**
- `ruleMarks: Record<string, 'PASS' | 'DENIED'>` state
- Per-rule radio table: `<table>` with columns Rule | Pass | Denied
- Derived decision: `allRulesMarked && !anyDenied` → only Approve enabled; `allRulesMarked && anyDenied` → only Reject enabled
- Approve/Reject buttons (same styling as dashboard) — disabled until all rules are marked
- Clicking Approve/Reject opens Likert modal

**CaseDecision type change:**
```ts
type CaseDecision = {
  caseNumber: string
  decision: 'APPROVE' | 'REJECT'
  ruleMarks: Record<string, 'PASS' | 'DENIED'>
  likert: number
}
```

### 2. Likert Modal — New component or inline in WarmupClient

When user clicks Approve or Reject (after all rules are marked):
- Pause case timer
- Open modal with: cognitive load prompt text, numeric input (0-10, digit-only filtering), Confirm button, Go back button
- Confirm → save decision, advance to next case (or trigger NASA-TLX if last case)
- Go back → resume case timer, close modal

Same visual styling as `DashboardClient.tsx` lines 675-730.

### 3. Case Timer

Import `useCaseTimer` from `dashboard/hooks/useCaseTimer.ts`.
- `caseTimer.reset()` + `caseTimer.start()` when entering a new case
- `caseTimer.pause()` when Likert modal opens
- `caseTimer.start()` when Likert modal closed via Go back
- Display: `Case time: MM:SS.ms` in the main area header or near the verdict section

### 4. NASA-TLX — Full Part 1 + Part 2

Replace `WarmupNasaTlxModal` with a new component that replicates `NasaTlxModal.tsx` from the dashboard:
- Phase 1: 6 dimension sliders (0-10) with descriptions
- Phase 2: 15 pairwise comparison buttons
- Validation: all comparisons must be answered
- Compute weights and overall score (for display only, no persistence)
- Visual styling identical to dashboard modal
- No `submitNasaTlx` call — just `onComplete()` after validation

### 5. No other changes

- Warmup page (`page.tsx`): no changes
- Warmup data (`data.ts`): no changes  
- i18n: reuse existing dashboard keys (`dashboardRulePass`, `dashboardRuleDenied`, `dashboardMarkAllRules`, `dashboardCaseTime`, `dashboardApprove`, `dashboardReject`, `dashboardConfirmDecision`, `dashboardCognitiveLoad*`, `tlx*` keys)
- No new i18n keys needed — all required keys already exist from the score_logic work
- No DB schema changes
- No server actions needed

## Files to Modify

| File | Change |
|------|--------|
| `src/app/warmup/components/WarmupClient.tsx` | Major rewrite: per-rule table, Likert modal, case timer, derived decision logic |
| `src/app/warmup/components/WarmupNasaTlxModal.tsx` | Rewrite: add Part 2 pairwise comparisons, match dashboard styling |

## Files to Create

None — all changes are in-place modifications.

## Files Unchanged

- `src/app/warmup/page.tsx`
- `src/app/warmup/data.ts`
- `src/lib/i18n.ts`
- `src/app/dashboard/components/DashboardClient.tsx`
- `src/app/dashboard/components/NasaTlxModal.tsx`
- `src/app/dashboard/hooks/useCaseTimer.ts` (imported, not modified)
