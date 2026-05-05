# Warmup 3-Column Layout + Dossier Timer Design

**Date:** 2026-05-02  
**Branch:** `score_logic`  
**Status:** Approved  

## Problem

The warmup currently uses a 2-column layout `[280px 1fr]`, with Approve/Reject buttons in the main area. The dashboard uses a 3-column layout `[300px 1fr 280px]` with buttons in the right panel. Users see a different layout in warmup vs experiment. Also, warmup lacks a dossier timer (dashboard has a 3min countdown per dossier).

## Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Layout | 3 columns `[300px 1fr 280px]` | Match dashboard exactly |
| Dossier timer | 180s countdown, ephemeral | Users get familiar with timer pressure |
| Approve/Reject buttons | Move to right panel | Match dashboard UX |
| Verdict section in main | Remove | Buttons move to right panel |
| Goal info box | Add to right panel | Match dashboard |
| DB persistence | None | Everything remains ephemeral |

## Changes

### 1. Layout change

**File:** `src/app/warmup/components/WarmupClient.tsx`

Change grid layout:
- From: `grid-cols-1 lg:grid-cols-[280px_1fr]`
- To: `grid-cols-1 lg:grid-cols-[300px_1fr_280px]`

### 2. Add dossier timer state and logic

**New state:**
```ts
const [dossierTimer, setDossierTimer] = useState(180) // 3 minutes in seconds
const [isDossierTimerRunning, setIsDossierTimerRunning] = useState(false)
```

**Dossier timer countdown:**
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

**Start timer when dossier selected:**
```ts
// In handleSelectDossier, after:
setDossierTimer(180)
setIsDossierTimerRunning(true)
```

**Stop timer when dossier completed:**
```ts
// In handleNasaTlxComplete, add:
setIsDossierTimerRunning(false)
```

**Format dossier timer:** `MM:SS` (use same format as dashboard's `formatTime` function)

### 3. Add right panel (new `<aside>`)

After the `<main>` section and before `{showLikertModal && ...}`:

```tsx
<aside className="h-full flex flex-col gap-6">
  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 relative overflow-hidden">
    {!activeDossier && <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10" />}

    <div className="grid grid-cols-1 gap-4 text-center mb-6">
      <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
          {t.dashboardTimeRemaining}
        </span>
        <strong className={`text-4xl font-mono font-bold tracking-tighter ${
          dossierTimer < 30 && isDossierTimerRunning ? 'text-red-600 animate-pulse' : 'text-slate-800'
        }`}>
          {formatTime(dossierTimer)}
        </strong>
      </div>
      <div className="flex flex-col items-center p-4 bg-slate-50 rounded-lg border border-slate-100 mt-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
          {t.dashboardCaseTime}
        </span>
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

### 4. Remove verdict section from main area

Remove the entire verdict section (`<section className="border-t border-slate-200 pt-4 space-y-3">` to `</section>`) from the main area, since buttons are now in the right panel.

Keep in main area:
- Header (name, description, progress, case time)
- Rules list
- Case data fields

### 5. Add `formatTime` helper

Add inside the component (or import from dashboard):
```ts
const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
```

## Files to Modify

| File | Change |
|------|--------|
| `src/app/warmup/components/WarmupClient.tsx` | Major: layout change, add right panel, dossier timer, move buttons |

## Files Unchanged

- `src/app/warmup/components/WarmupNasaTlxModal.tsx` (already updated)
- `src/app/warmup/data.ts`
- `src/lib/i18n.ts` (keys already exist)
