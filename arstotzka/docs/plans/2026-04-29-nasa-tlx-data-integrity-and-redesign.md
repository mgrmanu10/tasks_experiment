# NASA TLX Data Integrity Fix + Modal Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Stop NASA-TLX submissions from silently being saved as zeros, and improve the modal UX with full dimension definitions, per-dimension slider labels, an explicit Performance scale note, and clearer Phase 2 instructions.

**Architecture:** Server-side strict validation in `submitNasaTlx` throws on any invalid rating/weight (last line of defense). Client-side `Number()` + clamp on slider onChange and a pre-submit guard prevent invalid data from reaching the server in the first place. New i18n keys in both EN and ES drive all visible text; DB values remain in English numeric form, no schema change.

**Tech Stack:** Next.js 14 App Router (Server Actions), TypeScript, Prisma, custom i18n in `src/lib/i18n.ts`

---

### Task 1: Add server-side validation to `submitNasaTlx`

**Files:**
- Modify: `arstotzka/src/app/dashboard/actions.ts` (function `submitNasaTlx`, lines ~219–404)

**Step 1: Open `actions.ts` and locate `submitNasaTlx`**

Find the line `if (!authUserId) { ... throw new Error('Not authenticated') }` (around line 246-249).

**Step 2: Add the validation block immediately after the auth check**

Insert this block AFTER the `if (!authUserId) { throw new Error('Not authenticated') }` check, BEFORE the `try { ... }` block that contains the `prisma.nasaTlxSubmission.upsert`:

```ts
  // ---- INPUT VALIDATION (data integrity guarantee) ---- //
  const RATING_KEYS = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration'] as const

  for (const k of RATING_KEYS) {
    const r = data.ratings[k]
    if (!Number.isFinite(r) || r < 0 || r > 10) {
      console.error('[submitNasaTlx] invalid rating', { key: k, value: r, ratings: data.ratings })
      throw new Error(`Invalid NASA-TLX rating for "${k}": ${r}`)
    }
    const w = data.weights[k]
    if (!Number.isInteger(w) || w < 0 || w > 5) {
      console.error('[submitNasaTlx] invalid weight', { key: k, value: w, weights: data.weights })
      throw new Error(`Invalid NASA-TLX weight for "${k}": ${w}`)
    }
  }

  const weightSum = Object.values(data.weights).reduce((a, b) => a + b, 0)
  if (weightSum !== 15) {
    console.error('[submitNasaTlx] weights do not sum to 15', { weights: data.weights, weightSum })
    throw new Error(`NASA-TLX weights must sum to 15, got ${weightSum}`)
  }

  if (!Number.isFinite(data.overallScore) || data.overallScore < 0 || data.overallScore > 100) {
    console.error('[submitNasaTlx] invalid overallScore', { overallScore: data.overallScore })
    throw new Error(`Invalid NASA-TLX overallScore: ${data.overallScore}`)
  }
```

**Step 3: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 4: Commit**

```bash
git add arstotzka/src/app/dashboard/actions.ts
git commit -m "feat(tlx): add strict server-side validation to prevent silent zero saves"
```

---

### Task 2: Add new i18n keys for TLX (English block)

**Files:**
- Modify: `arstotzka/src/lib/i18n.ts`

**Step 1: Locate the `en` block, find `tlxFrustrationDesc`**

Find the line in `TRANSLATIONS.en`:
```ts
tlxFrustrationDesc: 'How insecure, discouraged, irritated, stressed, and annoyed were you?',
```

**Step 2: Replace the 6 description values with longer NASA-TLX text**

Inside `TRANSLATIONS.en`, REPLACE the existing six description lines:
```ts
tlxMentalDesc: 'How much mental and perceptual activity was required?',
tlxPhysicalDesc: 'How much physical activity was required?',
tlxTemporalDesc: 'How much time pressure did you feel?',
tlxPerformanceDesc: 'How successful do you think you were in accomplishing the goals?',
tlxEffortDesc: 'How hard did you have to work to accomplish your level of performance?',
tlxFrustrationDesc: 'How insecure, discouraged, irritated, stressed, and annoyed were you?',
```

