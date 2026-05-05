# Warmup UI Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Update the warmup (tutorial) to use the same per-rule Pass/Denied verdict UI, Likert modal, full NASA-TLX (Part1+2), and case timer as the real experiment dashboard.

**Architecture:** In-place rewrite of `WarmupClient.tsx` and `WarmupNasaTlxModal.tsx`. No DB changes, no new server actions. All state remains ephemeral React useState. Import `useCaseTimer` from the dashboard hooks.

**Tech Stack:** React, TypeScript, Next.js App Router, pure CSS (no new dependencies)

**Design Doc:** `docs/plans/2026-05-01-warmup-ui-redesign-design.md`

---

### Task 1: Add case timer to WarmupClient

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Import useCaseTimer**

At top of `WarmupClient.tsx`, add import:
```ts
import { useCaseTimer, formatCaseTime } from '../dashboard/hooks/useCaseTimer'
```
Note: adjust relative path — warmup is 2 levels up from dashboard. Actual path:
```ts
import { useCaseTimer, formatCaseTime } from '../../dashboard/hooks/useCaseTimer'
```

**Step 2: Initialize timer and add display**

Inside the component function, after existing state declarations (around line 43), add:
```ts
const caseTimer = useCaseTimer()
```

In the render section, find the case header area (around line 196, the `<p className="text-xs text-slate-500 mt-2">` with progress). Add case timer display after it:
```tsx
<p className="text-xs text-slate-500 mt-1">
  {t.dashboardCaseTime}: {formatCaseTime(caseTimer.elapsedSeconds)}
</p>
```

**Step 3: Start/reset timer on case navigation**

In `handleSelectDossier` (around line 54), after `resetPendingForm()`, add:
```ts
caseTimer.reset()
caseTimer.start()
```

In `handleSubmitCase`, after `resetPendingForm()` (around line 99), add:
```ts
caseTimer.reset()
caseTimer.start()
```

**Step 4: Verify it renders**

Run dev server and navigate to `/warmup`, select a dossier, verify timer counts up in the case header.

**Step 5: Commit**

```bash
git add src/app/warmup/components/WarmupClient.tsx
git commit -m "feat(warmup): add case timer display using useCaseTimer"
```

---

### Task 2: Replace verdict UI with per-rule Pass/Denied table

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Update CaseDecision type and add ruleMarks state**

Replace the `CaseDecision` type (line 18-23):
```ts
type CaseDecision = {
  caseNumber: string
  decision: 'APPROVE' | 'REJECT'
  ruleMarks: Record<string, 'PASS' | 'DENIED'>
  likert: number
}
```

Add new state after `validationError` (around line 43):
```ts
const [ruleMarks, setRuleMarks] = useState<Record<string, 'PASS' | 'DENIED'>>({})
```

**Step 2: Add derived values**

After state declarations, add:
```ts
const allRulesMarked = activeDossier
  ? activeDossier.rules.every(r => ruleMarks[r.id])
  : false
const anyDenied = activeDossier
  ? activeDossier.rules.some(r => ruleMarks[r.id] === 'DENIED')
  : false
const canApprove = !!(activeDossier && allRulesMarked && !anyDenied)
const canReject = !!(allRulesMarked && anyDenied)
```

**Step 3: Add handleRuleMark function**

After `resetPendingForm`:
```ts
const handleRuleMark = (ruleId: string, mark: 'PASS' | 'DENIED') => {
  setRuleMarks(prev => ({ ...prev, [ruleId]: mark }))
}
```

**Step 4: Reset ruleMarks on new case**

In `handleSelectDossier`, after `resetPendingForm()`:
```ts
setRuleMarks({})
```

In `handleSubmitCase`, after `resetPendingForm()`:
```ts
setRuleMarks({})
```

**Step 5: Replace the verdict section in JSX**

Find the verdict section (lines 219-269). Replace the entire `<section className="border-t border-slate-200 pt-4 space-y-3">` block with:

