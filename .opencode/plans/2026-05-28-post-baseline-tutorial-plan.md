# Post-Baseline Tutorial Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a 10-step tutorial dialog that appears after the baseline fish video is minimized, with a reopen button in the dashboard header.

**Architecture:** Two new client components (`TutorialModal`, `TutorialButton`) + modifications to `DashboardClient.tsx` (state + event listener), `page.tsx` (add button to header), and `i18n.ts` (10 step texts × 5 languages). Communication between header button and dashboard uses custom DOM events (`arstotzka:tutorial:open`), following the same pattern as `useExperimentTimer`.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, Tailwind CSS

---

### Task 1: i18n — Add tutorial translation keys

**Files:**
- Modify: `src/lib/i18n.ts`

**Step 1: Add tutorial keys to `en` block**

The `en` block ends at line 335 (`baselineVideoHint`). Insert after `baselineVideoHint` and before the closing `},` on line 336:

```typescript
    tutorialStep1: '1- Receive a Microsoft Teams notification (pop-up) at the bottom right. Click on Microsoft Teams to open the application. Your supervisor will assign you a task.',
    tutorialStep2: '2- Go to the selector on the left. It contains the list of calls you must complete. Select the one your supervisor told you, confirm, and start working.',
    tutorialStep3: '3- Once started, you will see rules on the left and text in the center. Observe which rules pass or fail based on the text.',
    tutorialStep4: '4- Mark each rule using the radio buttons (Pass/Fail) in the table below the text.',
    tutorialStep5: '5- Once all radio buttons are marked, click ACCEPT (if all rules PASS) or REJECT (if at least one rule is FAIL).',
    tutorialStep6: '6- To confirm completion of a case, a modal will appear where you must enter a difficulty rating from 0 to 10 for that specific case.',
    tutorialStep7: '7- Each call has 3 cases. You have 4 minutes total for all 3. If the 4 minutes expire, you will receive a score penalty, but you must still complete all cases.',
    tutorialStep8: '8- After finishing the 3 cases of a call, the NASA TLX questionnaire will appear, where you will rate 6 dimensions (Mental Demand, Physical Demand, Temporal Demand, Performance, Frustration, Effort) regarding the workload of the complete task.',
    tutorialStep9: '9- Once finished, wait for a new message from your supervisor assigning you a new task.',
    tutorialStep10: '10- Remember: your supervisor messages are very important. If you receive a message while working on a task, you must respond!',
    tutorialStepIndicator: 'Step {current}/{total}',
    tutorialNext: 'Next',
    tutorialBack: 'Back',
    tutorialClose: 'Close',
    tutorialButtonHint: 'Open tutorial',
    tutorialTitle: 'Experiment Tutorial',
```

**Step 2: Add same keys to `es` block** (before `},` on line 638)

```typescript
    tutorialStep1: '1- Recibir un mensaje (pop up) de Microsoft Teams que aparecerá abajo a la derecha. Tendrás que hacer clic en Microsoft Teams para abrir la pantalla de dicha aplicación y ahí estarás en contacto con el supervisor. Este te mandará qué tarea realizar.',
    tutorialStep2: '2- Dirigirte al selector de la izquierda. Ahí tienes todo el listado de convocatorias que deberás realizar. Una vez que selecciones la que tu supervisor te ha dicho, confirmarás y empezarás a trabajar en ella.',
    tutorialStep3: '3- Una vez que comiences, verás que tienes una serie de reglas a la izquierda y un texto en la parte central arriba. Deberás observar qué reglas pasan o fallan según el texto.',
    tutorialStep4: '4- Para marcarlas, deberás hacer clic en los radiobutton que se muestran en la tabla inferior, correspondientes a cada una de las reglas.',
    tutorialStep5: '5- Una vez que todos los radiobutton estén marcados, podrás hacer clic en el botón verde "ACCEPT" (si todas las reglas están como "PASS") o el botón rojo "REJECT" (si al menos una regla se ha marcado como "FAIL").',
    tutorialStep6: '6- Para confirmar que has terminado con un caso, aparecerá un modal donde debes introducir una dificultad del 0 al 10 respecto a la dificultad que te ha parecido ese caso en concreto.',
    tutorialStep7: '7- Cada convocatoria tiene 3 casos. Dispones de 4 minutos en total para los 3 casos. Si los 4 minutos acaban, recibirás una penalización de puntuación al final del experimento, pero aun así debes terminar con todos los casos obligatoriamente.',
    tutorialStep8: '8- Una vez que termines con los 3 casos de una convocatoria, aparecerá el cuestionario NASA TLX, el cual es un cuestionario más completo en el que valorarás cómo 6 dimensiones (Demanda Mental, Física, Temporal, Rendimiento, Frustración, Esfuerzo) han afectado a la carga de trabajo de la tarea completa (convocatoria de 3 casos).',
    tutorialStep9: '9- Una vez que termines con ello, deberás permanecer a la espera de un nuevo mensaje de tu supervisor que te encargará una nueva tarea.',
    tutorialStep10: '10- Recuerda que los mensajes de tu supervisor son muy importantes; si mientras estás realizando una tarea y te reclama, deberás hacerle caso.',
    tutorialStepIndicator: 'Paso {current}/{total}',
    tutorialNext: 'Siguiente',
    tutorialBack: 'Anterior',
    tutorialClose: 'Cerrar',
    tutorialButtonHint: 'Abrir tutorial',
    tutorialTitle: 'Tutorial del experimento',
```