WITH:
```ts
tlxMentalDesc: 'How much mental and perceptual activity was required (e.g., thinking, deciding, calculating, remembering, looking, searching)? Was the task easy or demanding, simple or complex?',
tlxPhysicalDesc: 'How much physical activity was required (e.g., clicking, moving the mouse, typing)? Was the task easy or strenuous?',
tlxTemporalDesc: 'How much time pressure did you feel due to the rate or pace at which the tasks or task elements occurred? Was the pace slow and leisurely or rapid and frantic?',
tlxPerformanceDesc: 'How successful do you think you were in accomplishing the goals of the task? How satisfied are you with your performance?',
tlxEffortDesc: 'How hard did you have to work (mentally and physically) to accomplish your level of performance?',
tlxFrustrationDesc: 'How insecure, discouraged, irritated, stressed, and annoyed did you feel during the task versus secure, gratified, content, relaxed, and complacent?',
```

**Step 3: Replace `tlxPart2Body` value (EN)**

Find:
```ts
tlxPart2Body: 'Click on the factor that represents the more important contributor to workload for the task you just evaluated.',
```

Replace with:
```ts
tlxPart2Body: 'Below are 15 pairs of factors. For each pair, select the factor that you consider represented the most important source of workload during the task you just performed. This helps us weight which aspects affected you most.',
```

**Step 4: Add new keys after `tlxFrustrationDesc` (EN)**

Right AFTER the new `tlxFrustrationDesc` line (still inside `TRANSLATIONS.en`), add:
```ts
tlxPerformanceLow: 'Perfect / Total Success',
tlxPerformanceHigh: 'Failure',
tlxPerformanceNote: 'Note: 0 = Perfect/Success, 10 = Failure. The scale is inverted.',
tlxValidationRatings: 'Some ratings are invalid. Please check all sliders and try again.',
```

**Step 5: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors. (Spanish keys must mirror these — done in Task 3, so a temporary mismatch is OK only if you skip TS check; otherwise complete Task 3 first and commit together. To be safe, complete Task 3 before running tsc.)

**Step 6: Skip commit — combine with Task 3**

Do NOT commit yet. Spanish counterparts must be added in the same commit so both languages always have the same key set.

---

### Task 3: Add new i18n keys for TLX (Spanish block)

**Files:**
- Modify: `arstotzka/src/lib/i18n.ts`

**Step 1: Locate the `es` block, find `tlxFrustrationDesc`**

Find the line in `TRANSLATIONS.es`:
```ts
tlxFrustrationDesc: '¿Cuán inseguro, desanimado, irritado, estresado y molesto estuvo?',
```

**Step 2: Replace the 6 description values (ES)**

Inside `TRANSLATIONS.es`, REPLACE the six description lines with:
```ts
tlxMentalDesc: '¿Cuánta actividad mental y perceptiva fue necesaria (ej. pensar, decidir, calcular, recordar, mirar, buscar)? ¿La tarea fue fácil o exigente, simple o compleja?',
tlxPhysicalDesc: '¿Cuánta actividad física fue necesaria (ej. hacer clics, mover el ratón, teclear)? ¿La tarea fue fácil o extenuante?',
tlxTemporalDesc: '¿Cuánta presión de tiempo sentiste debido al ritmo o paso al que ocurrieron las tareas o elementos de la tarea? ¿El ritmo fue lento y pausado o rápido y frenético?',
tlxPerformanceDesc: '¿Qué tan exitoso crees que fuiste al lograr las metas de la tarea? ¿Qué tan satisfecho estás con tu rendimiento?',
tlxEffortDesc: '¿Qué tan duro tuviste que trabajar (tanto mental como físicamente) para alcanzar tu nivel de rendimiento?',
tlxFrustrationDesc: '¿Qué tan inseguro, desanimado, irritado, estresado y molesto te sentiste durante la tarea en comparación con sentirte seguro, gratificado, contento, relajado y complacido?',
```