```tsx
<section className="border-t border-slate-200 pt-4 space-y-3">
  <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{t.dashboardVerdict}</h2>
  <div className="rounded-lg border border-slate-200 overflow-hidden">
    <table className="w-full text-sm">
      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
        <tr>
          <th scope="col" className="text-left px-3 py-2">{t.dashboardRules}</th>
          <th scope="col" className="text-center px-3 py-2 w-24">{t.dashboardRulePass}</th>
          <th scope="col" className="text-center px-3 py-2 w-24">{t.dashboardRuleDenied}</th>
        </tr>
      </thead>
      <tbody>
        {activeDossier.rules.map((rule, idx) => (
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
                aria-label={`${t.dashboardRulePass} — ${rule.text}`}
                className="h-4 w-4 text-green-600 focus:ring-green-500"
              />
            </td>
            <td className="text-center">
              <input
                type="radio"
                name={`rule-${rule.id}`}
                checked={ruleMarks[rule.id] === 'DENIED'}
                onChange={() => handleRuleMark(rule.id, 'DENIED')}
                aria-label={`${t.dashboardRuleDenied} — ${rule.text}`}
                className="h-4 w-4 text-red-600 focus:ring-red-500"
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
  {!allRulesMarked && (
    <p className="text-xs text-slate-500">{t.dashboardMarkAllRules}</p>
  )}

  <div className="flex gap-3 pt-2">
    <button
      type="button"
      onClick={() => { setPendingDecision('APPROVE'); setPendingBreachedRules([]); }}
      disabled={!canApprove}
      className={`flex-1 px-4 py-2 rounded-md border text-sm font-medium ${
        canApprove
          ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
          : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
      }`}
    >
      {t.dashboardApprove}
    </button>
    <button
      type="button"
      onClick={() => { setPendingDecision('REJECT'); setPendingBreachedRules([]); }}
      disabled={!canReject}
      className={`flex-1 px-4 py-2 rounded-md border text-sm font-medium ${
        canReject
          ? 'bg-red-800 text-white border-red-900 hover:bg-red-900'
          : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
      }`}
    >
      {t.dashboardReject}
    </button>
  </div>
```

**Step 6: Add Likert input and submit button (to be replaced with modal in Task 3)**

Remove the old inline Likert input (lines 252-261) and old submit button (lines 265-268). Replace with a submit button that only appears after a decision is made:

After the Approve/Reject buttons, add:
```tsx
  {pendingDecision && (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{t.dashboardCognitiveLoadLabel}</label>
      <input
        type="number" min={0} max={10} step={1}
        value={pendingLikert}
        onChange={e => setPendingLikert(e.target.value)}
        placeholder={t.dashboardCognitiveLoadPlaceholder}
        className="w-32 px-3 py-2 border border-slate-300 rounded-md"
      />
    </div>
  )}

  {validationError && <p className="text-sm text-red-600">{validationError}</p>}

  <button
    type="button"
    onClick={handleSubmitCase}
    disabled={!pendingDecision || !allRulesMarked}
    className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-medium px-4 py-2 rounded-md"
  >
    {t.dashboardCognitiveLoadSubmit}
  </button>
</section>
```

**Step 7: Update handleSubmitCase to use ruleMarks**

Replace `handleSubmitCase` (lines 67-104):
```ts
const handleSubmitCase = () => {
  if (!activeDossier || !activeCase || !activeState) return
  if (!pendingDecision) {
    setValidationError(language === 'es' ? 'Selecciona una decisión.' : 'Select a decision.')
    return
  }
  if (!allRulesMarked) {
    setValidationError(language === 'es' ? 'Marca todas las reglas.' : 'Mark all rules.')
    return
  }
  const likertNum = Number(pendingLikert)
  if (pendingLikert === '' || Number.isNaN(likertNum) || likertNum < 0 || likertNum > 10) {
    setValidationError(language === 'es' ? 'Introduce un valor entre 0 y 10.' : 'Enter a value between 0 and 10.')
    return
  }

  const newDecision: CaseDecision = {
    caseNumber: activeCase.caseNumber,
    decision: pendingDecision,
    ruleMarks: { ...ruleMarks },
    likert: likertNum
  }

  const updatedState: DossierState = {
    ...activeState,
    decisions: [...activeState.decisions, newDecision],
    currentCaseIndex: activeState.currentCaseIndex + 1
  }

  const isLastCase = updatedState.currentCaseIndex >= activeDossier.cases.length

  setDossierStates(prev => ({ ...prev, [activeDossier.orderIndex]: updatedState }))
  resetPendingForm()
  setRuleMarks({})
  caseTimer.reset()
  caseTimer.start()

  if (isLastCase) {
    setShowNasaTlx(true)
  }
}
```

**Step 8: Verify the per-rule table renders and works**

Run dev server, navigate to `/warmup`, select dossier. Verify:
- Table shows all rules with Pass/Denied radios
- "Mark all rules" hint shows until all rules have a selection
- Approve button only enabled when all rules marked and none are Denied
- Reject button only enabled when all rules marked and at least one is Denied

**Step 9: Commit**

```bash
git add src/app/warmup/components/WarmupClient.tsx
git commit -m "feat(warmup): replace verdict UI with per-rule Pass/Denied table"
```

