# Warmup / Tutorial Mode Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a "Tutorial / Warmup" button on the home page that takes users to a no-persistence practice mode with 2 dossiers × 3 cases each, including NASA-TLX and Likert ratings. Bilingual EN/ES content.

**Architecture:** New isolated route `/warmup` with its own client component using local React state only (no Prisma, no server actions, no DB writes). A new `dossiers_warmup.json` holds bilingual content (EN + `*_es` paired fields). A small loader function `localizeWarmupDossier(dossier, language)` strips the `_es` suffixes and returns plain objects in the active language. UI duplicates the visual structure of the real dashboard but with simplified state.

**Tech Stack:** Next.js 14 App Router, React, TypeScript, Tailwind CSS. No Prisma, no fetch, no backend.

---

### Task 1: Add `homeTutorialButton` i18n key + tutorial button on home page

**Files:**
- Modify: `src/lib/i18n.ts` — add `homeTutorialButton` to both `en` and `es`
- Modify: `src/app/page.tsx` — add a button above the login card

**Step 1: Add i18n keys**

In `src/lib/i18n.ts`, find the `welcomeLeaderboardButton` key in the `en` block and add right after it:

```typescript
homeTutorialButton: 'Tutorial',
```

Then in the `es` block, after `welcomeLeaderboardButton: 'Ver clasificación'`, add:

```typescript
homeTutorialButton: 'Warmup',
```

**Step 2: Add the button on the home page**

In `src/app/page.tsx`, the right column (`<aside>`) currently contains the login card. We want the tutorial button to appear ABOVE the login card. Insert a new block inside the `<aside>` BEFORE the existing `<div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">` block:

```tsx
<div className="w-full mb-4">
  <Link
    href="/warmup"
    className="block w-full text-center bg-white border-2 border-blue-600 text-blue-700 hover:bg-blue-50 font-medium py-3 px-4 rounded-md transition-colors shadow-sm"
  >
    {t.homeTutorialButton}
  </Link>
</div>
```

The aside layout uses `flex items-center` so wrap the new tutorial button + the existing login card in a single column wrapper. Concretely, change:

```tsx
<aside className="border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50/80 px-6 sm:px-8 py-8 sm:py-10 flex items-center">
  <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
    ...login card content...
  </div>
</aside>
```

To:

```tsx
<aside className="border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50/80 px-6 sm:px-8 py-8 sm:py-10 flex items-center">
  <div className="w-full">
    <Link
      href="/warmup"
      className="block w-full text-center bg-white border-2 border-blue-600 text-blue-700 hover:bg-blue-50 font-medium py-3 px-4 rounded-md mb-4 transition-colors shadow-sm"
    >
      {t.homeTutorialButton}
    </Link>
    <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
      ...existing login card content stays unchanged...
    </div>
  </div>
</aside>
```

**Step 3: Verify visually**

Run dev server, open home page in EN: button shows "Tutorial". Switch to ES: button shows "Warmup". Click leads to `/warmup` (will 404 until Task 5).

**Step 4: Commit**

```bash
git add src/lib/i18n.ts src/app/page.tsx
git commit -m "feat: add tutorial button on home page with bilingual label"
```

---

### Task 2: Create `dossiers_warmup.json` with bilingual content

**Files:**
- Create: `prisma/seed/seed_data/dossiers_warmup.json`

**Step 1: Create the file**

Write the file with 2 dossiers × 3 cases. Each `name`, `description`, rule `text`, case label, and case value (where natural-language) has a paired `*_es` field.

Use this exact content:

