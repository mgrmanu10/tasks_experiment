# Bilingual Welcome Screen Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a first-screen Outlook-style welcome email with an EN/ES selector, persist the chosen language, and localize the visible app copy accordingly.

**Architecture:** Keep the app server-rendered where possible and store the language choice in a cookie so refreshes and page transitions preserve it. Use one shared translation map for all user-facing strings, and a small client-side switcher that updates the cookie and refreshes the route. The welcome screen stays on `/` and acts as the entry gate before the participant ID form.

**Tech Stack:** Next.js App Router, React, TypeScript, cookies, server components, client components.

---

### Task 1: Add shared language state

**Files:**
- Create: `src/lib/i18n.ts`
- Create: `src/components/LanguageSwitcher.tsx`
- Modify: `src/app/layout.tsx`

**Step 1: Write the language helper shape**

Define a shared `lang` type (`'en' | 'es'`), a default language of English, a translation dictionary for the first-screen copy, and helpers for reading the current language from cookies.

**Step 2: Add the switcher**

Build a small client component that lets the user choose English or Spanish, stores the selection in a cookie, and refreshes the route so server-rendered text updates immediately.

**Step 3: Wire the document language**

Update `layout.tsx` so the `<html lang>` attribute follows the selected language instead of always being `en`.

**Step 4: Verify**

Run: `npm run build`

Expected: build succeeds with the new language helper in place.

---

### Task 2: Replace the landing page with the welcome email

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: Build the email-style layout**

Turn the root page into a large mail card that visually resembles an Outlook message, with the language selector above it and the participant-facing copy inside the message body.

**Step 2: Gate the current register/login form**

Keep the existing participant ID form, but reveal it only after the participant acknowledges the welcome screen (for example with a “I am ready to begin” action). The landing email should be the first thing visible on load.

**Step 3: Keep English as the default**

If no cookie exists, render the English version of the welcome screen and the form labels.

**Step 4: Verify**

Manually open `/` and confirm the sequence is: language selector, welcome email, then the participant entry step.

---

### Task 3: Localize the visible app copy

**Files:**
- Modify: `src/app/actions.ts`
- Modify: `src/app/questionnaire/page.tsx`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/dashboard/actions.ts`
- Modify: `src/app/dashboard/components/DashboardClient.tsx`
- Modify: `src/app/dashboard/components/NasaTlxModal.tsx`
- Modify: `src/app/dashboard/components/ResetProgressButton.tsx`

**Step 1: Inventory text**

Replace hard-coded user-facing strings with lookups from the shared translation map. Keep domain data like dossier names, case numbers, and user-entered text untouched.

**Step 2: Localize auth and questionnaire flows**

Translate the login/register labels, questionnaire headings, validation messages, and redirect-facing copy.

**Step 3: Localize the dashboard UI**

Translate dashboard buttons, modal titles, helper text, status messages, and reset warnings while preserving the existing dossier workflow.

**Step 4: Verify**

Run: `npm run lint`

Expected: no ESLint errors after the text refactor.

---

### Task 4: Final verification and cleanup

**Files:**
- Review: `src/app/page.tsx`
- Review: `src/lib/i18n.ts`
- Review: `src/components/LanguageSwitcher.tsx`

**Step 1: Build and lint**

Run:

```bash
npm run build
npm run lint
```

Expected: both commands succeed.

**Step 2: Manual smoke test**

Open the app in a browser, switch between English and Spanish, refresh the page, and confirm the selection persists and the visible text stays aligned.

**Step 3: Commit**

```bash
git add docs/plans/2026-04-24-bilingual-welcome-screen.md
git commit -m "docs: plan bilingual welcome screen"
```