---

### Task 3: Replace inline Likert with modal

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Add Likert modal state**

After existing state (around line 43), add:
```ts
const [showLikertModal, setShowLikertModal] = useState(false)
```

**Step 2: Update Approve/Reject button onClick handlers**

Replace the onClick for Approve button:
```tsx
onClick={() => {
  if (!canApprove) return
  setPendingDecision('APPROVE')
  caseTimer.pause()
  setShowLikertModal(true)
}}
```

Replace the onClick for Reject button:
```tsx
onClick={() => {
  if (!canReject) return
  setPendingDecision('REJECT')
  caseTimer.pause()
  setShowLikertModal(true)
}}
```

Remove the `pendingDecision` state from the old inline flow (the buttons no longer set it directly, the modal does).

**Step 3: Remove inline Likert input**

Remove the inline Likert input block (added in Task 2 Step 6) and the submit button. The entire section after the Approve/Reject buttons should just be:
```tsx
  {!allRulesMarked && (
    <p className="text-xs text-slate-500">{t.dashboardMarkAllRules}</p>
  )}
</section>
```

**Step 4: Add the Likert modal JSX**

Before the closing `</div>` of the main return (before `showNasaTlx` block), add:

```tsx
{showLikertModal && pendingDecision && activeCase && (
  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
    <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-8 animate-in zoom-in-95 duration-200">
      <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v1a3 3 0 003 3 3 3 0 003-3v-1c0-1.657-1.343-3-3-3zm0 0V5m0 13v-2"></path></svg>
      </div>
      <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">{t.dashboardConfirmDecision}</h2>
      <p className="text-slate-600 text-center mb-6 text-sm">{t.dashboardCognitiveLoadPrompt.replace('{caseNumber}', activeCase.caseNumber)}</p>

      <label className="block text-sm font-medium text-slate-700 mb-2">{t.dashboardCognitiveLoadLabel}</label>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={pendingLikert}
        onChange={(e) => {
          const value = e.target.value.replace(/[^0-9]/g, '')
          setPendingLikert(value)
          if (value === '') {
            setLikertError(language === 'es' ? 'Por favor, introduzca un valor entre 0 y 10.' : 'Please enter a value between 0 and 10.')
            return
          }
          if (Number(value) > 10) {
            setLikertError(language === 'es' ? 'El valor debe estar entre 0 y 10.' : 'The value must be between 0 and 10.')
            return
          }
          setLikertError('')
        }}
        onKeyDown={(e) => {
          if (['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault()
        }}
        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500 mb-6"
        placeholder={t.dashboardCognitiveLoadPlaceholder}
      />
      {likertError && <p className="text-sm text-red-600 font-medium mb-4">{likertError}</p>}

      <button
        onClick={() => {
          if (!activeDossier || !activeCase || !activeState) return
          const likertValue = Number(pendingLikert)
          if (pendingLikert === '') {
            setLikertError(language === 'es' ? 'Por favor, introduzca un valor entre 0 y 10.' : 'Please enter a value between 0 and 10.')
            return
          }
          if (!Number.isInteger(likertValue) || likertValue < 0 || likertValue > 10) {
            setLikertError(language === 'es' ? 'El valor debe estar entre 0 y 10.' : 'The value must be between 0 and 10.')
            return
          }

          const newDecision: CaseDecision = {
            caseNumber: activeCase.caseNumber,
            decision: pendingDecision,
            ruleMarks: { ...ruleMarks },
            likert: likertValue
          }

          const updatedState: DossierState = {
            ...activeState,
            decisions: [...activeState.decisions, newDecision],
            currentCaseIndex: activeState.currentCaseIndex + 1
          }

          const isLastCase = updatedState.currentCaseIndex >= activeDossier.cases.length

          setDossierStates(prev => ({ ...prev, [activeDossier.orderIndex]: updatedState }))
          setShowLikertModal(false)
          setPendingDecision(null)
          setPendingLikert('')
          setLikertError('')
          setRuleMarks({})
          caseTimer.reset()
          caseTimer.start()

          if (isLastCase) {
            setShowNasaTlx(true)
          }
        }}
        className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors"
      >
        {t.dashboardCognitiveLoadSubmit}
      </button>
      <button
        onClick={() => {
          setShowLikertModal(false)
          setPendingDecision(null)
          setPendingLikert('')
          setLikertError('')
          caseTimer.start()
        }}
        className="w-full mt-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
      >
        {t.dashboardCognitiveLoadBack}
      </button>
    </div>
  </div>
)}
```

**Step 5: Remove old handleSubmitCase**

