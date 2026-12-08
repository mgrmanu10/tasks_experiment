# Database Schema Reference

> **File:** `arstotzka/prisma/schema.prisma`
> **Database:** SQLite (`arstotzka/prisma/dev.db`)
> **ORM:** Prisma 5.21.1

Quick reference of every table, every column, and how they relate. Generated 2026-04-28.

⭐ = where experiment "answer + scoring" data concentrates
🆕 = added by the scoring system implementation (2026-04-28)

---

## 1. `User` — participants

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `username` | `String` unique | e.g. `participant-013` |
| `language` | `String` | UI language of the participant, default `en` |
| `version` | `String` | Counterbalancing version, `A` or `B` (ADR 0003). Set at signup alternating by order of signup, never changed. Default `A` for rows created before the field existed, which all had the fixed assignment |
| `createdAt` | `DateTime` | auto |
| `experimentTotalTimeMs` | `Int?` | total experiment time, ms |
| `experimentFinishedAt` | `DateTime?` | timestamp when experiment was completed |

**Relations:** `baselineQuestionnaire` (1:1), `endQuestionnaire` (1:1), `sessions[]`, `decisions[]`, `nasaTlx[]`.

**Auth:** passwordless. The cookie `auth_user_id` carries the user id; new usernames auto-register.

---

## 2. `Dossier` — tasks/dossiers

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `name` | `String` unique | dossier name |
| `description` | `String?` | optional description |
| `rules` | `String` | **JSON-stringified** array of `{id, text}` |
| `orderIndex` | `Int` | display order |
| `timeLimit` | `Int` | seconds, default 180 |

**Relations:** `cases[]`, `sessions[]`, `nasaTlx[]`.

---

## 3. `DossierCase` — individual cases (ground truth)

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `dossierId` | `String` | FK → `Dossier` |
| `orderIndex` | `Int` | order within the dossier |
| `caseNumber` | `String` | e.g. `"1.1"` |
| `visibleData` | `String` | **JSON-stringified** array of `{label, value, fullWidth?}` |
| `correctDecision` | `String` | `"APPROVE"` or `"REJECT"` ← ground truth |
| `failedRule` | `String?` | violated rules, format `"rule_2, rule_4"` (comma-joined) |

**Relations:** `decisions[]`, `attachments[]`.

---

## 4. `Attachment` — files (PDFs) per case

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `caseId` | `String` | FK → `DossierCase` |
| `label` | `String` | display label |
| `fileName` | `String` | original filename |
| `filePath` | `String` | path on disk |
| `fileType` | `String` | mime/extension |

---

## 5. `TaskSession` — a user's session on a dossier

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `userId` | `String` | FK → `User` |
| `taskType` | `String` | currently always `"DOSSIER"` |
| `taskId` | `String` | normally = `dossierId` |
| `dossierId` | `String?` | optional FK → `Dossier` |
| `currentCaseIndex` | `Int` | progress, default 0 |
| `remainingTime` | `Int` | dossier countdown, seconds |
| **`elapsedTime`** | `Int` | **total time in this dossier, seconds** |
| `status` | `String` | `"IN_PROGRESS"` / `"COMPLETED"` / `"INTERRUPTED"` |
| `startedAt` | `DateTime` | auto |
| `lastUpdatedAt` | `DateTime` | auto-updated |

**Unique:** `(userId, taskType, taskId)` — one session per user × dossier.

---