**Step 3: Replace `tlxPart2Body` value (ES)**

Find:
```ts
tlxPart2Body: 'Haga clic en el factor que represente el contribuyente más importante a la carga de trabajo para la tarea que acaba de evaluar.',
```

Replace with:
```ts
tlxPart2Body: 'A continuación se te presentan 15 pares de factores. Para cada par, selecciona el factor que consideres que representó la fuente más importante de carga de trabajo durante la tarea que acabas de realizar. Esto nos ayuda a ponderar qué aspectos te afectaron más.',
```

**Step 4: Add new keys after `tlxFrustrationDesc` (ES)**

Right AFTER the new `tlxFrustrationDesc` line in `TRANSLATIONS.es`, add:
```ts
tlxPerformanceLow: 'Perfecto / Éxito total',
tlxPerformanceHigh: 'Fracaso',
tlxPerformanceNote: 'Nota: 0 = Perfecto/Éxito, 10 = Fracaso. La escala está invertida.',
tlxValidationRatings: 'Algunas valoraciones no son válidas. Por favor revisa todos los sliders e inténtalo de nuevo.',
```

**Step 5: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors. The `TranslationKey` type is derived from `TRANSLATIONS.en` keys; both blocks must have the same shape.

**Step 6: Commit Tasks 2 + 3 together**

```bash
git add arstotzka/src/lib/i18n.ts
git commit -m "feat(tlx): expand dimension descriptions and add per-dimension scale labels (en + es)"
```

---

### Task 4: Update slider `onChange` to use `Number()` + clamp

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/NasaTlxModal.tsx`

**Step 1: Locate the slider input**

Find the `<input type="range">` block (around line 158–168), specifically:
```tsx
<input 
  type="range" 
  min="0" 
  max="10" 
  step="1"
  value={ratings[dim.id]} 
  onChange={(e) => handleRatingChange(dim.id, parseInt(e.target.value))}
  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
/>
```

**Step 2: Replace `onChange` with the safe normalized version**

Replace the `onChange` line with:
```tsx
onChange={(e) => {
  const raw = Number(e.target.value)
  const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(10, Math.round(raw))) : 5
  handleRatingChange(dim.id, clamped)
}}
```

**Step 3: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 4: Commit**

```bash
git add arstotzka/src/app/dashboard/components/NasaTlxModal.tsx
git commit -m "fix(tlx): normalize and clamp slider input to prevent NaN reaching server"
```

---

### Task 5: Refactor `handleSubmit` calculation block + add pre-submit validation

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/NasaTlxModal.tsx`

**Step 1: Locate `handleSubmit`**

Find the function `handleSubmit = async () => { ... }` (around line 75–155).

**Step 2: Add a top-level `RATING_KEYS` constant in the component file**

At the top of the file, BEFORE the `DIMENSIONS` constant declaration, add:
```ts
const RATING_KEYS = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration'] as const
```

(Note: `DimensionKey` already covers these; this constant is for iteration.)

**Step 3: Replace the body of `handleSubmit` (calculation portion)**

Find the existing block (everything from `// 1. Validar...` down to `const overallWorkloadScore = totalScore / 15`). Currently:

```tsx
  const handleSubmit = async () => {
    // 1. Validar que se han contestado todas las comparaciones
    const allAnswered = PAIRWISE_COMPARISONS.every((_, i) => comparisons[i])
    if (!allAnswered) {
      alert(t.tlxAlertAll)
      return
    }

    setIsSubmitting(true)

    // 2. Calcular Pesos (Weights)
    const weights: Record<DimensionKey, number> = {
      mental: 0, physical: 0, temporal: 0, performance: 0, effort: 0, frustration: 0
    }
    
    Object.values(comparisons).forEach((winner) => {
      if (winner) weights[winner] += 1
    })

    // 3. Calcular overallWorkloadScore (Rango 0 - 100)
    let totalScore = 0
    Object.keys(ratings).forEach((k) => {
      const dim = k as DimensionKey
      const rawRating0to100 = ratings[dim] * 10
      const weightedScore = rawRating0to100 * weights[dim]
      totalScore += weightedScore
    })
    
    const overallWorkloadScore = totalScore / 15
```