Since the submit logic is now in the modal, remove the old `handleSubmitCase` function.

**Step 6: Verify modal works**

Run dev server, navigate to `/warmup`:
- Select dossier, mark all rules
- Click Approve or Reject → modal opens, timer pauses
- Enter Likert value, click Confirm → case advances, timer resumes
- Click Go back → modal closes, timer resumes

**Step 7: Commit**

```bash
git add src/app/warmup/components/WarmupClient.tsx
git commit -m "feat(warmup): replace inline Likert with modal, pause/resume timer"
```

---

### Task 4: Rewrite WarmupNasaTlxModal with Part 1 + Part 2

**Files:**
- Modify: `src/app/warmup/components/WarmupNasaTlxModal.tsx`

**Step 1: Replace entire file content**

```tsx
'use client'

import { useState } from 'react'
import { TRANSLATIONS, type Language } from '@/lib/i18n'

type DimensionKey = 'mental' | 'physical' | 'temporal' | 'performance' | 'effort' | 'frustration'

type TlxTranslationKey =
  | 'tlxMental' | 'tlxPhysical' | 'tlxTemporal' | 'tlxPerformance' | 'tlxEffort' | 'tlxFrustration'
  | 'tlxMentalDesc' | 'tlxPhysicalDesc' | 'tlxTemporalDesc' | 'tlxPerformanceDesc' | 'tlxEffortDesc' | 'tlxFrustrationDesc'

const RATING_KEYS = ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration'] as const

const DIMENSIONS: { id: DimensionKey; labelKey: TlxTranslationKey; descKey: TlxTranslationKey }[] = [
  { id: 'mental', labelKey: 'tlxMental', descKey: 'tlxMentalDesc' },
  { id: 'physical', labelKey: 'tlxPhysical', descKey: 'tlxPhysicalDesc' },
  { id: 'temporal', labelKey: 'tlxTemporal', descKey: 'tlxTemporalDesc' },
  { id: 'performance', labelKey: 'tlxPerformance', descKey: 'tlxPerformanceDesc' },
  { id: 'effort', labelKey: 'tlxEffort', descKey: 'tlxEffortDesc' },
  { id: 'frustration', labelKey: 'tlxFrustration', descKey: 'tlxFrustrationDesc' }
]

const PAIRWISE_COMPARISONS: [DimensionKey, DimensionKey][] = [
  ['mental', 'physical'], ['mental', 'temporal'], ['mental', 'performance'], ['mental', 'effort'], ['mental', 'frustration'],
  ['physical', 'temporal'], ['physical', 'performance'], ['physical', 'effort'], ['physical', 'frustration'],
  ['temporal', 'performance'], ['temporal', 'effort'], ['temporal', 'frustration'],
  ['performance', 'effort'], ['performance', 'frustration'],
  ['effort', 'frustration']
]

type Props = {
  taskName: string
  language: Language
  onComplete: () => void
}

export default function WarmupNasaTlxModal({ taskName, language, onComplete }: Props) {
  const [phase, setPhase] = useState<1 | 2>(1)
  const t = TRANSLATIONS[language]

  const [ratings, setRatings] = useState<Record<DimensionKey, number>>({
    mental: 5, physical: 5, temporal: 5, performance: 5, effort: 5, frustration: 5
  })

  const [comparisons, setComparisons] = useState<Record<number, DimensionKey | null>>({})

  const handleRatingChange = (dim: DimensionKey, value: number) => {
    setRatings(prev => ({ ...prev, [dim]: value }))
  }

  const handleComparisonChange = (index: number, winner: DimensionKey) => {
    setComparisons(prev => ({ ...prev, [index]: winner }))
  }

  const handleNextPhase = () => {
    setPhase(2)
    document.getElementById('nasa-modal-content')?.scrollTo(0, 0)
  }

  const handleSubmit = () => {
    const allAnswered = PAIRWISE_COMPARISONS.every((_, i) => comparisons[i])
    if (!allAnswered) {
      alert(language === 'es' ? 'Por favor responda todas las comparaciones antes de enviar.' : 'Please answer all comparisons before submitting.')
      return
    }
    onComplete()
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div
        id="nasa-modal-content"
        className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-200"
      >
        <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 sticky top-0 z-10 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{t.tlxTitle}</h2>
            <p className="text-sm text-slate-500 mt-1">{t.tlxPleaseEvaluate.replace('{taskName}', taskName)}</p>
          </div>
          <div className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider flex-shrink-0 ml-4">
            {t.tlxStep} {phase} {t.tlxOf} 2
          </div>
        </div>

        <div className="p-8">
          {phase === 1 && (
            <div className="space-y-8">
              <p className="text-slate-600 mb-6 border-b border-slate-100 pb-4">
                <strong>{t.tlxPart1}</strong> {t.tlxPart1Body}
              </p>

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
                    <span className="text-xs font-medium text-slate-400 uppercase">{t.tlxHigh}</span>
                  </div>
                </div>
              ))}

              <div className="pt-6 border-t border-slate-200">
                <button
                  onClick={handleNextPhase}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 rounded-md transition-colors"
                >
                  {t.tlxContinue}
                </button>
              </div>
            </div>
          )}

          {phase === 2 && (
            <div className="space-y-8">
              <p className="text-slate-600 mb-6 border-b border-slate-100 pb-4">
                <strong>{t.tlxPart2}</strong> {t.tlxPart2Body}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PAIRWISE_COMPARISONS.map((pair, index) => {
                  const dimA = DIMENSIONS.find(d => d.id === pair[0])!
                  const dimB = DIMENSIONS.find(d => d.id === pair[1])!
                  const selected = comparisons[index]

                  return (
                    <div key={index} className="flex flex-col bg-slate-50 p-3 rounded-lg border border-slate-200 gap-2">
                      <p className="text-xs text-center text-slate-500 mb-1">{t.tlxWhichMoreImportant}</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleComparisonChange(index, dimA.id)}
                          className={`flex-1 py-2 px-2 text-sm font-medium rounded transition-colors ${selected === dimA.id ? 'bg-blue-600 text-white border border-blue-700 shadow-inner' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'}`}
                        >
                          {t[dimA.labelKey]}
                        </button>
                        <button
                          onClick={() => handleComparisonChange(index, dimB.id)}
                          className={`flex-1 py-2 px-2 text-sm font-medium rounded transition-colors ${selected === dimB.id ? 'bg-blue-600 text-white border border-blue-700 shadow-inner' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'}`}
                        >
                          {t[dimB.labelKey]}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="pt-6 border-t border-slate-200 flex flex-col gap-4">
                <div className="flex gap-4">
                  <button
                    onClick={() => setPhase(1)}
                    className="w-1/3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium py-3 rounded-md transition-colors"
                  >
                    {t.tlxBack}
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!PAIRWISE_COMPARISONS.every((_, i) => comparisons[i])}
                    className="w-2/3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-3 rounded-md transition-colors"
                  >
                    {t.tlxSubmit}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Verify NASA-TLX modal works**

