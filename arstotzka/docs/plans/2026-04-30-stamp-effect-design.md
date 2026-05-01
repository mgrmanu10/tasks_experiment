# Stamp Effect Design for Approve/Reject Buttons

## Overview
Add a stamp animation effect when users click the Approve or Reject buttons in the dashboard. The stamp slams down on the dossier/content area with a slam animation, then disappears before the Likert modal appears.

## Animation Details

### CSS Keyframes (globals.css)
```css
@keyframes stamp-slam {
  0% { transform: scale(3) rotate(-15deg); opacity: 0; }
  30% { transform: scale(0.9) rotate(3deg); opacity: 1; }
  50% { transform: scale(1.05) rotate(-1deg); }
  70% { transform: scale(0.98) rotate(0.5deg); }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}
.animate-stamp-slam { animation: stamp-slam 0.4s ease-out forwards; }
```

### Stamp Overlay
- Positioned absolute in the center section (`section` at line 394 in DashboardClient.tsx)
- Shows "APPROVED" (green: `border-green-600 text-green-700 bg-green-50`) or "REJECTED" (red: `border-red-700 text-red-800 bg-red-50`)
- Stamp-style appearance:
  - Dashed/rough border using `border-4 border-dashed`
  - Uppercase bold text (`text-4xl font-black uppercase tracking-wider`)
  - Semi-transparent background
  - Font stack: `'Courier New', Courier, monospace` (typewriter stamp look)
- Plays slam animation on appear

## Integration Flow
1. User clicks Approve (`openLikertModal('APPROVE')`) or Reject (`openLikertModal('REJECT')`)
2. Before opening modal:
   - Set `stampDecision` state to 'APPROVE' or 'REJECT'
   - Stamp overlay appears with animation (500ms)
3. After animation completes:
   - Hide stamp (set `stampDecision` to null)
   - Open Likert modal (call `setShowLikertModal(true)`)

## Files to Modify
- `arstotzka/src/app/globals.css` - add keyframes and animation class
- `arstotzka/src/app/dashboard/components/DashboardClient.tsx`:
  - Add `stampDecision` state (`'APPROVE' | 'REJECT' | null`)
  - Add `stampTimeoutRef` to manage animation timing
  - Modify `openLikertModal` to show stamp first, then modal
  - Add stamp overlay JSX in the center section

## Technical Decisions
- **Approach**: Pure CSS/Tailwind keyframes (no dependencies)
- **Why**: Lightweight, no bundle impact, fits existing Tailwind setup
- **Animation timing**: 400ms slam + 100ms pause = 500ms total before modal
