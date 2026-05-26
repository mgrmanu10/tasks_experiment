# Dossier Display Names — Neutral Experiment Codes

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a `displayName` field to dossiers so participants see neutral codes (e.g. `Exp 24-001 IntPhD`) instead of experimental-condition codes (`1_E_NI_...`) that reveal difficulty and interleaving factors.

**Architecture:** Add a nullable `displayName` column to the `Dossier` model in Prisma, propagate it through seed data, `generate_dossiers.js`, and the full stack. The internal `name` field remains unchanged for backend filtering, tests, and DB references. All user-facing UI and export output uses `displayName || name` as fallback.

**Tech Stack:** Prisma + SQLite, Next.js (TypeScript), Node.js (JS generator)

**Mapping table:**

| Internal `name` | `displayName` |
|---|---|
| `W_T_1` | `Exp 10-001 LibCard` |
| `W_T_2` | `Exp 10-002 CafDisc` |
| `B_T_Identities` | `Exp 20-001 Identities` |
| `1_E_NI_International Mobility (Ph.D.)` | `Exp 24-001 IntPhD` |
| `1_D_NI_International Mobility (Ph.D.)` | `Exp 24-002 IntPhD` |
| `1_E_I_International Mobility (Ph.D.)` | `Exp 24-003 IntPhD` |
| `1_D_I_International Mobility (Ph.D.)` | `Exp 24-004 IntPhD` |
| `2_E_NI_Assistant Professor Contract` | `Exp 34-001 Prof` |
| `2_D_NI_Assistant Professor Contract` | `Exp 34-002 Prof` |
| `2_E_I_Assistant Professor Contract` | `Exp 34-003 Prof` |
| `2_D_I_Assistant Professor Contract` | `Exp 34-004 Prof` |
| `3_E_NI_Technology Transfer (Spin-off)` | `Exp 44-001 SpinOff` |
| `3_D_NI_Technology Transfer (Spin-off)` | `Exp 44-002 SpinOff` |
| `3_E_I_Technology Transfer (Spin-off)` | `Exp 44-003 SpinOff` |
| `3_D_I_Technology Transfer (Spin-off)` | `Exp 44-004 SpinOff` |

Warmup (in `dossiers_warmup.json`, not DB):
| Internal `name` | `displayName` |
|---|---|
| `Library Card Renewal` | `Exp 10-001 LibCard` |
| `Cafeteria Discount Application` | `Exp 10-002 CafDisc` |

---

### Task 1: Update Prisma schema — add displayName column

**Files:**
- Modify: `arstotzka/prisma/schema.prisma:28-38`

**Step 1: Add field to Dossier model**

Add `displayName String?` after the `name` field (line 31):

```prisma
model Dossier {
  id          String              @id @default(cuid())
  name        String              @unique
  displayName String?
  description String?
  ...
}
```

**Step 2: Generate migration**

```bash
npx prisma migrate dev --name add_dossier_display_name
```
Workdir: `arstotzka`
Expected: creates migration file, no errors.

**Step 3: Commit**

```bash
git add arstotzka/prisma/schema.prisma arstotzka/prisma/migrations/
git commit -m "feat: add displayName column to Dossier model"
```

---

### Task 2: Add displayName to generate_dossiers.js

**Files:**
- Modify: `generate_dossiers.js:1576-1711` (buildDossier function and calls)
- Modify: `generate_dossiers.js:1732-1755` (all buildDossier calls)

**Step 1: Update buildDossier to accept and include displayName**

At line 1576, change signature:
```js
function buildDossier(orderIndex, name, displayName, descKey, rules, casesData) {
```

In the return object at line 1700, add after `name`:
```js
return {
    orderIndex,
    name,
    displayName,
    description: d.en,
    ...
};
```

**Step 2: Update all 12 buildDossier calls**

Lines 1732-1755, add displayName as third argument:

