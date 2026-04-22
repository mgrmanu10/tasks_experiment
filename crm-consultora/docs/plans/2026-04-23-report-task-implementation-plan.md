# Report Task Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a second experiment mode where participants review office-software console reports, write a formal support ticket, and complete 5 report cases with the same interruption, Likert, NASA-TLX, CSV, and email flow as dossiers.

**Architecture:** Keep one shared session system and extend it with a task type so dossiers and reports reuse the same timing, interruption, and export pipeline. Add parallel report models for the content and cases, then render reports in the existing dashboard as a second selector and a different center-panel layout.

**Tech Stack:** Next.js App Router, React client components, Prisma, SQLite, Tailwind CSS, Nodemailer.

---

### Task 1: Add report database models

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `prisma/seed/seed.ts`

**Step 1: Write the failing test**

```ts
// Manual schema validation target: report tables do not exist yet.
```

**Step 2: Run test to verify it fails**

Run: `npx prisma validate`
Expected: report-related schema fields and models are missing.

**Step 3: Write minimal implementation**

Add report models that mirror dossier behavior closely enough for the shared session flow:
- `Report`
- `ReportCase`
- participant-visible fields for software/context/log
- hidden metadata for report completion/export

**Step 4: Run test to verify it passes**

Run: `npx prisma validate`
Expected: PASS

**Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/seed/seed.ts
git commit -m "feat: add report task models"
```

### Task 2: Seed report content

**Files:**
- Modify: `prisma/seed/seed.ts`

**Step 1: Write the failing test**

```ts
// Manual seed target: 7 reports with 5 cases each should be inserted.
```

**Step 2: Run test to verify it fails**

Run: `npx prisma db seed`
Expected: no report rows are created yet.

**Step 3: Write minimal implementation**

Seed 7 office-software reports with 5 cases each, using the supplied technical logs and user context.

**Step 4: Run test to verify it passes**

Run: `npx prisma db seed`
Expected: PASS

**Step 5: Commit**

```bash
git add prisma/seed/seed.ts
git commit -m "feat: seed report tasks"
```

### Task 3: Extend shared task/session flow

**Files:**
- Modify: `src/app/dashboard/actions.ts`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Write the failing test**

```ts
// Manual verification: selecting a report should load a report session, preserve interruption, and reuse the same active-task behavior.
```

**Step 2: Run test to verify it fails**

Run: `npm run build`
Expected: report data and session state are not wired in yet.

**Step 3: Write minimal implementation**

Extend the active task model so the dashboard can track either dossier or report sessions with the same interrupt/resume logic.

**Step 4: Run test to verify it passes**

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/dashboard/actions.ts src/app/dashboard/page.tsx src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: support report sessions"
```

### Task 4: Build the report review UI

**Files:**
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Write the failing test**

```ts
// Manual verification: selecting a report should replace the center panel with software header, context, console block, textarea, and send button.
```

**Step 2: Run test to verify it fails**

Run: `npm run lint`
Expected: no report UI exists yet.

**Step 3: Write minimal implementation**

Render report cases with a terminal-like block and a free-text ticket composer.

**Step 4: Run test to verify it passes**

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: add report review interface"
```

### Task 5: Add report case submission and export

**Files:**
- Modify: `src/app/dashboard/actions.ts`
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Write the failing test**

```ts
// Manual verification: each report case should save the ticket text, show Likert, advance to the next case, and export into CSV.
```

**Step 2: Run test to verify it fails**

Run: `npm run build`
Expected: report case submissions and export fields are incomplete.

**Step 3: Write minimal implementation**

Store per-case ticket text and Likert, then reuse the existing NASA-TLX / media / CSV / email flow.

**Step 4: Run test to verify it passes**

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/dashboard/actions.ts src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: complete report case workflow"
```