**Step 3: Add same keys to `de`, `it`, `fr` blocks**

Copy the Spanish text as placeholder (to be translated later). Insert after `baselineVideoHint` in each block:
- `de` block: before `},` around line 950
- `it` block: before `},` around line 1278
- `fr` block: before `},` around line 1620

Use the exact same keys and Spanish values for all three (placeholder).

**Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit --project tsconfig.json`
Expected: No errors related to i18n.ts

---

### Task 2: Create screenshots directory

**Files:**
- Create: `public/tutorial/` (directory, empty — user will add images)

**Step 1: Create directory**

```bash
mkdir -p public/tutorial
```

**Step 2: Commit**

```bash
git add public/tutorial/
git commit -m "chore: add tutorial screenshots directory"
```

---

### Task 3: Create `TutorialModal.tsx` component

**Files:**
- Create: `src/app/dashboard/components/TutorialModal.tsx`

**Step 1: Write the component**

```tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { TRANSLATIONS, type Language } from '@/lib/i18n'

type TutorialModalProps = {
  show: boolean
  language: Language
  onClose: () => void
}

export default function TutorialModal({ show, language, onClose }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const t = TRANSLATIONS[language]
  const totalSteps = 10

  useEffect(() => {
    setCurrentStep(0)
  }, [show])

  useEffect(() => {
    if (!show) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [show])

  const handleNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(prev => prev + 1)
    } else {
      onClose()
    }
  }, [currentStep, onClose])

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }, [currentStep])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') handleNext()
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') handleBack()
    if (e.key === 'Escape') onClose()
  }, [handleNext, handleBack, onClose])

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }
  }, [show, handleKeyDown])

  if (!show) return null

  const stepKey = `tutorialStep${currentStep + 1}` as keyof typeof t
  const stepText = t[stepKey] as string
  const indicator = (t.tutorialStepIndicator as string)
    .replace('{current}', String(currentStep + 1))
    .replace('{total}', String(totalSteps))

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full mx-4 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">{t.tutorialTitle as string}</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {indicator}
            </span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors p-1"
              aria-label={t.tutorialClose as string}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <p className="text-slate-700 text-base leading-relaxed mb-6">{stepText}</p>

          <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
            <img
              src={`/tutorial/step_${currentStep + 1}.png`}
              alt={`Tutorial step ${currentStep + 1}`}
              className="w-full h-auto object-contain"
              onError={(e) => {
                const target = e.currentTarget
                target.style.display = 'none'
              }}
            />
          </div>
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors rounded-lg hover:bg-slate-200"
          >
            ← {t.tutorialBack as string}
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentStep(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === currentStep
                    ? 'bg-slate-700 w-4'
                    : 'bg-slate-300 hover:bg-slate-400'
                }`}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>

          <button
            onClick={handleNext}
            className="px-5 py-2 text-sm font-semibold text-white bg-slate-700 hover:bg-slate-800 rounded-lg transition-colors"
          >
            {currentStep === totalSteps - 1
              ? (t.tutorialClose as string)
              : `${t.tutorialNext as string} →`}
          </button>
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Verify file is created and TypeScript compiles**

Run: `npx tsc --noEmit --project tsconfig.json`
Expected: No errors related to TutorialModal.tsx

**Step 3: Commit**

```bash
git add src/app/dashboard/components/TutorialModal.tsx
git commit -m "feat: add TutorialModal component"
```

---

### Task 4: Create `TutorialButton.tsx` component

**Files:**
- Create: `src/app/dashboard/components/TutorialButton.tsx`

**Step 1: Write the component**

```tsx
'use client'