```json
[
  {
    "orderIndex": 1,
    "name": "Library Card Renewal",
    "name_es": "Renovación de carnet de biblioteca",
    "description": "Evaluate library card renewal requests submitted to the campus library.",
    "description_es": "Evaluar solicitudes de renovación de carnet enviadas a la biblioteca del campus.",
    "rules": [
      { "id": "rule_1", "text": "Applicant must be currently enrolled as a student or staff member.", "text_es": "El solicitante debe estar matriculado actualmente como estudiante o personal." },
      { "id": "rule_2", "text": "Applicant must have no overdue books on record.", "text_es": "El solicitante no debe tener libros pendientes de devolución." },
      { "id": "rule_3", "text": "Renewal fee of 5 EUR must be paid.", "text_es": "Debe pagarse la tasa de renovación de 5 EUR." }
    ],
    "cases": [
      {
        "caseNumber": "W1.1",
        "visibleData": [
          { "label": "Applicant", "label_es": "Solicitante", "value": "Anna Müller" },
          { "label": "Status", "label_es": "Estado", "value": "Enrolled student", "value_es": "Estudiante matriculada" },
          { "label": "Overdue books", "label_es": "Libros pendientes", "value": "0" },
          { "label": "Fee paid", "label_es": "Tasa pagada", "value": "5 EUR" },
          { "label": "Note", "label_es": "Nota", "value": "Renewal requested for the next academic year.", "value_es": "Renovación solicitada para el próximo curso académico.", "fullWidth": true }
        ],
        "correctDecision": "APPROVE",
        "failedRules": []
      },
      {
        "caseNumber": "W1.2",
        "visibleData": [
          { "label": "Applicant", "label_es": "Solicitante", "value": "Carlos Pérez" },
          { "label": "Status", "label_es": "Estado", "value": "Enrolled student", "value_es": "Estudiante matriculado" },
          { "label": "Overdue books", "label_es": "Libros pendientes", "value": "2" },
          { "label": "Fee paid", "label_es": "Tasa pagada", "value": "5 EUR" },
          { "label": "Note", "label_es": "Nota", "value": "Applicant has not returned two textbooks borrowed last semester.", "value_es": "El solicitante no ha devuelto dos libros prestados el semestre pasado.", "fullWidth": true }
        ],
        "correctDecision": "REJECT",
        "failedRules": ["rule_2"]
      },
      {
        "caseNumber": "W1.3",
        "visibleData": [
          { "label": "Applicant", "label_es": "Solicitante", "value": "Liu Wei" },
          { "label": "Status", "label_es": "Estado", "value": "Visitor (not enrolled)", "value_es": "Visitante (no matriculado)" },
          { "label": "Overdue books", "label_es": "Libros pendientes", "value": "0" },
          { "label": "Fee paid", "label_es": "Tasa pagada", "value": "Not paid", "value_es": "No pagada" },
          { "label": "Note", "label_es": "Nota", "value": "External researcher requesting a courtesy renewal.", "value_es": "Investigador externo solicitando una renovación de cortesía.", "fullWidth": true }
        ],
        "correctDecision": "REJECT",
        "failedRules": ["rule_1", "rule_3"]
      }
    ]
  },
  {
    "orderIndex": 2,
    "name": "Cafeteria Discount Application",
    "name_es": "Solicitud de descuento en cafetería",
    "description": "Evaluate applications for the student cafeteria discount card.",
    "description_es": "Evaluar solicitudes para la tarjeta de descuento de la cafetería estudiantil.",
    "rules": [
      { "id": "rule_1", "text": "Applicant must be a registered student of this academic year.", "text_es": "El solicitante debe ser estudiante registrado del presente curso académico." },
      { "id": "rule_2", "text": "Annual household income must be below 30000 EUR.", "text_es": "Los ingresos familiares anuales deben ser inferiores a 30000 EUR." },
      { "id": "rule_3", "text": "Application form must be signed and dated within the last 30 days.", "text_es": "El formulario debe estar firmado y fechado en los últimos 30 días." },
      { "id": "rule_4", "text": "A copy of the most recent income statement must be attached.", "text_es": "Debe adjuntarse copia de la declaración de la renta más reciente." }
    ],
    "cases": [
      {
        "caseNumber": "W2.1",
        "visibleData": [
          { "label": "Applicant", "label_es": "Solicitante", "value": "Maria Rossi" },
          { "label": "Student status", "label_es": "Estado de estudiante", "value": "Registered 2025-2026", "value_es": "Registrada 2025-2026" },
          { "label": "Household income", "label_es": "Ingresos familiares", "value": "22000 EUR" },
          { "label": "Form signed", "label_es": "Formulario firmado", "value": "12 days ago", "value_es": "Hace 12 días" },
          { "label": "Income statement", "label_es": "Declaración de la renta", "value": "Attached", "value_es": "Adjunta" },
          { "label": "Note", "label_es": "Nota", "value": "All documentation in order.", "value_es": "Toda la documentación en regla.", "fullWidth": true }
        ],
        "correctDecision": "APPROVE",
        "failedRules": []
      },
      {
        "caseNumber": "W2.2",
        "visibleData": [
          { "label": "Applicant", "label_es": "Solicitante", "value": "Tom Bakker" },
          { "label": "Student status", "label_es": "Estado de estudiante", "value": "Registered 2025-2026", "value_es": "Registrado 2025-2026" },
          { "label": "Household income", "label_es": "Ingresos familiares", "value": "45000 EUR" },
          { "label": "Form signed", "label_es": "Formulario firmado", "value": "8 days ago", "value_es": "Hace 8 días" },
          { "label": "Income statement", "label_es": "Declaración de la renta", "value": "Attached", "value_es": "Adjunta" },
          { "label": "Note", "label_es": "Nota", "value": "Income exceeds the established threshold.", "value_es": "Los ingresos superan el umbral establecido.", "fullWidth": true }
        ],
        "correctDecision": "REJECT",
        "failedRules": ["rule_2"]
      },
      {
        "caseNumber": "W2.3",
        "visibleData": [
          { "label": "Applicant", "label_es": "Solicitante", "value": "Sofía García" },
          { "label": "Student status", "label_es": "Estado de estudiante", "value": "Not registered", "value_es": "No registrada" },
          { "label": "Household income", "label_es": "Ingresos familiares", "value": "18000 EUR" },
          { "label": "Form signed", "label_es": "Formulario firmado", "value": "65 days ago", "value_es": "Hace 65 días" },
          { "label": "Income statement", "label_es": "Declaración de la renta", "value": "Missing", "value_es": "No adjunta" },
          { "label": "Note", "label_es": "Nota", "value": "Multiple issues with the application.", "value_es": "Múltiples problemas con la solicitud.", "fullWidth": true }
        ],
        "correctDecision": "REJECT",
        "failedRules": ["rule_1", "rule_3", "rule_4"]
      }
    ]
  }
]
```