```js
// Conv 1 — IntPhD (24-001 to 24-004)
result.push(buildDossier(3, "1_E_NI_International Mobility (Ph.D.)", "Exp 24-001 IntPhD", null, c1easy, c1["1_E_NI_International Mobility (Ph.D.)"]));
result.push(buildDossier(4, "1_D_NI_International Mobility (Ph.D.)", "Exp 24-002 IntPhD", null, c1hard, c1["1_D_NI_International Mobility (Ph.D.)"]));
result.push(buildDossier(5, "1_E_I_International Mobility (Ph.D.)", "Exp 24-003 IntPhD", null, c1easy, c1["1_E_I_International Mobility (Ph.D.)"]));
result.push(buildDossier(6, "1_D_I_International Mobility (Ph.D.)", "Exp 24-004 IntPhD", null, c1hard, c1["1_D_I_International Mobility (Ph.D.)"]));

// Conv 2 — Prof (34-001 to 34-004)
result.push(buildDossier(7, "2_E_NI_Assistant Professor Contract", "Exp 34-001 Prof", null, c2easy, c2["2_E_NI_Assistant Professor Contract"]));
result.push(buildDossier(8, "2_D_NI_Assistant Professor Contract", "Exp 34-002 Prof", null, c2hard, c2["2_D_NI_Assistant Professor Contract"]));
result.push(buildDossier(9, "2_E_I_Assistant Professor Contract", "Exp 34-003 Prof", null, c2easy, c2["2_E_I_Assistant Professor Contract"]));
result.push(buildDossier(10, "2_D_I_Assistant Professor Contract", "Exp 34-004 Prof", null, c2hard, c2["2_D_I_Assistant Professor Contract"]));

// Conv 3 — SpinOff (44-001 to 44-004)
result.push(buildDossier(11, "3_E_NI_Technology Transfer (Spin-off)", "Exp 44-001 SpinOff", null, c3easy, c3["3_E_NI_Technology Transfer (Spin-off)"]));
result.push(buildDossier(12, "3_D_NI_Technology Transfer (Spin-off)", "Exp 44-002 SpinOff", null, c3hard, c3["3_D_NI_Technology Transfer (Spin-off)"]));
result.push(buildDossier(13, "3_E_I_Technology Transfer (Spin-off)", "Exp 44-003 SpinOff", null, c3easy, c3["3_E_I_Technology Transfer (Spin-off)"]));
result.push(buildDossier(14, "3_D_I_Technology Transfer (Spin-off)", "Exp 44-004 SpinOff", null, c3hard, c3["3_D_I_Technology Transfer (Spin-off)"]));
```

**Step 3: Commit**
```bash
git add generate_dossiers.js
git commit -m "feat: add displayName to dossier generation"
```

---

### Task 3: Regenerate dossiers.json and add displayName to non-generated entries

**Files:**
- Modify: `arstotzka/prisma/seed/seed_data/dossiers.json`
- Run: `generate_dossiers.js`

**Step 1: Manually add displayName to W_T_1, W_T_2, B_T_Identities in dossiers.json**

The first 3 entries in `dossiers.json` are preserved by `generate_dossiers.js` (`existing.slice(0, 3)`). Add `displayName` to each:

- orderIndex 0 (W_T_1): add `"displayName": "Exp 10-001 LibCard",` after its `"name"` line
- orderIndex 1 (W_T_2): add `"displayName": "Exp 10-002 CafDisc",` after its `"name"` line
- orderIndex 2 (B_T_Identities): add `"displayName": "Exp 20-001 Identities",` after its `"name"` line

**Step 2: Run the generator to rebuild experimental entries**

```bash
node generate_dossiers.js
```
Expected: regenerates `arstotzka/prisma/seed/seed_data/dossiers.json` with all 15 entries having `displayName`.

**Step 3: Verify the output**

```bash
node -e "const d = require('./arstotzka/prisma/seed/seed_data/dossiers.json'); console.log(d.map(e => e.displayName || 'MISSING').join('\n'))"
```

**Step 4: Commit**
```bash
git add arstotzka/prisma/seed/seed_data/dossiers.json
git commit -m "feat: add displayName to all dossiers seed data"
```

---

### Task 4: Add displayName to dossiers_warmup.json

**Files:**
- Modify: `arstotzka/prisma/seed/seed_data/dossiers_warmup.json`

**Step 1: Add displayName to both warmup entries**

- "Library Card Renewal": add `"displayName": "Exp 10-001 LibCard",` after `"name"` line
- "Cafeteria Discount Application": add `"displayName": "Exp 10-002 CafDisc",` after `"name"` line

**Step 2: Commit**
```bash
git add arstotzka/prisma/seed/seed_data/dossiers_warmup.json
git commit -m "feat: add displayName to warmup dossiers data"
```

---

### Task 5: Update seed script to include displayName

**Files:**
- Modify: `arstotzka/prisma/seed/seed.ts:17-25`

**Step 1: Add displayName to the create call**

```ts
const dossier = await prisma.dossier.create({
  data: {
    name: dossierData.name,
    displayName: dossierData.displayName || null,
    description: dossierData.description,
    rules: JSON.stringify(dossierData.rules),
    orderIndex: dossierData.orderIndex,
    timeLimit: 180
  }
})
```

**Step 2: Run seed to verify**

```bash
npx prisma db seed
```
Workdir: `arstotzka`

**Step 3: Commit**
```bash
git add arstotzka/prisma/seed/seed.ts
git commit -m "feat: seed displayName into database"
```

---

### Task 6: Update DashboardClient.tsx — use displayName in UI

**Files:**
- Modify: `arstotzka/src/app/dashboard/components/DashboardClient.tsx`

**Step 1: Add displayName to Dossier type (line 39)**

```tsx
type Dossier = {
  id: string
  name: string
  displayName?: string | null
  description?: string | null
  rules: Rule[]
  cases: DossierCase[]
}
```

