# NASA TLX — Data Integrity Fix + Modal Redesign — Design

**Goal:** Eliminate the silent "all zeros saved to DB" bug for NASA TLX submissions, and improve the modal UX with full dimension definitions, end-of-slider labels, a clear Phase 2 intro, and explicit Performance scale note.

**Out of scope:** Cleaning up existing TLX records that already have zeros (manual DB fix or separate migration). This design only prevents new bad data.

---

## Part A — Data Integrity Fix

### Root cause (confirmed)

The chain `parseInt → NaN → JSON.stringify → null → null * 10 → 0` lets invalid client input silently land in DB as zeros. Confirmed empirically:
```
JSON.stringify({mental: NaN}) → {"mental":null}
null * 10 → 0
```

### Server-side validation (`src/app/dashboard/actions.ts`)

Inside `submitNasaTlx`, before the `upsert`, validate every rating and weight. Throw a descriptive `Error` if anything is invalid. This is the **last line of defense** and guarantees no zeros reach the DB silently.

```ts
const RATING_KEYS = ['mental','physical','temporal','performance','effort','frustration'] as const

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
```

Also validate `overallScore` is finite and within [0, 100]:
```ts
if (!Number.isFinite(data.overallScore) || data.overallScore < 0 || data.overallScore > 100) {
  console.error('[submitNasaTlx] invalid overallScore', { overallScore: data.overallScore })
  throw new Error(`Invalid NASA-TLX overallScore: ${data.overallScore}`)
}
```

### Client-side guard (`NasaTlxModal.tsx`)

1. **Slider onChange normalization** — replace `parseInt` with `Number`, clamp into [0, 10], round to integer, fall back to a safe value if the input is somehow `NaN`:

```tsx
onChange={(e) => {
  const raw = Number(e.target.value)
  const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(10, Math.round(raw))) : 5
  handleRatingChange(dim.id, clamped)
}}
```

2. **Pre-submit validation** — before calling `submitNasaTlx`, validate ratings and weights locally. If invalid, show alert and abort:

```tsx
const allRatingsValid = RATING_KEYS.every(k =>
  Number.isFinite(ratings[k]) && ratings[k] >= 0 && ratings[k] <= 10
)
if (!allRatingsValid) {
  alert(t.tlxValidationRatings)
  return  // user can fix and retry, modal stays open
}
```

3. **Server error surfacing** — the existing `try/catch` already does `alert('Error al guardar NASA-TLX: ' + (error as Error).message)`. The modal stays open on error so the participant retries without losing inputs.

---

## Part B — Modal Redesign

### B.1 — Full dimension definitions (i18n)

The current short descriptions are replaced with the full NASA-TLX descriptions. All texts live in `src/lib/i18n.ts` and are translated EN + ES. Existing keys (`tlxMentalDesc` … `tlxFrustrationDesc`) get **longer values**:

| Key | EN | ES |
|---|---|---|
| `tlxMentalDesc` | How much mental and perceptual activity was required (e.g., thinking, deciding, calculating, remembering, looking, searching)? Was the task easy or demanding, simple or complex? | ¿Cuánta actividad mental y perceptiva fue necesaria (ej. pensar, decidir, calcular, recordar, mirar, buscar)? ¿La tarea fue fácil o exigente, simple o compleja? |
| `tlxPhysicalDesc` | How much physical activity was required (e.g., clicking, moving the mouse, typing)? Was the task easy or strenuous? | ¿Cuánta actividad física fue necesaria (ej. hacer clics, mover el ratón, teclear)? ¿La tarea fue fácil o extenuante? |
| `tlxTemporalDesc` | How much time pressure did you feel due to the rate or pace at which the tasks or task elements occurred? Was the pace slow and leisurely or rapid and frantic? | ¿Cuánta presión de tiempo sentiste debido al ritmo o paso al que ocurrieron las tareas o elementos de la tarea? ¿El ritmo fue lento y pausado o rápido y frenético? |
| `tlxPerformanceDesc` | How successful do you think you were in accomplishing the goals of the task? How satisfied are you with your performance? | ¿Qué tan exitoso crees que fuiste al lograr las metas de la tarea? ¿Qué tan satisfecho estás con tu rendimiento? |
| `tlxEffortDesc` | How hard did you have to work (mentally and physically) to accomplish your level of performance? | ¿Qué tan duro tuviste que trabajar (tanto mental como físicamente) para alcanzar tu nivel de rendimiento? |
| `tlxFrustrationDesc` | How insecure, discouraged, irritated, stressed, and annoyed did you feel during the task versus secure, gratified, content, relaxed, and complacent? | ¿Qué tan inseguro, desanimado, irritado, estresado y molesto te sentiste durante la tarea en comparación con sentirte seguro, gratificado, contento, relajado y complacido? |

