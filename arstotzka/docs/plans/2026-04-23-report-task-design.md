# Report Task Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a second experiment mode where participants review console reports, write a formal support ticket, and complete 5 report cases with the same interruption, Likert, NASA-TLX, CSV, and email flow as dossiers.

**Architecture:** Keep a single shared session model and extend it with a task type so dossiers and reports use the same timing, interruption, and export pipeline. Add parallel report tables for content and cases, and render reports in the existing dashboard as an additional selector and a different center-panel layout.

**Tech Stack:** Next.js App Router, React client components, Prisma, SQLite, Tailwind CSS, Nodemailer.

---

### Task 1: Add report models

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `prisma/seed/seed.ts`

**Step 1: Write the failing test**

```ts
// No automated test framework exists for schema structure here.
// Verify the schema fields required by report sessions are missing before implementation.
```

**Step 2: Run test to verify it fails**

Run: `npx prisma validate`
Expected: schema validation fails until the new report models exist.

**Step 3: Write minimal implementation**

Add `Report`, `ReportCase`, and shared response metadata needed to store:
- report title/software/context/log
- report case number
- expected case structure
- participant ticket text

**Step 4: Run test to verify it passes**

Run: `npx prisma validate`
Expected: PASS

**Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/seed/seed.ts
git commit -m "feat: add report task data models"
```

### Task 2: Seed report content

**Files:**
- Modify: `prisma/seed/seed.ts`

**Step 1: Write the failing test**

```ts
// Seed should create 7 reports with 5 cases each.
```

**Step 2: Run test to verify it fails**

Run: `npx prisma db seed`
Expected: report rows are not created yet.

**Step 3: Write minimal implementation**

Create 7 office-software reports with 5 cases each, including:
- software name
- user context
- console log
- report cases

**Step 4: Run test to verify it passes**

Run: `npx prisma db seed`
Expected: PASS

**Step 5: Commit**

```bash
git add prisma/seed/seed.ts
git commit -m "feat: seed report tasks"
```

### Task 3: Extend shared session flow

**Files:**
- Modify: `src/app/dashboard/actions.ts`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Write the failing test**

```ts
// Manual verification: opening a report should load a report session and keep interruption behavior.
```

**Step 2: Run test to verify it fails**

Run: `npm run build`
Expected: build fails or the UI cannot render report data yet.

**Step 3: Write minimal implementation**

Add support for a shared task type (`DOSSIER` / `REPORT`) and active task selection.

**Step 4: Run test to verify it passes**

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/dashboard/actions.ts src/app/dashboard/page.tsx src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: support report sessions"
```

### Task 4: Build the report UI

**Files:**
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Write the failing test**

```ts
// Manual verification: report selection should replace the center panel with log + ticket composer.
```

**Step 2: Run test to verify it fails**

Run: `npm run lint`
Expected: no report UI exists yet.

**Step 3: Write minimal implementation**

Render:
- software header
- user context
- terminal-style console block
- free-text textarea
- send ticket button

**Step 4: Run test to verify it passes**

Run: `npm run lint`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: add report review interface"
```

### Task 5: Add report case flow and export

**Files:**
- Modify: `src/app/dashboard/actions.ts`
- Modify: `src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Write the failing test**

```ts
// Manual verification: each report case should save ticket text, show Likert, advance to the next case, and export into CSV.
```

**Step 2: Run test to verify it fails**

Run: `npm run build`
Expected: export and completion flow are incomplete.

**Step 3: Write minimal implementation**

Store per-case ticket text and Likert, then reuse the same NASA-TLX / media / CSV / email flow.

**Step 4: Run test to verify it passes**

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/dashboard/actions.ts src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: complete report case workflow"
```