## 6. ⭐ `DossierCaseResponse` — user response per case

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `userId` | `String` | FK → `User` |
| `caseId` | `String` | FK → `DossierCase` |
| `decision` | `String` | `"APPROVE"` or `"REJECT"` |
| `verdictMode` | `String?` | `"NO_RULES_BREACHED"` or `"ONE_OR_MORE_RULES_WERE_BREACHED"` |
| **`timeSpent`** | `Int` | **seconds spent on this case** |
| `likert_scale_case_10` | `Int?` | self-reported mental effort on the 9-point scale of Paas (1992), 1–9. The name comes from the 0–10 scale it replaced (#63) |
| `interruptionFlag` | `Boolean` | default false (currently unused) |
| `createdAt` | `DateTime` | auto |
| 🆕 **`decisionCorrect`** | `Boolean` | does verdict match `correctDecision`? |
| 🆕 **`rulesCorrect`** | `Boolean` | does rule set match `failedRule` exactly? |
| 🆕 **`isCorrect`** | `Boolean` | `decisionCorrect && rulesCorrect` (denormalised) |

**Unique:** `(userId, caseId)` — one response per user × case.

---

## 7. `DossierCaseResponseBreachedRule` — rules user marked

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `responseId` | `String` | FK → `DossierCaseResponse` |
| `ruleId` | `String` | e.g. `"rule_2"` |

**Unique:** `(responseId, ruleId)`.

---

## 8. `NasaTlxSubmission` — subjective workload

One row per user × task (dossier or future "Report task").

| Field | Type | Notes |
|---|---|---|
| `id` | `String` (cuid) | Primary key |
| `userId`, `taskType`, `taskId`, `dossierId?` | | identification (same pattern as `TaskSession`) |
| `mentalDemand`, `physicalDemand`, `temporalDemand`, `performance`, `effort`, `frustration` | `Int` | ratings 0–100 |
| `mentalWeight` … `frustrationWeight` (×6) | `Int` | weights 0–5 |
| `overallWorkloadScore` | `Float` | weighted sum / 15 |
| `createdAt` | `DateTime` | auto |

**Unique:** `(userId, taskType, taskId)`.

---

## 9. `BaselineQuestionnaire` — pre-experiment

One row per user (1:1).

| Field | Type | Notes |
|---|---|---|
| `userId` (unique) | `String` | FK → `User` |
| `age` | `Int` | |
| `gender`, `study`, `work`, `computerUse`, `dominantHand`, `wearGlasses`, `drowsiness`, `hunger` | `String` | |
| `timeSinceSmoke`, `timeSinceCaffeine`, `timeSinceAlcohol`, `timeSinceActivity`, `timeSinceStress` | `String` | |
| `heartDisease`, `heartMedicine` | `String` | |
| `createdAt` | `DateTime` | auto |

---

## 10. `EndQuestionnaire` — post-experiment

One row per user (1:1).

| Field | Type | Notes |
|---|---|---|
| `userId` (unique) | `String` | FK → `User` |
| `date`, `time`, `participantNumber` | `String` | duplicates info already in `User` / `createdAt` |
| `expertiseFrequency`, `learningImprovement`, `taskDelegatedPreference`, `stressfulFeature` | `String` | |
| `willingnessRepetitiveTasks`, `willingnessDifferentTasks`, `stressSelfFeeling` | `Int` | |
| `internalControl1` … `internalControl28` (×28) | `String` | locus of control scale |
| `comments` | `String?` | free-form text (last field of the form) |
| `createdAt` | `DateTime` | auto |

---

## Relationship overview

```
User ──┬──< TaskSession ──> Dossier
       ├──< DossierCaseResponse ──> DossierCase ──< Attachment
       │      └──< DossierCaseResponseBreachedRule
       ├──< NasaTlxSubmission ──> Dossier (optional)
       ├──── BaselineQuestionnaire (1:1)
       └──── EndQuestionnaire (1:1)

Dossier ──< DossierCase
```

---

## Time-tracking summary

| Granularity | Field | Table |
|---|---|---|
| Per case | `timeSpent` (s) | `DossierCaseResponse` |
| Per lap of a case | `sessionTimeMs` (ms); their sum is the time of the case | `CaseTimeLap` |
| Per dossier | `elapsedTime` (s) | `TaskSession` |
| Whole experiment | `experimentTotalTimeMs` (ms) | `User` |

---

## Scoring computation (not persisted)

These are computed on the fly by `arstotzka/src/lib/scoring.ts`, per dossier and, for the
totals, over the experimental dossiers only (the warm-up is practice). The correct rules
and the time are kept apart, never combined into one score (ADR 0005):

- `correctRules` / `totalRules` — Σ `DossierCaseResponse.correctRulesCount` / Σ `totalRulesCount` of the answered cases
- `timeMs` — Σ `CaseTimeLap.sessionTimeMs` of the cases: the time on the cases, as `TimeSpent_Ms` of the export
- `globalAccuracy` — `totalCorrectRules / totalRules`
- Leaderboard rank — most `totalCorrectRules` first; ties by less `totalTimeMs`, then by earlier `experimentFinishedAt`