### B.2 — End-of-slider labels (per dimension)

The Performance scale is inverted (0 = perfect, 10 = failure). The slider currently shows generic "Low"/"High" for all dimensions, which misleads on Performance. Solution:

- For **Performance** only: show `tlxPerformanceLow` ("Perfect / Total Success" / "Perfecto / Éxito total") and `tlxPerformanceHigh` ("Failure" / "Fracaso") at the slider ends.
- For the other 5 dimensions: keep the current `tlxLow` / `tlxHigh` labels.

JSX logic:
```tsx
const lowLabel = dim.id === 'performance' ? t.tlxPerformanceLow : t.tlxLow
const highLabel = dim.id === 'performance' ? t.tlxPerformanceHigh : t.tlxHigh
```

Add a new translation key `tlxPerformanceNote` shown right below the Performance description, visually distinct (small italic text in a contrasting box):

- EN: "Note: 0 = Perfect/Success, 10 = Failure. The scale is inverted."
- ES: "Nota: 0 = Perfecto/Éxito, 10 = Fracaso. La escala está invertida."

### B.3 — Phase 2 intro text

Replace the current short `tlxPart2Body` with the longer instructive text from the spec:

- EN: "Below are 15 pairs of factors. For each pair, select the factor that you consider represented the most important source of workload during the task you just performed. This helps us weight which aspects affected you most."
- ES: "A continuación se te presentan 15 pares de factores. Para cada par, selecciona el factor que consideres que representó la fuente más importante de carga de trabajo durante la tarea que acabas de realizar. Esto nos ayuda a ponderar qué aspectos te afectaron más."

### B.4 — Validation message keys

Add a new key for the client-side validation alert:
- `tlxValidationRatings` — EN: "Some ratings are invalid. Please check all sliders and try again."
- `tlxValidationRatings` — ES: "Algunas valoraciones no son válidas. Por favor revisa todos los sliders e inténtalo de nuevo."

### B.5 — Calculation (no logic change, just clarity)

The existing math is correct per the spec. The implementation is reorganized for readability:

```ts
// rating 0-10 → 0-100
const ratingsTo100: Record<DimensionKey, number> = Object.fromEntries(
  RATING_KEYS.map(k => [k, ratings[k] * 10])
) as Record<DimensionKey, number>

// weights 0-5 each, must sum to exactly 15
const weights: Record<DimensionKey, number> = {
  mental: 0, physical: 0, temporal: 0, performance: 0, effort: 0, frustration: 0,
}
Object.values(comparisons).forEach(w => { if (w) weights[w] += 1 })

// overall = Σ(rating_100 × weight) / 15  →  0-100
const totalWeighted = RATING_KEYS.reduce((sum, k) => sum + ratingsTo100[k] * weights[k], 0)
const overallWorkloadScore = totalWeighted / 15
```

DB writes (`mentalDemand` etc.) remain `data.ratings.mental * 10` — i.e., the 0-100 value. No schema change needed.

---

## Part C — Architecture & Files

| File | Change |
|---|---|
| `src/app/dashboard/actions.ts` | Add server-side validation block at start of `submitNasaTlx` |
| `src/app/dashboard/components/NasaTlxModal.tsx` | Update slider onChange, add pre-submit validation, swap descriptions usage, add Performance-specific labels + note, refactor calculation block |
| `src/lib/i18n.ts` | Update existing `tlxXxxDesc` values (EN+ES), add `tlxPerformanceLow`, `tlxPerformanceHigh`, `tlxPerformanceNote`, `tlxValidationRatings`, replace `tlxPart2Body` (EN+ES) |

No DB schema changes. No new dependencies.

---

## Part D — Testing Plan

1. **Manual reproduction of bug fix** — temporarily inject `NaN` into `ratings.mental` before submit; verify the server throws and DB is not written.
2. **Manual happy path EN** — open modal, set sliders to known values (e.g., 7, 3, 5, 2, 8, 4), choose all 15 comparisons, submit. Verify DB row contains correct `*10` ratings, weights summing to 15, correct `overallWorkloadScore`.
3. **Manual happy path ES** — switch language cookie to `es`, repeat. Verify all UI text is in Spanish, DB values are still numeric (no language difference).
4. **Performance label verification** — verify Performance slider shows "Perfect"/"Failure" (or ES equivalents) at the ends, not "Low"/"High".
5. **TypeScript check** — `npx tsc --noEmit` passes with no errors after all changes.