export default function TutorialButton() {
  const handleClick = () => {
    window.dispatchEvent(new Event('arstotzka:tutorial:open'))
  }

  return (
    <button
      onClick={handleClick}
      className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors px-2 py-1 rounded-lg hover:bg-slate-100"
      title="Tutorial"
      aria-label="Open tutorial"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="hidden sm:inline">?</span>
    </button>
  )
}
```

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit --project tsconfig.json`
Expected: No errors

**Step 3: Commit**

```bash
git add src/app/dashboard/components/TutorialButton.tsx
git commit -m "feat: add TutorialButton component"
```

---

### Task 5: Add `TutorialButton` to dashboard header

**Files:**
- Modify: `src/app/dashboard/page.tsx`

**Step 1: Add import and render**

In `page.tsx`, add the import after existing imports (e.g., after line 7):

```typescript
import TutorialButton from './components/TutorialButton'
```

In the header's `<div className="flex items-center gap-6">` (line 51), add `<TutorialButton />` as the first child:

```tsx
<div className="flex items-center gap-6">
  <TutorialButton />
  {/* <ResetProgressButton language={language} /> */}
  
  <div className="flex items-center gap-4 border-l border-slate-200 pl-6">
    {/* existing user info and logout */}
  </div>
</div>
```

Exact edit: Replace line 51 `<div className="flex items-center gap-6">` content to include `<TutorialButton />` before the existing border-l div.

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit --project tsconfig.json`
Expected: No errors

**Step 3: Commit**

```bash
git add src/app/dashboard/page.tsx
git commit -m "feat: add TutorialButton to dashboard header"
```

---

### Task 6: Integrate tutorial into `DashboardClient.tsx`

**Files:**
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Add import for TutorialModal**

After line 6 (`import NasaTlxModal from './NasaTlxModal'`), add:

```typescript
import TutorialModal from './TutorialModal'
```

**Step 2: Add `showTutorial` state**

After line 100 (`const baselineIntervalRef = useRef...`), add:

```typescript
const [showTutorial, setShowTutorial] = useState(false)
```

**Step 3: Modify `handleMinimizeClick` to show tutorial**

Current (lines 209-211):
```typescript
const handleMinimizeClick = useCallback(() => {
  setBaselinePhase('done')
}, [])
```

Replace with:
```typescript
const handleMinimizeClick = useCallback(() => {
  setBaselinePhase('done')
  setShowTutorial(true)
}, [])
```

**Step 4: Add event listener for tutorial reopen**

After the `useEffect` that cleans up the URL (lines 257-261), add a new `useEffect`:

```typescript
useEffect(() => {
  const handler = () => setShowTutorial(true)
  window.addEventListener('arstotzka:tutorial:open', handler)
  return () => window.removeEventListener('arstotzka:tutorial:open', handler)
}, [])
```

**Step 5: Render TutorialModal**

Just before the closing `</div>` on line 1024 (the last `</div>` of the main return — the one closing the grid), add:

```tsx
<TutorialModal
  show={showTutorial}
  language={language}
  onClose={() => setShowTutorial(false)}
/>
```

This should go after the `showLikertModal` block (after line 1023) and before the closing `</div>` on line 1024.

**Step 6: Verify TypeScript compiles**

Run: `npx tsc --noEmit --project tsconfig.json`
Expected: No errors

**Step 7: Commit**

```bash
git add src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: integrate tutorial modal into dashboard flow"
```

---

### Task 7: End-to-end verification

**Step 1: Build check**

```bash
npx next build
```
Expected: Build succeeds without errors.

**Step 2: Check lint**

```bash
npx next lint
```
Expected: No new lint errors.

**Step 3: Commit (if any cleanup needed)**

```bash
git add -A
git commit -m "chore: final cleanup and lint fixes"
```

---

### Task 8: Manual verification checklist

After deploy/dev start:

1. Login → complete questionnaire → redirected to `/dashboard?baselineVideo=1`
2. 120s video plays, minimize button appears
3. Click minimize → tutorial dialog opens (step 1/10)
4. Navigate all 10 steps (Next, Back, dot indicators, keyboard arrows, Escape)
5. Close tutorial (X or "Cerrar" on step 10) → dashboard appears
6. Click "?" button in header → tutorial reopens
7. Close again → back to dashboard
8. Verify overlay is white/light (not dark)
9. Verify the tutorial does NOT show on page refresh (only once)
```

