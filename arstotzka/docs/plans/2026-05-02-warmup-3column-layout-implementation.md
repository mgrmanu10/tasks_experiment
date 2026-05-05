# Warmup 3-Column Layout + Dossier Timer Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Change warmup from 2-column to 3-column layout matching dashboard, add 180s dossier countdown timer, move Approve/Reject buttons to right panel.

**Architecture:** In-place modification of `WarmupClient.tsx`. Add right panel with dossier timer (useState + setInterval), case timer display, buttons, goal info. Remove verdict section from main area. All ephemeral (no DB).

**Tech Stack:** React, TypeScript, Next.js App Router, pure CSS

**Design Doc:** `docs/plans/2026-05-02-warmup-3column-layout-design.md`

---

### Task 1: Change to 3-column layout

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Change grid layout**

Find the main grid (around line 133):
```tsx
<div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
```

Change to:
```tsx
<div className="max-w-[1600px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[300px_1fr_280px] gap-6 items-start h-[calc(100vh-80px)]">
```

**Step 2: Wrap main in a flex-1 div or adjust**

The `<main>` section needs to stay as-is (it's already in the middle column).

**Step 3: Commit**

```bash
cd arstotzka; git add src/app/warmup/components/WarmupClient.tsx; git commit -m "feat(warmup): change to 3-column layout"
```

---

### Task 2: Add dossier timer state and logic

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Add dossier timer state**

After `const [ruleMarks, setRuleMarks] = useState<Record<string, 'PASS' | 'DENIED'>>({})` (around line 45), add:
```ts
const [dossierTimer, setDossierTimer] = useState(180) // 3 minutes in seconds
const [isDossierTimerRunning, setIsDossierTimerRunning] = useState(false)
```

**Step 2: Add useEffect for dossier timer countdown**

After the `caseTimer` initialization (around line 47), add:
```ts
useEffect(() => {
  if (!isDossierTimerRunning) return
  const interval = setInterval(() => {
    setDossierTimer(prev => {
      if (prev <= 1) {
        clearInterval(interval)
        return 0
      }
      return prev - 1
    })
  }, 1000)
  return () => clearInterval(interval)
}, [isDossierTimerRunning])
```

**Step 3: Start dossier timer when dossier selected**

In `handleSelectDossier`, after `caseTimer.start()`, add:
```ts
setDossierTimer(180)
setIsDossierTimerRunning(true)
```

**Step 4: Stop dossier timer when dossier completed**

In `handleNasaTlxComplete`, after `setShowNasaTlx(false)`, add:
```ts
setIsDossierTimerRunning(false)
```

**Step 5: Add formatTime helper**

After the `caseTimer` initialization, add:
```ts
const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
```

**Step 6: Commit**

```bash
cd arstotzka; git add src/app/warmup/components/WarmupClient.tsx; git commit -m "feat(warmup): add dossier timer 180s countdown"
```

---

### Task 3: Add right panel with dossier timer, case timer, buttons, goal

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Remove verdict section from main area**

In the main area, find the entire verdict section (starts with `<section className="border-t border-slate-200 pt-4 space-y-3">` around line 204, ends with `</section>`). Remove it completely.

Keep only:
- Header (name, description, progress, case time)
- Rules section
- Case data section

**Step 2: Add right panel JSX**

After the `<main>` closing tag (`</main>`) and before `{showLikertModal && ...}`, add:

```tsx
<aside className="h-full flex flex-col gap-6">
  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 relative overflow-hidden">
    {!activeDossier && <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10" />}

    <div className="grid grid-cols-1 gap-4 text-center mb-6">
      <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardTimeRemaining}</span>
        <strong className={`text-4xl font-mono font-bold tracking-tighter ${dossierTimer < 30 && isDossierTimerRunning ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
          {formatTime(dossierTimer)}
        </strong>
      </div>
      <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100 mt-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t.dashboardCaseTime}</span>
        <strong className="text-3xl font-mono font-bold tracking-tighter text-slate-800">
          {formatCaseTime(caseTimer.elapsedSeconds)}
        </strong>
      </div>
    </div>

    <div className="flex flex-col gap-4">
      <button
        onClick={() => {
          if (!canApprove) return
          setPendingDecision('APPROVE')
          caseTimer.pause()
          setShowLikertModal(true)
        }}
        disabled={!activeDossier || !isDossierTimerRunning || !canApprove}
        className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-green-500 focus:ring-offset-1 text-lg"
      >
        {t.dashboardApprove}
      </button>
      <button
        onClick={() => {
          if (!canReject) return
          setPendingDecision('REJECT')
          caseTimer.pause()
          setShowLikertModal(true)
        }}
        disabled={!activeDossier || !isDossierTimerRunning || !canReject}
        className="w-full bg-red-800 hover:bg-red-900 disabled:opacity-50 text-white font-medium py-4 rounded-md shadow-sm transition-all focus:ring-2 focus:ring-slate-700 focus:ring-offset-1 text-lg"
      >
        {t.dashboardReject}
      </button>
    </div>
  </div>

  <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
    <p className="text-sm text-blue-800 leading-relaxed">
      <strong>{t.dashboardGoalLabel}:</strong> {t.dashboardGoalBody}
    </p>
  </div>
</aside>
```

**Step 3: Update Approve/Reject buttons in main area (if any remain)**

Make sure there are no more Approve/Reject buttons in the main area (they were in the verdict section that we removed).

**Step 4: Verify the right panel renders**

Run `npm run dev` from arstotzka directory, navigate to `/warmup`:
- 3-column layout shows (left, main, right)
- Select dossier → dossier timer starts at 3:00, counts down
- Case timer shows in right panel
- Approve/Reject buttons in right panel (enabled only when conditions met)
- Goal info box at bottom of right panel

**Step 5: Commit**

```bash
cd arstotzka; git add src/app/warmup/components/WarmupClient.tsx; git commit -m "feat(warmup): add right panel with timers, buttons, goal"
```

---

### Task 4: Cleanup and final verification

**Step 1: Remove unused state**

If `pendingDecision` state is no longer needed in the main flow (it's only set in right panel buttons), we can keep it as-is.

**Step 2: Verify complete flow**

Run through full warmup:
1. Go to `/warmup`
2. Select dossier → 3-column layout, dossier timer starts at 3:00
3. Mark all rules Pass/Denied
4. Approve/Reject buttons enable in right panel
5. Click Approve/Reject → Likert modal opens, both timers pause
6. Enter Likert, confirm → case advances, timers resume
7. Dossier timer counts down from 3:00
8. Complete all 3 cases → NASA-TLX Part 1 → Part 2 → Submit
9. Dossier marked completed, dossier timer stops

**Step 3: Final commit**

```bash
cd arstotzka; git add -A; git commit -m "feat(warmup): complete 3-column layout with dossier timer - matches dashboard"
```

---

### Optional: Add overlay when dossier timer expires

**Files:**
- Modify: `src/app/warmup/components/WarmupClient.tsx`

**Step 1: Add state for timer expired toast**

After dossier timer state:
```ts
const [showTimerExpiredToast, setShowTimerExpiredToast] = useState(false)
```

**Step 2: Show toast when timer hits 0**

In the useEffect for dossier timer, when `prev <= 1`:
```ts
if (prev <= 1) {
  clearInterval(interval)
  setShowTimerExpiredToast(true)
  setTimeout(() => setShowTimerExpiredToast(false), 6000)
  return 0
}
```

**Step 3: Add toast JSX**

Before the closing `</div>` of the main return (before `{showLikertModal`):
```tsx
{showTimerExpiredToast && (
  <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[120] w-full max-w-sm animate-in slide-in-from-top-4 duration-300">
    <div className="bg-red-700 text-white rounded-xl shadow-2xl px-5 py-4 flex items-start gap-3">
      <svg className="w-5 h-5 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <div>
        <p className="font-bold text-sm">{t.dossierTimerExpiredTitle}</p>
        <p className="text-sm text-red-100 mt-0.5">{t.dossierTimerExpiredBody}</p>
      </div>
      <button
        onClick={() => setShowTimerExpiredToast(false)}
        className="ml-auto shrink-0 text-red-200 hover:text-white transition-colors"
        aria-label="Close"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  </div>
)}
```

**Step 4: Commit**

```bash
cd arstotzka; git add src/app/warmup/components/WarmupClient.tsx; git commit -m "feat(warmup): add timer expired toast when dossier timer hits 0"
```