**Step 2: Update currentTaskLabel (line 501)**

```tsx
const currentTaskLabel = selectedDossier?.displayName || selectedDossier?.name
```

**Step 3: Update dropdown option text (line 579)**

```tsx
{d.displayName || d.name}{labelExtra}
```

**Step 4: Update rules header (line 588)**

```tsx
<h3 className="font-medium text-slate-900 mb-3">{selectedDossier.displayName || selectedDossier.name} {t.dashboardRules}</h3>
```

**Step 5: Update NasaTlxModal taskName prop (line 817)**

```tsx
taskName={selectedDossier.displayName || selectedDossier.name}
```

**Step 6: Update confirmation modal text (line 914)**

```tsx
{(() => { const d = dossiers.find(d => d.id === pendingDossierId); return t.dashboardConfirmSelected.replace('{name}', d?.displayName || d?.name || ''); })()}
```

**Step 7: Commit**
```bash
git add arstotzka/src/app/dashboard/components/DashboardClient.tsx
git commit -m "feat: use displayName in dashboard UI instead of internal name"
```

---

### Task 7: Update scoring.ts — use displayName in per-dossier results

**Files:**
- Modify: `arstotzka/src/lib/scoring.ts`

**Step 1: Select displayName in dossier query (line 81)**

```ts
const dossiers = await prisma.dossier.findMany({
    select: { id: true, name: true, displayName: true, orderIndex: true, cases: { select: { id: true } } },
    orderBy: { orderIndex: 'asc' }
})
```

**Step 2: Use displayName in perDossier (line 131)**

```ts
dossierName: d.displayName || d.name,
```

**Step 3: Commit**
```bash
git add arstotzka/src/lib/scoring.ts
git commit -m "feat: use displayName in scoring results"
```

---

### Task 8: Update dashboard/actions.ts — use displayName in user-visible outputs

**Files:**
- Modify: `arstotzka/src/app/dashboard/actions.ts`

**Step 1: Update dossierName in CSV row content (around line 606)**

Change `dossier.name` to `dossier.displayName || dossier.name` in the CSV row template literal.

**Step 2: Update CSV filename (around line 655)**

Change:
```ts
generatedFileName = `${user.username}_${dossier.name.replace(/\s+/g, '_')}_results.csv`
```
To:
```ts
generatedFileName = `${user.username}_${(dossier.displayName || dossier.name).replace(/\s+/g, '_')}_results.csv`
```

**Step 3: Update dossierName in per-dossier export data (around line 742)**

Change:
```ts
dossierName: dossier.name,
```
To:
```ts
dossierName: dossier.displayName || dossier.name,
```

**Step 4: Commit**
```bash
git add arstotzka/src/app/dashboard/actions.ts
git commit -m "feat: use displayName in dashboard exports and scoring"
```

---

### Task 9: Update end-questionnaire/actions.ts — use displayName in exports

**Files:**
- Modify: `arstotzka/src/app/end-questionnaire/actions.ts`

**Step 1: Update dossierName at line 178**

```ts
dossierName: dossier.displayName || dossier.name,
```

**Step 2: Update dossierName at line 422**

```ts
dossierName: dossier.displayName || dossier.name,
```

**Step 3: Commit**
```bash
git add arstotzka/src/app/end-questionnaire/actions.ts
git commit -m "feat: use displayName in end-questionnaire exports"
```

---

### Task 10: Update warmup/data.ts — pass displayName through

**Files:**
- Modify: `arstotzka/src/app/warmup/data.ts`

**Step 1: Add displayName to types**

In `RawDossier` type (line 28), add after `name`:
```ts
displayName?: string
```

In `WarmupDossier` type (line 12), add after `name`:
```ts
displayName?: string
```

**Step 2: Pass displayName through localizeWarmupDossier (line 52)**

Add to the return object inside `localizeWarmupDossier`:
```ts
displayName: raw.displayName,
```

**Step 3: Commit**
```bash
git add arstotzka/src/app/warmup/data.ts
git commit -m "feat: pass displayName through warmup dossier localization"
```

---

### Task 11: Final verification

**No files to modify — verification only.**

**Step 1: Type-check the project**

```bash
npx tsc --noEmit
```
Workdir: `arstotzka`
Expected: no errors.

**Step 2: Run tests (if any exist)**

```bash
npm test
```
Workdir: `arstotzka`

**Step 3: Build the app**

```bash
npm run build
```
Workdir: `arstotzka`
Expected: builds successfully.

**Step 4: Verify seed works fresh**

```bash
npx prisma db push --force-reset && npx prisma db seed
```
Workdir: `arstotzka`

**Step 5: Quick DB check**

```bash
npx prisma studio
```
Workdir: `arstotzka`
Open studio and verify all dossiers have `displayName` field populated correctly per the mapping table.

**Step 6: Commit**

```bash
git commit --allow-empty -m "chore: verified build and seed after displayName changes"
```