**Step 2: Commit**

```bash
git add prisma/seed/seed_data/dossiers_warmup.json
git commit -m "feat: add bilingual warmup dossiers seed data (2 dossiers x 3 cases)"
```

---

### Task 3: Create warmup data loader and types

**Files:**
- Create: `src/app/warmup/data.ts`

**Step 1: Write the loader**

```typescript
import warmupSeedData from '../../../prisma/seed/seed_data/dossiers_warmup.json'
import type { Language } from '@/lib/i18n'

export type WarmupRule = { id: string; text: string }
export type WarmupVisibleField = { label: string; value: string; fullWidth?: boolean }
export type WarmupCase = {
  caseNumber: string
  visibleData: WarmupVisibleField[]
  correctDecision: 'APPROVE' | 'REJECT'
  failedRules: string[]
}
export type WarmupDossier = {
  orderIndex: number
  name: string
  description: string
  rules: WarmupRule[]
  cases: WarmupCase[]
}

type RawRule = { id: string; text: string; text_es?: string }
type RawVisibleField = { label: string; label_es?: string; value: string; value_es?: string; fullWidth?: boolean }
type RawCase = {
  caseNumber: string
  visibleData: RawVisibleField[]
  correctDecision: 'APPROVE' | 'REJECT'
  failedRules: string[]
}
type RawDossier = {
  orderIndex: number
  name: string
  name_es?: string
  description: string
  description_es?: string
  rules: RawRule[]
  cases: RawCase[]
}

const pick = (en: string, es: string | undefined, lang: Language): string =>
  lang === 'es' && es ? es : en

export function localizeWarmupDossier(raw: RawDossier, lang: Language): WarmupDossier {
  return {
    orderIndex: raw.orderIndex,
    name: pick(raw.name, raw.name_es, lang),
    description: pick(raw.description, raw.description_es, lang),
    rules: raw.rules.map(r => ({ id: r.id, text: pick(r.text, r.text_es, lang) })),
    cases: raw.cases.map(c => ({
      caseNumber: c.caseNumber,
      correctDecision: c.correctDecision,
      failedRules: c.failedRules,
      visibleData: c.visibleData.map(f => ({
        label: pick(f.label, f.label_es, lang),
        value: pick(f.value, f.value_es, lang),
        fullWidth: f.fullWidth
      }))
    }))
  }
}

export function getWarmupDossiers(lang: Language): WarmupDossier[] {
  const raw = warmupSeedData as RawDossier[]
  return raw
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(d => localizeWarmupDossier(d, lang))
}
```