REPLACE with:
```tsx
  const handleSubmit = async () => {
    // 1. Validate all pairwise comparisons answered
    const allAnswered = PAIRWISE_COMPARISONS.every((_, i) => comparisons[i])
    if (!allAnswered) {
      alert(t.tlxAlertAll)
      return
    }

    // 2. Validate all ratings are finite numbers in [0, 10]
    const allRatingsValid = RATING_KEYS.every(k =>
      Number.isFinite(ratings[k]) && ratings[k] >= 0 && ratings[k] <= 10
    )
    if (!allRatingsValid) {
      console.error('[NasaTlxModal] invalid ratings detected before submit', ratings)
      alert(t.tlxValidationRatings)
      return
    }

    setIsSubmitting(true)

    // 3. Compute weights (each in [0, 5], sum must be 15)
    const weights: Record<DimensionKey, number> = {
      mental: 0, physical: 0, temporal: 0, performance: 0, effort: 0, frustration: 0,
    }
    Object.values(comparisons).forEach((winner) => {
      if (winner) weights[winner] += 1
    })

    // 4. Compute Overall Workload Score (0–100)
    //    formula: Σ(rating_0_100 × weight) / 15
    const ratingsTo100: Record<DimensionKey, number> = {
      mental: ratings.mental * 10,
      physical: ratings.physical * 10,
      temporal: ratings.temporal * 10,
      performance: ratings.performance * 10,
      effort: ratings.effort * 10,
      frustration: ratings.frustration * 10,
    }
    const totalWeighted = RATING_KEYS.reduce(
      (sum, k) => sum + ratingsTo100[k] * weights[k],
      0
    )
    const overallWorkloadScore = totalWeighted / 15
```

**Step 4: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 5: Commit**

```bash
git add arstotzka/src/app/dashboard/components/NasaTlxModal.tsx
git commit -m "refactor(tlx): pre-submit ratings validation and clearer overall score calculation"
```

---