Run dev server, complete all cases in a warmup dossier:
- Part 1 shows 6 sliders with descriptions
- Click Continue → Part 2 shows 15 pairwise comparisons
- Must answer all 15 before Submit is enabled
- Click Submit → dossier marked complete, return to selection

**Step 3: Commit**

```bash
git add src/app/warmup/components/WarmupNasaTlxModal.tsx
git commit -m "feat(warmup): add full NASA-TLX with Part 1 + Part 2 pairwise comparisons"
```

---

### Task 5: Cleanup and final verification

**Step 1: Remove unused imports and state**

In `WarmupClient.tsx`, remove:
- `pendingDecision` state (now managed in modal)
- `pendingBreachedRules` state (no longer needed)
- `resetPendingForm` function (simplify)

Clean up:
```ts
// Remove these states:
// const [pendingDecision, setPendingDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
// const [pendingBreachedRules, setPendingBreachedRules] = useState<string[]>([])

// Keep only:
const [pendingLikert, setPendingLikert] = useState('')
const [likertError, setLikertError] = useState('')
```

Update `resetPendingForm`:
```ts
const resetPendingForm = () => {
  setPendingLikert('')
  setLikertError('')
}
```

**Step 2: Verify complete flow**

Run through full warmup:
1. Go to `/warmup`
2. Select dossier → timer starts
3. Mark all rules Pass/Denied → Approve/Reject buttons enable
4. Click Approve → Likert modal opens, timer pauses
5. Enter Likert, confirm → case advances, timer resumes
6. Repeat for all 3 cases
7. NASA-TLX Part 1 → Part 2 → Submit
8. Dossier marked completed in sidebar
9. Repeat with second dossier
10. Completion screen shows

**Step 3: Commit cleanup**

```bash
git add src/app/warmup/components/WarmupClient.tsx
git commit -m "refactor(warmup): remove unused state after UI redesign"
```

**Step 4: Final commit of all changes**

```bash
git add -A
git commit -m "feat(warmup): update UI to match dashboard - per-rule Pass/Denied, Likert modal, full NASA-TLX, case timer"
```