**Step 2: Verify TypeScript compiles**

Run from project root:
```bash
npx tsc --noEmit
```
Expected: zero new errors. The two pre-existing errors in `prisma/seed/scripts/generate-case-pdfs.ts` and `prisma/seed/seed.ts` are acceptable.

If you get an error like `Cannot find module '...dossiers_warmup.json'`, ensure `tsconfig.json` includes `"resolveJsonModule": true`. Read `tsconfig.json` and verify; if missing, add it under `compilerOptions`.

**Step 3: Commit**

```bash
git add src/app/warmup/data.ts
git commit -m "feat: add warmup dossier loader with bilingual localization"
```

---

### Task 4: Create i18n keys for warmup UI text

**Files:**
- Modify: `src/lib/i18n.ts`

**Step 1: Add keys to the `en` object**

After the `homeTutorialButton` key added in Task 1, add these (still in the `en` block):

```typescript
warmupBannerTitle: 'Tutorial Mode',
warmupBannerBody: 'You are in tutorial mode. Your responses are NOT being saved. Use this to get familiar with the interface before starting the real experiment.',
warmupExitButton: 'Exit tutorial',
warmupCompletedTitle: 'Tutorial completed',
warmupCompletedBody: 'You have finished the tutorial. You can now return to the home page and start the real experiment.',
warmupReturnHome: 'Return to home',
```

**Step 2: Add Spanish keys**

After `homeTutorialButton: 'Warmup'` in the `es` block:

```typescript
warmupBannerTitle: 'Modo tutorial',
warmupBannerBody: 'Estás en modo tutorial. Tus respuestas NO se están guardando. Úsalo para familiarizarte con la interfaz antes de empezar el experimento real.',
warmupExitButton: 'Salir del tutorial',
warmupCompletedTitle: 'Tutorial completado',
warmupCompletedBody: 'Has terminado el tutorial. Ya puedes volver a la página de inicio y empezar el experimento real.',
warmupReturnHome: 'Volver al inicio',
```

**Step 3: Commit**

```bash
git add src/lib/i18n.ts
git commit -m "feat: add i18n keys for warmup mode UI"
```

---

### Task 5: Create warmup server page that boots the client

**Files:**
- Create: `src/app/warmup/page.tsx`

**Step 1: Write the page**

```tsx
import { cookies } from 'next/headers'
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE_NAME, getLanguageFromCookie, TRANSLATIONS } from '@/lib/i18n'
import { getWarmupDossiers } from './data'
import WarmupClient from './components/WarmupClient'

export default function WarmupPage() {
  const language = getLanguageFromCookie(cookies().get(LANGUAGE_COOKIE_NAME)?.value ?? DEFAULT_LANGUAGE)
  const t = TRANSLATIONS[language]
  const dossiers = getWarmupDossiers(language)

  return (
    <WarmupClient
      language={language}
      labels={t as unknown as Record<keyof typeof TRANSLATIONS['en'], string>}
      dossiers={dossiers}
    />
  )
}
```