### Task 6: Per-dimension slider end labels + Performance note

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/NasaTlxModal.tsx`

**Step 1: Locate the dimension card (Phase 1 rendering)**

Find the JSX block (around line 178–199) that renders each dimension card with the slider and Low/High labels:

```tsx
{DIMENSIONS.map(dim => (
  <div key={dim.id} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
    <div className="flex justify-between items-baseline mb-2">
      <label className="font-semibold text-slate-800">{t[dim.labelKey]}</label>
      <span className="font-mono bg-white px-2 py-1 rounded border border-slate-200 text-sm font-bold text-blue-700">
        {ratings[dim.id]}
      </span>
    </div>
    <p className="text-xs text-slate-500 mb-4">{t[dim.descKey]}</p>
    
    <div className="flex items-center gap-4">
      <span className="text-xs font-medium text-slate-400 uppercase">{t.tlxLow}</span>
      <input ... />
      <span className="text-xs font-medium text-slate-400 uppercase">{t.tlxHigh}</span>
    </div>
  </div>
))}
```

**Step 2: Replace the dimension card with per-dimension labels and Performance note**

Replace the entire `{DIMENSIONS.map(...)}` block with:

```tsx
{DIMENSIONS.map(dim => {
  const isPerformance = dim.id === 'performance'
  const lowLabel = isPerformance ? t.tlxPerformanceLow : t.tlxLow
  const highLabel = isPerformance ? t.tlxPerformanceHigh : t.tlxHigh
  return (
    <div key={dim.id} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
      <div className="flex justify-between items-baseline mb-2">
        <label className="font-semibold text-slate-800">{t[dim.labelKey]}</label>
        <span className="font-mono bg-white px-2 py-1 rounded border border-slate-200 text-sm font-bold text-blue-700">
          {ratings[dim.id]}
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-2">{t[dim.descKey]}</p>
      {isPerformance && (
        <p className="text-xs italic font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mb-4">
          {t.tlxPerformanceNote}
        </p>
      )}
      {!isPerformance && <div className="mb-2" />}

      <div className="flex items-center gap-4">
        <span className="text-xs font-medium text-slate-400 uppercase">{lowLabel}</span>
        <input
          type="range"
          min="0"
          max="10"
          step="1"
          value={ratings[dim.id]}
          onChange={(e) => {
            const raw = Number(e.target.value)
            const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(10, Math.round(raw))) : 5
            handleRatingChange(dim.id, clamped)
          }}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
        <span className="text-xs font-medium text-slate-400 uppercase">{highLabel}</span>
      </div>
    </div>
  )
})}
```

(Note: this consolidates Task 4's onChange refactor into the same JSX. If Task 4's commit already shipped, simply preserve the safe `onChange` here.)

**Step 2 alt: Type the `t` proxy correctly for new keys**

The new keys `tlxPerformanceLow`, `tlxPerformanceHigh`, `tlxPerformanceNote`, `tlxValidationRatings` should now exist in `TranslationKey` (added in Tasks 2-3). If TS complains about `t.tlxPerformanceLow`, re-verify those tasks committed correctly.

**Step 3: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 4: Commit**

```bash
git add arstotzka/src/app/dashboard/components/NasaTlxModal.tsx
git commit -m "feat(tlx): per-dimension slider end labels and Performance scale note"
```

---

### Task 7: End-to-end verification

**Step 1: Start dev server**

Run from `arstotzka/`:
```bash
npm run dev
```

**Step 2: Manual happy path (English)**

1. Log in, complete a baseline questionnaire if not done
2. Start a dossier, complete every case, trigger NASA-TLX modal
3. Phase 1: set sliders to 7, 3, 5, 2, 8, 4 (mental, physical, temporal, performance, effort, frustration). Verify Performance shows "Perfect / Total Success" on the left and "Failure" on the right, with the amber "Note" box visible.
4. Phase 2: answer all 15 comparisons. Verify the new long Phase 2 instruction text is visible.
5. Submit.
6. Open Prisma Studio (`npx prisma studio` from `arstotzka/`) and verify the new `NasaTlxSubmission` row has:
   - `mentalDemand = 70`, `physicalDemand = 30`, `temporalDemand = 50`, `performance = 20`, `effort = 80`, `frustration = 40`
   - sum of all weights = 15
   - `overallWorkloadScore` between 0 and 100, computed correctly

**Step 3: Manual happy path (Spanish)**

Set the language cookie to `es` (devtools → Application → Cookies → `arstotzka_lang=es`), reload, and repeat the flow with another dossier. Verify all visible text is Spanish; DB values remain numeric (no language difference).

**Step 4: Bug-fix verification (force invalid input)**

In `NasaTlxModal.tsx`, temporarily inject a bad value just before `submitNasaTlx` is called:
```ts
const response = await submitNasaTlx({
  taskId, taskType, taskName,
  ratings: { ...ratings, mental: NaN }, // FORCE BAD VALUE
  weights, overallScore: overallWorkloadScore
})
```

Trigger a TLX submit. Expected: the server throws, the alert shows "Invalid NASA-TLX rating for "mental": null" (because NaN serializes to null), and **no DB row is created/updated**. Confirm in Prisma Studio.

Revert the temporary change and re-verify the happy path still works.

**Step 5: TypeScript final check**

```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 6: Final commit if needed**

If any tweaks were made during verification, commit them; otherwise this task ends with no commit.
