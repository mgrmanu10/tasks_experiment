# Design: ICI Scoring, i18n, and Export

**Date:** 2026-04-29  
**Status:** Approved

## Summary

Enhance the existing Internal Control Index (ICI) section of the end questionnaire with:
1. Calculated score (28–140) stored in the database
2. Full bilingual support (EN/ES) for all 28 items and UI text
3. Prominent introductory block emphasizing sincerity
4. Score exported to CSV and PDF

## Scoring Logic

Scale: A=Rarely, B=Occasionally, C=Sometimes, D=Frequently, E=Usually

| Item type | A | B | C | D | E |
|-----------|---|---|---|---|---|
| Normal    | 1 | 2 | 3 | 4 | 5 |
| Reversed  | 5 | 4 | 3 | 2 | 1 |

**Normal items** (14): 3, 5, 7, 9, 10, 12, 13, 15, 16, 18, 20, 21, 25, 28  
**Reversed items** (14): 1, 2, 4, 6, 8, 11, 14, 17, 19, 22, 23, 24, 26, 27

Score = sum of all 28 values → range 28–140 (higher = more internal locus).

## Database Change

Add one field to `EndQuestionnaire` model in `prisma/schema.prisma`:
```prisma
internalControlScore Int
```
Run `prisma migrate dev` to apply.

## Files to Modify

| File | Change |
|------|--------|
| `prisma/schema.prisma` | +1 field `internalControlScore Int` |
| `src/app/end-questionnaire/schema.ts` | Add `INTERNAL_CONTROL_ITEMS_ES` (28 Spanish items) + Spanish `LOCUS_OPTION_LABELS_ES` |
| `src/lib/i18n.ts` | Add keys: `endLocusIntroTitle`, `endLocusIntroPurpose`, `endLocusIntroSincerity`, `endLocusOptionA/B/C/D/E` (both EN and ES) |
| `src/app/end-questionnaire/actions.ts` | Import scoring fn, calculate score, add to upsert payload, pass to exports |
| `src/app/end-questionnaire/components/EndQuestionnaireClient.tsx` | Show intro block + render items in active language |
| `src/app/end-questionnaire/export.ts` | Add `internalControlScore` to type + CSV column `End_InternalControl_Score` |
| `src/app/end-questionnaire/pdf.ts` | Add score line in Locus section of PDF |

## Constraints

- Answers always saved as letters A/B/C/D/E in DB regardless of UI language
- No new files created
- No existing DB fields removed
- Score is computed server-side in `actions.ts` before persisting
