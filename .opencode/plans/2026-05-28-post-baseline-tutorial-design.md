# Post-Baseline Tutorial Design

**Date**: 2026-05-28
**Status**: Approved

## Overview

A 10-step tutorial dialog that appears automatically when the user finishes watching the 2-minute baseline fish video and clicks the minimize button. Each step explains one aspect of the experiment with text and a screenshot. After closing, a reopen button in the header allows the participant to revisit the tutorial at any time.

## Trigger

The tutorial fires exactly when the user clicks the minimize button in `handleMinimizeClick()` — when `baselinePhase` transitions to `'done'`. At that point, `showTutorial` is set to `true` and the `TutorialModal` renders on top of the dashboard.

## Components

### 1. `TutorialModal.tsx` (new)

A step-based dialog modal rendered inside `DashboardClient.tsx`.

**Props**:
- `language: Language` — for translations
- `onClose: () => void` — callback when user closes
- `show: boolean` — visibility

**Internal state**:
- `currentStep: number` (0-indexed, 0–9)

**Layout** (from top to bottom):
1. Close button (X icon) — top-right corner, always visible
2. Step indicator — `"Paso 3/10"` centered
3. Step text — description of the current step
4. Screenshot — `<img src="/tutorial/step_{N}.png">` with `onError` fallback (hidden if 404)
5. Navigation buttons — "Anterior" and "Siguiente" (or "Cerrar" on last step)

**Styling**:
- Overlay: `bg-white/80 backdrop-blur-sm` (matches UI tone, NOT dark)
- Card: `bg-white rounded-xl shadow-2xl border border-slate-200` (same pattern as existing modals)
- Width: `max-w-2xl` (wider than existing modals to accommodate screenshots)
- z-index: `z-[100]` (below baseline video overlay at `z-[9999]`, above dashboard)

### 2. `TutorialButton.tsx` (new)

A client component placed in the dashboard header (`page.tsx`).

**Behavior**:
- Renders a `?` icon button in the header area
- On click → dispatches `arstotzka:tutorial:open` custom event
- Always visible (once the dashboard is showing)

**Styling**:
- Follows header styling: `text-slate-500 hover:text-slate-700`
- Icon: question mark in a circle or info icon

### 3. `DashboardClient.tsx` (modified)

**New state**: `const [showTutorial, setShowTutorial] = useState(false)`

**Changes**:
1. In `handleMinimizeClick`: after `setBaselinePhase('done')`, also `setShowTutorial(true)`
2. New `useEffect`: listens for `arstotzka:tutorial:open` event → `setShowTutorial(true)`
3. Render `<TutorialModal show={showTutorial} language={language} onClose={() => setShowTutorial(false)} />` at the end of the return
4. `localStorage` key `arstotzka_tutorial_seen` set to `'true'` on first close

### 4. `dashboard/page.tsx` (modified)

Add `<TutorialButton />` inside the header, alongside existing elements.

```tsx
<div className="flex items-center gap-6">
  <TutorialButton />
  {/* existing spacer, user info, logout */}
</div>
```

### 5. `lib/i18n.ts` (modified)

Add 10 new translation keys per language (50 new entries total):

```
tutorialStep1, tutorialStep2, ..., tutorialStep10
tutorialStepIndicator: "Paso {current}/{total}"
tutorialNext: "Siguiente"
tutorialBack: "Anterior"
tutorialClose: "Cerrar"
tutorialButtonHint: "Abrir tutorial"
```

Spanish texts provided by the user. Other languages get placeholder text matching the Spanish content (to be translated later).

## Flow Diagram

```
baselinePhase = 'counting' (120s video)
  → 'ready' (minimize button pulses)
  → user clicks minimize
  → handleMinimizeClick():
      setBaselinePhase('done')
      setShowTutorial(true)
  → TutorialModal renders (step 1/10)
  → user navigates steps (Next/Back)
  → user closes (X or "Cerrar" on step 10)
  → onClose():
      setShowTutorial(false)
      localStorage.setItem('arstotzka_tutorial_seen', 'true')
  → dashboard UI shows normally
  → header shows TutorialButton (?)
  → user clicks ? at any time → event → showTutorial = true
```

## Screenshots

Files placed in `public/tutorial/`:
- `step_1.png` through `step_10.png`

Each step references `/tutorial/step_{n+1}.png`. If an image fails to load, the `<img>` is hidden via `onError` handler — the text-only layout remains usable.

## Event Communication

Follows the existing pattern used by `useExperimentTimer`:

```
TutorialButton click
  → window.dispatchEvent(new Event('arstotzka:tutorial:open'))
  → DashboardClient useEffect catches it
  → setShowTutorial(true)
```

## Files Changed

| File | Action |
|---|---|
| `src/app/dashboard/components/TutorialModal.tsx` | Create |
| `src/app/dashboard/components/TutorialButton.tsx` | Create |
| `src/app/dashboard/components/DashboardClient.tsx` | Add showTutorial state + useEffect + render |
| `src/app/dashboard/page.tsx` | Add TutorialButton to header |
| `src/lib/i18n.ts` | Add 10 step translations + UI labels (×5 langs) |
| `public/tutorial/` | Directory for screenshots (user provides images) |