**Step 2: Verify compile**

Will fail to import `./components/WarmupClient` until next task. Skip running for now, will compile after Task 6.

**Step 3: Commit**

```bash
git add src/app/warmup/page.tsx
git commit -m "feat: add warmup server page that loads dossiers and renders client"
```

---

### Task 6: Create the warmup client component (dashboard simplified, local state)

**Files:**
- Create: `src/app/warmup/components/WarmupClient.tsx`

This is the largest task. The component must visually mirror the real dashboard but with:
- No server actions, no fetch
- All state is local React state
- A persistent yellow banner at top reminding "tutorial mode"
- Dossier selection from left panel
- Per-case decision flow (approve/reject + breached rules + Likert 0-10)
- After 3 cases of a dossier → NASA-TLX modal
- After both dossiers → completion screen

To keep this task tractable: build the **minimum useful version** first. We are NOT replicating the timer, the email pop-ups, the interruptions, or the policy manual. Just: dossier list → select → see cases → decide each → fill NASA-TLX → next dossier → completion.

**Step 1: Write the component**

```tsx
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { Language } from '@/lib/i18n'
import { TRANSLATIONS } from '@/lib/i18n'
import type { WarmupDossier, WarmupCase } from '../data'
import WarmupNasaTlxModal from './WarmupNasaTlxModal'

type Labels = Record<keyof typeof TRANSLATIONS['en'], string>

type WarmupClientProps = {
  language: Language
  labels: Labels
  dossiers: WarmupDossier[]
}

type CaseDecision = {
  caseNumber: string
  decision: 'APPROVE' | 'REJECT'
  breachedRules: string[]
  likert: number
}

type DossierState = {
  decisions: CaseDecision[]
  currentCaseIndex: number
  completed: boolean
}

export default function WarmupClient({ language, labels: t, dossiers }: WarmupClientProps) {
  const [activeDossierIndex, setActiveDossierIndex] = useState<number | null>(null)
  const [dossierStates, setDossierStates] = useState<Record<number, DossierState>>(
    () => Object.fromEntries(dossiers.map(d => [d.orderIndex, { decisions: [], currentCaseIndex: 0, completed: false }]))
  )
  const [showNasaTlx, setShowNasaTlx] = useState(false)
  const [allCompleted, setAllCompleted] = useState(false)

  // Per-case form state
  const [pendingDecision, setPendingDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
  const [pendingBreachedRules, setPendingBreachedRules] = useState<string[]>([])
  const [pendingLikert, setPendingLikert] = useState<string>('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const activeDossier = useMemo(
    () => activeDossierIndex !== null ? dossiers.find(d => d.orderIndex === activeDossierIndex) ?? null : null,
    [activeDossierIndex, dossiers]
  )
  const activeState = activeDossier ? dossierStates[activeDossier.orderIndex] : null
  const activeCase: WarmupCase | null = activeDossier && activeState
    ? activeDossier.cases[activeState.currentCaseIndex] ?? null
    : null

  const handleSelectDossier = (orderIndex: number) => {
    if (dossierStates[orderIndex]?.completed) return
    setActiveDossierIndex(orderIndex)
    resetPendingForm()
  }

  const resetPendingForm = () => {
    setPendingDecision(null)
    setPendingBreachedRules([])
    setPendingLikert('')
    setValidationError(null)
  }

  const handleSubmitCase = () => {
    if (!activeDossier || !activeCase || !activeState) return
    if (!pendingDecision) {
      setValidationError(language === 'es' ? 'Selecciona una decisión.' : 'Select a decision.')
      return
    }
    if (pendingDecision === 'REJECT' && pendingBreachedRules.length === 0) {
      setValidationError(language === 'es' ? 'Selecciona al menos una regla infringida.' : 'Select at least one breached rule.')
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
      breachedRules: pendingDecision === 'REJECT' ? pendingBreachedRules : [],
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

    if (isLastCase) {
      setShowNasaTlx(true)
    }
  }

  const handleNasaTlxComplete = () => {
    if (!activeDossier) return
    setShowNasaTlx(false)

    setDossierStates(prev => ({
      ...prev,
      [activeDossier.orderIndex]: { ...prev[activeDossier.orderIndex], completed: true }
    }))

    const allDone = dossiers.every(d => d.orderIndex === activeDossier.orderIndex || dossierStates[d.orderIndex]?.completed)
    if (allDone) {
      setAllCompleted(true)
    } else {
      setActiveDossierIndex(null)
    }
  }

  // ----- Render -----
  if (allCompleted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg shadow-sm p-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">{t.warmupCompletedTitle}</h1>
          <p className="text-sm text-slate-600 mt-3">{t.warmupCompletedBody}</p>
          <Link href="/" className="inline-block mt-6 bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 px-6 rounded-md">
            {t.warmupReturnHome}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Banner */}
      <div className="bg-amber-100 border-b-2 border-amber-300 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-amber-900">⚠ {t.warmupBannerTitle}</p>
            <p className="text-xs text-amber-800 mt-1">{t.warmupBannerBody}</p>
          </div>
          <Link href="/" className="text-sm text-amber-900 underline whitespace-nowrap">{t.warmupExitButton}</Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        {/* Left panel: dossier list */}
        <aside className="bg-white border border-slate-200 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3">{t.dashboardActiveDossier}</h2>
          <ul className="space-y-2">
            {dossiers.map(d => {
              const state = dossierStates[d.orderIndex]
              const isActive = activeDossier?.orderIndex === d.orderIndex
              const isCompleted = state?.completed
              return (
                <li key={d.orderIndex}>
                  <button
                    type="button"
                    onClick={() => handleSelectDossier(d.orderIndex)}
                    disabled={isCompleted}
                    className={`w-full text-left px-3 py-2 rounded-md border text-sm ${
                      isActive ? 'bg-blue-50 border-blue-300 text-blue-900' :
                      isCompleted ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' :
                      'bg-white border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-medium">{d.name}</div>
                    {isCompleted && <div className="text-xs mt-1">{t.dashboardAlreadyCompleted}</div>}
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        {/* Right: case area */}
        <main className="bg-white border border-slate-200 rounded-lg p-6">
          {!activeDossier && (
            <div className="text-sm text-slate-600">
              <p className="font-medium text-slate-800">{t.dashboardNeedDossier}</p>
              <p className="mt-2">{t.dashboardNeedDossierBody}</p>
            </div>
          )}

          {activeDossier && activeCase && activeState && (
            <div className="space-y-6">
              <header>
                <h1 className="text-xl font-bold text-slate-900">{activeDossier.name}</h1>
                <p className="text-sm text-slate-600 mt-1">{activeDossier.description}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {t.dashboardProgress}: {activeState.currentCaseIndex + 1} / {activeDossier.cases.length}
                </p>
              </header>

              <section>
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">{t.dashboardRules}</h2>
                <ol className="list-decimal pl-6 space-y-1 text-sm text-slate-700">
                  {activeDossier.rules.map(r => <li key={r.id}>{r.text}</li>)}
                </ol>
              </section>

              <section className="border-t border-slate-200 pt-4">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Case {activeCase.caseNumber}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeCase.visibleData.map((field, idx) => (
                    <div key={idx} className={`bg-slate-50 border border-slate-200 rounded-md px-3 py-2 ${field.fullWidth ? 'md:col-span-2' : ''}`}>
                      <div className="text-xs font-semibold text-slate-500 uppercase">{field.label}</div>
                      <div className="text-sm text-slate-800 mt-1 whitespace-pre-wrap">{field.value}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="border-t border-slate-200 pt-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{t.dashboardVerdict}</h2>
                <div className="flex gap-3">
                  <button type="button" onClick={() => { setPendingDecision('APPROVE'); setPendingBreachedRules([]) }}
                    className={`px-4 py-2 rounded-md border ${pendingDecision === 'APPROVE' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-300'}`}>
                    {t.dashboardApprove}
                  </button>
                  <button type="button" onClick={() => setPendingDecision('REJECT')}
                    className={`px-4 py-2 rounded-md border ${pendingDecision === 'REJECT' ? 'bg-red-600 text-white border-red-700' : 'bg-white text-slate-700 border-slate-300'}`}>
                    {t.dashboardReject}
                  </button>
                </div>

                {pendingDecision === 'REJECT' && (
                  <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    <p className="text-sm font-medium text-red-900 mb-2">{t.dashboardVerdictBreachedRulesTitle}</p>
                    <div className="space-y-1">
                      {activeDossier.rules.map(r => (
                        <label key={r.id} className="flex items-start gap-2 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={pendingBreachedRules.includes(r.id)}
                            onChange={e => {
                              setPendingBreachedRules(prev => e.target.checked ? [...prev, r.id] : prev.filter(x => x !== r.id))
                            }}
                          />
                          <span>{r.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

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

                {validationError && <p className="text-sm text-red-600">{validationError}</p>}

                <button type="button" onClick={handleSubmitCase}
                  className="bg-blue-700 hover:bg-blue-800 text-white font-medium px-4 py-2 rounded-md">
                  {t.dashboardCognitiveLoadSubmit}
                </button>
              </section>
            </div>
          )}
        </main>
      </div>

      {showNasaTlx && activeDossier && (
        <WarmupNasaTlxModal
          taskName={activeDossier.name}
          labels={t}
          onComplete={handleNasaTlxComplete}
        />
      )}
    </div>
  )
}
```

**Step 2: Commit (won't compile yet — Task 7 creates the modal)**

```bash
git add src/app/warmup/components/WarmupClient.tsx
git commit -m "feat: add warmup client component with local-state dashboard simulation"
```

---

### Task 7: Create the simplified NASA-TLX modal for warmup

**Files:**
- Create: `src/app/warmup/components/WarmupNasaTlxModal.tsx`

**Step 1: Write the modal**

```tsx
'use client'

import { useState } from 'react'
import { TRANSLATIONS } from '@/lib/i18n'

type Labels = Record<keyof typeof TRANSLATIONS['en'], string>

type Props = {
  taskName: string
  labels: Labels
  onComplete: () => void
}

const DIMENSIONS = [
  { key: 'mental', labelKey: 'tlxMental', descKey: 'tlxMentalDesc' },
  { key: 'physical', labelKey: 'tlxPhysical', descKey: 'tlxPhysicalDesc' },
  { key: 'temporal', labelKey: 'tlxTemporal', descKey: 'tlxTemporalDesc' },
  { key: 'performance', labelKey: 'tlxPerformance', descKey: 'tlxPerformanceDesc' },
  { key: 'effort', labelKey: 'tlxEffort', descKey: 'tlxEffortDesc' },
  { key: 'frustration', labelKey: 'tlxFrustration', descKey: 'tlxFrustrationDesc' }
] as const

export default function WarmupNasaTlxModal({ taskName, labels: t, onComplete }: Props) {
  const [ratings, setRatings] = useState<Record<string, number>>(
    () => Object.fromEntries(DIMENSIONS.map(d => [d.key, 5]))
  )

  const handleSubmit = () => {
    // No persistence — just close and signal completion
    onComplete()
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4 py-8 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full my-auto">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-slate-900">{t.tlxTitle}</h2>
          <p className="text-sm text-slate-600 mt-1">{t.tlxPleaseEvaluate.replace('{taskName}', taskName)}</p>
        </div>

        <div className="px-6 py-4 space-y-5 max-h-[60vh] overflow-y-auto">
          <div>
            <p className="text-sm font-semibold text-slate-800">{t.tlxPart1}</p>
            <p className="text-xs text-slate-600">{t.tlxPart1Body}</p>
          </div>

          {DIMENSIONS.map(d => (
            <div key={d.key} className="border border-slate-200 rounded-md px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">{t[d.labelKey as keyof Labels]}</p>
                <span className="text-sm font-bold text-blue-700">{ratings[d.key]}</span>
              </div>
              <p className="text-xs text-slate-600 mb-2">{t[d.descKey as keyof Labels]}</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{t.tlxLow}</span>
                <input
                  type="range" min={0} max={10} step={1}
                  value={ratings[d.key]}
                  onChange={e => setRatings(r => ({ ...r, [d.key]: Number(e.target.value) }))}
                  className="flex-1"
                />
                <span className="text-xs text-slate-500">{t.tlxHigh}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 px-6 py-4 flex justify-end">
          <button type="button" onClick={handleSubmit}
            className="bg-blue-700 hover:bg-blue-800 text-white font-medium px-6 py-2 rounded-md">
            {t.tlxSubmit}
          </button>
        </div>
      </div>
    </div>
  )
}
```

Note: We intentionally **skip Part 2 (pairwise comparisons)** of NASA-TLX in the warmup. Reason: the warmup goal is to familiarize the user with the rating sliders, not to drill the full weighting protocol. The real experiment still does Part 2 normally.

**Step 2: Verify compile**

```bash
npx tsc --noEmit
```
Expected: zero new errors.

**Step 3: Commit**

```bash
git add src/app/warmup/components/WarmupNasaTlxModal.tsx
git commit -m "feat: add simplified NASA-TLX modal for warmup (Part 1 only, no persistence)"
```

---

### Task 8: Smoke test the full warmup flow

**Step 1: Start dev server**

```bash
npm run dev
```

**Step 2: Test in English**

1. Open `http://localhost:3000/`
2. Verify the "Tutorial" button is visible above the login card
3. Click Tutorial → lands on `/warmup`
4. Verify amber banner reads "Tutorial Mode" with English body text
5. Verify left panel shows "Library Card Renewal" and "Cafeteria Discount Application"
6. Click on Library Card Renewal → see 3 rules + first case W1.1
7. Click Approve → enter Likert 5 → Confirm → moves to W1.2
8. W1.2: click Reject → check rule_2 → Likert 7 → Confirm → moves to W1.3
9. W1.3: click Reject → check rule_1 and rule_3 → Likert 8 → Confirm → NASA-TLX modal opens
10. Move sliders, submit → modal closes, dossier 1 marked completed (greyed out in left panel)
11. Click on Cafeteria Discount Application → repeat 3 cases + NASA-TLX
12. After NASA-TLX submit on dossier 2 → completion screen "Tutorial completed"
13. Click "Return to home" → back to `/`

**Step 3: Test in Spanish**

1. Switch language to ES on home page
2. Verify button now reads "Warmup"
3. Click → enter `/warmup`
4. Verify banner is in Spanish ("Modo tutorial")
5. Verify dossier 1 name is "Renovación de carnet de biblioteca"
6. Verify rules are in Spanish
7. Verify case data labels and values are in Spanish where translated
8. Run through both dossiers
9. Verify completion screen is in Spanish

**Step 4: Verify NO database writes occur**

```bash
# Check no new EndQuestionnaire / TaskSession / DossierCaseResponse rows were created
# during the warmup. Open prisma/dev.db with a SQLite viewer or:
npx prisma studio
```

Expected: counts unchanged after warmup completion.

**Step 5: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix: warmup smoke test corrections"
```

---

## Notes for the implementer

- The warmup intentionally simplifies the real experiment: no timer, no email pop-ups, no interruptions, no Outlook UI, no policy manual link, no NASA-TLX Part 2 pairwise comparisons.
- All warmup state is ephemeral. A page refresh resets progress. This is acceptable — the user is expected to complete the tutorial in one sitting.
- Real dossier translations are out of scope for this PR (tracked separately).
- Type `Labels` is reused as in the existing `EndQuestionnaireClient.tsx` — same pattern.
