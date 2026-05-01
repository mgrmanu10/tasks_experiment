# Stamp Effect Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a stamp slam animation when users click Approve or Reject buttons in the dashboard.

**Architecture:** Pure CSS keyframes animation with React state management. No external dependencies. The stamp overlay appears in the center dossier section, plays a slam animation, then disappears before the Likert modal opens.

**Tech Stack:** Next.js, React, Tailwind CSS, TypeScript

---

### Task 1: Add CSS Keyframes to globals.css

**Files:**
- Modify: `arstotzka/src/app/globals.css`

**Step 1: Add stamp animation keyframes**

Add the following to the end of `globals.css`:

```css
@keyframes stamp-slam {
  0% {
    transform: scale(3) rotate(-15deg);
    opacity: 0;
  }
  30% {
    transform: scale(0.9) rotate(3deg);
    opacity: 1;
  }
  50% {
    transform: scale(1.05) rotate(-1deg);
  }
  70% {
    transform: scale(0.98) rotate(0.5deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}

.animate-stamp-slam {
  animation: stamp-slam 0.4s ease-out forwards;
}
```

**Step 2: Verify CSS is valid**

Run: Open `globals.css` and confirm no syntax errors
Expected: File saves without errors

**Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "style: add stamp-slam keyframes animation"
```

---

### Task 2: Add Stamp State and Overlay to DashboardClient

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Add stamp state variables**

In the component, add after line 84 (before `const t = TRANSLATIONS[language]`):

```typescript
const [stampDecision, setStampDecision] = useState<'APPROVE' | 'REJECT' | null>(null)
const stampTimeoutRef = useRef<NodeJS.Timeout | null>(null)
```

**Step 2: Add stamp overlay JSX**

Add the stamp overlay inside the center section (`<section>` around line 394), before the closing `</section>` tag (around line 496). Add it just after the opening `<section>` tag or as a positioned element:

```tsx
{stampDecision && (
  <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
    <div className={`animate-stamp-slam border-4 border-dashed px-8 py-4 ${
      stampDecision === 'APPROVE'
        ? 'border-green-600 text-green-700 bg-green-50/80'
        : 'border-red-700 text-red-800 bg-red-50/80'
    }`}>
      <span className="text-4xl font-black uppercase tracking-wider" style={{ fontFamily: "'Courier New', Courier, monospace" }}>
        {stampDecision === 'APPROVE' ? 'APPROVED' : 'REJECTED'}
      </span>
    </div>
  </div>
)}
```

**Step 3: Verify component compiles**

Run: `cd arstotzka && npm run build`
Expected: Build succeeds without errors

**Step 4: Commit**

```bash
git add src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: add stamp overlay state and JSX to DashboardClient"
```

---

### Task 3: Modify openLikertModal to Show Stamp First

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/DashboardClient.tsx` (lines 199-213)

**Step 1: Replace openLikertModal function**

Replace the existing `openLikertModal` function (lines 199-213) with:

```typescript
const openLikertModal = (decision: 'APPROVE' | 'REJECT') => {
  const verdictResolution = resolveVerdictSubmission({
    verdictMode: verdictMode || 'NO_RULES_BREACHED',
    breachedRuleIds,
    availableRuleIds: selectedDossier?.rules.map(rule => rule.id) || []
  })

  if (!selectedDossier || !isTimerRunning || showExperimentCompleteModal || verdictResolution.errorKey) return

  // Show stamp first
  setStampDecision(decision)
  window.dispatchEvent(new Event('arstotzka:experiment-timer:pause'))
  setIsTimerRunning(false)

  // After animation completes, hide stamp and show modal
  stampTimeoutRef.current = setTimeout(() => {
    setStampDecision(null)
    setPendingDecision(decision)
    setLikertScaleCase10('')
    setLikertError('')
    setShowLikertModal(true)
  }, 500)
}
```

**Step 2: Clean up timeout on unmount**

Add to the useEffect cleanup (around line 162):

```typescript
useEffect(() => {
  return () => {
    if (stampTimeoutRef.current) {
      clearTimeout(stampTimeoutRef.current)
    }
  }
}, [])
```

**Step 3: Verify component compiles**

Run: `cd arstotzka && npm run build`
Expected: Build succeeds without errors

**Step 4: Commit**

```bash
git add src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: implement stamp animation before Likert modal"
```

---

### Task 4: Manual Testing

**Step 1: Start dev server**

Run: `cd arstotzka && npm run dev`
Expected: Server starts on localhost:3000

**Step 2: Test Approve flow**

1. Select a dossier
2. Choose "No rules breached" verdict mode
3. Click "APPROVE" button
4. Verify: Green "APPROVED" stamp slams down in center
5. Verify: After 500ms, stamp disappears and Likert modal appears

**Step 3: Test Reject flow**

1. Select a dossier
2. Choose "One or more rules were breached" verdict mode
3. Select at least one breached rule
4. Click "REJECT" button
5. Verify: Red "REJECTED" stamp slams down in center
6. Verify: After 500ms, stamp disappears and Likert modal appears

**Step 4: Commit final changes (if any fixes needed)**

```bash
git add -A
git commit -m "fix: adjust stamp animation timing or styling"
```
