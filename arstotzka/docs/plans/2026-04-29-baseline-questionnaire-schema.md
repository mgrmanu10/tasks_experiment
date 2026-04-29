# Baseline Questionnaire Schema Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extract baseline questionnaire option values into a `schema.ts` file, convert `gender` and `study` from free-text inputs to typed selects, fix the `Time_Since_*` radio bug (currently saves Spanish text in DB if user picked ES), and add the necessary i18n keys for both English and Spanish.

**Architecture:** Mirror the `end-questionnaire/schema.ts` pattern. DB values are always the English strings defined in `schema.ts`. Display labels are always looked up from `i18n.ts` via a translation key. `page.tsx` iterates schema arrays to render `<option>` and `<input type="radio">` elements — no option text or value is ever hardcoded in JSX.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Prisma, custom i18n via `src/lib/i18n.ts`

---

### Task 1: Create `questionnaire/schema.ts`

**Files:**
- Create: `arstotzka/src/app/questionnaire/schema.ts`

**Step 1: Create the file with all option constants**

```typescript
export const GENDER_OPTIONS = ['Male', 'Female'] as const
export type Gender = typeof GENDER_OPTIONS[number]

export const STUDIES_OPTIONS = [
  'Arts and Humanities (History, Philosophy, Art, Literature)',
  'Social and Behavioral Sciences (Psychology, Sociology, Politics)',
  'Business, Administration, and Law (Economics, Management, Law)',
  'Natural and Exact Sciences (Physics, Mathematics, Chemistry, Biology)',
  'Engineering, Technology, and Architecture',
  'Computer Science and Information Technology',
  'Health Sciences and Medicine (Medicine, Nursing, Pharmacy)',
  'Education and Teaching',
  'Agriculture, Forestry, and Veterinary',
  'Services, Tourism, and Hospitality',
  'Vocational Training / Trade School',
  'High School / Secondary Education',
  'Other',
  'None / Not Applicable',
] as const
export type Studies = typeof STUDIES_OPTIONS[number]

export const COMPUTER_USE_OPTIONS = ['Rarely', 'Occasionally', 'Sometimes', 'Frequently', 'Usually'] as const
export type ComputerUse = typeof COMPUTER_USE_OPTIONS[number]

export const DOMINANT_HAND_OPTIONS = ['Right', 'Left', 'Ambidextrous'] as const
export type DominantHand = typeof DOMINANT_HAND_OPTIONS[number]

export const WEAR_GLASSES_OPTIONS = ['Yes', 'No'] as const
export type WearGlasses = typeof WEAR_GLASSES_OPTIONS[number]

export const DROWSINESS_OPTIONS = [
  'Not Drowsy',
  'Slightly Drowsy',
  'Moderately Drowsy',
  'Significantly Drowsy',
  'Extremely Drowsy',
] as const
export type Drowsiness = typeof DROWSINESS_OPTIONS[number]

export const HUNGER_OPTIONS = [
  'Not Hungry',
  'Slightly Hungry',
  'Moderately Hungry',
  'Significantly Hungry',
  'Extremely Hungry',
] as const
export type Hunger = typeof HUNGER_OPTIONS[number]

export const ACTIVITY_INTERVAL_OPTIONS = [
  '< 15 min',
  '15-30 min',
  '30-60 min',
  '1-2 hours',
  '2-3 hours',
  '>3 hours / never',
] as const
export type ActivityInterval = typeof ACTIVITY_INTERVAL_OPTIONS[number]
```

These canonical English strings match the existing `questionnaireIntervalLess15` … `questionnaireIntervalMore3` values in `TRANSLATIONS.en` exactly, so no new i18n keys are needed for activity intervals — the existing keys are reused as the translation labels.

**Step 2: Verify the file was saved correctly**

Open `arstotzka/src/app/questionnaire/schema.ts` and confirm all 8 exports are present.

**Step 3: Commit**

```bash
git add arstotzka/src/app/questionnaire/schema.ts
git commit -m "feat: add baseline questionnaire schema.ts with typed option constants"
```

---

### Task 2: Add i18n keys for gender options

**Files:**
- Modify: `arstotzka/src/lib/i18n.ts`

**Step 1: Add English gender keys to the `en` block**

In the `en` object, after `questionnaireGender: 'Gender',` add:

```typescript
questionnaireGenderMale: 'Male',
questionnaireGenderFemale: 'Female',
```

**Step 2: Add Spanish gender keys to the `es` block**

In the `es` object, after `questionnaireGender: 'Género',` add:

```typescript
questionnaireGenderMale: 'Masculino',
questionnaireGenderFemale: 'Femenino',
```

**Step 3: Verify TypeScript still compiles**

Run:
```bash
npx tsc --noEmit
```
Expected: No errors. (Run from `arstotzka/` directory.)

**Step 4: Commit**

```bash
git add arstotzka/src/lib/i18n.ts
git commit -m "feat: add i18n keys for gender select options (en + es)"
```

---

### Task 3: Add i18n keys for studies options

**Files:**
- Modify: `arstotzka/src/lib/i18n.ts`

**Step 1: Add English studies keys to the `en` block**

In the `en` object, after `questionnaireStudy: 'Study',` add:

```typescript
questionnaireStudiesArts: 'Arts and Humanities (History, Philosophy, Art, Literature)',
questionnaireStudiesSocial: 'Social and Behavioral Sciences (Psychology, Sociology, Politics)',
questionnaireStudiesBusiness: 'Business, Administration, and Law (Economics, Management, Law)',
questionnaireStudiesNatural: 'Natural and Exact Sciences (Physics, Mathematics, Chemistry, Biology)',
questionnaireStudiesEngineering: 'Engineering, Technology, and Architecture',
questionnaireStudiesComputer: 'Computer Science and Information Technology',
questionnaireStudiesHealth: 'Health Sciences and Medicine (Medicine, Nursing, Pharmacy)',
questionnaireStudiesEducation: 'Education and Teaching',
questionnaireStudiesAgriculture: 'Agriculture, Forestry, and Veterinary',
questionnaireStudiesServices: 'Services, Tourism, and Hospitality',
questionnaireStudiesVocational: 'Vocational Training / Trade School',
questionnaireStudiesHighSchool: 'High School / Secondary Education',
questionnaireStudiesOther: 'Other',
questionnaireStudiesNone: 'None / Not Applicable',
```

**Step 2: Add Spanish studies keys to the `es` block**

In the `es` object, after `questionnaireStudy: 'Estudios',` add:

```typescript
questionnaireStudiesArts: 'Artes y Humanidades (Historia, Filosofía, Arte, Literatura)',
questionnaireStudiesSocial: 'Ciencias Sociales y del Comportamiento (Psicología, Sociología, Política)',
questionnaireStudiesBusiness: 'Empresariales, Administración y Derecho (Economía, Gestión, Derecho)',
questionnaireStudiesNatural: 'Ciencias Naturales y Exactas (Física, Matemáticas, Química, Biología)',
questionnaireStudiesEngineering: 'Ingeniería, Tecnología y Arquitectura',
questionnaireStudiesComputer: 'Informática y Tecnologías de la Información',
questionnaireStudiesHealth: 'Ciencias de la Salud y Medicina (Medicina, Enfermería, Farmacia)',
questionnaireStudiesEducation: 'Educación y Docencia',
questionnaireStudiesAgriculture: 'Agricultura, Silvicultura y Veterinaria',
questionnaireStudiesServices: 'Servicios, Turismo y Hostelería',
questionnaireStudiesVocational: 'Formación Profesional / Ciclos Formativos',
questionnaireStudiesHighSchool: 'Bachillerato / Educación Secundaria',
questionnaireStudiesOther: 'Otro',
questionnaireStudiesNone: 'Sin estudios / No aplicable',
```

**Step 3: Verify TypeScript still compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 4: Commit**

```bash
git add arstotzka/src/lib/i18n.ts
git commit -m "feat: add i18n keys for studies select options (en + es)"
```

---

### Task 4: Create a mapping from schema values to translation keys

This task adds a helper lookup map inside `schema.ts` (or a new helper) so that `page.tsx` can resolve the correct `TranslationKey` for each option value without any hardcoded logic in the JSX.

**Files:**
- Modify: `arstotzka/src/app/questionnaire/schema.ts`

**Step 1: Add translation key maps at the bottom of `schema.ts`**

```typescript
import type { TranslationKey } from '@/lib/i18n'

export const GENDER_TRANSLATION_KEYS: Record<Gender, TranslationKey> = {
  Male: 'questionnaireGenderMale',
  Female: 'questionnaireGenderFemale',
}

export const STUDIES_TRANSLATION_KEYS: Record<Studies, TranslationKey> = {
  'Arts and Humanities (History, Philosophy, Art, Literature)': 'questionnaireStudiesArts',
  'Social and Behavioral Sciences (Psychology, Sociology, Politics)': 'questionnaireStudiesSocial',
  'Business, Administration, and Law (Economics, Management, Law)': 'questionnaireStudiesBusiness',
  'Natural and Exact Sciences (Physics, Mathematics, Chemistry, Biology)': 'questionnaireStudiesNatural',
  'Engineering, Technology, and Architecture': 'questionnaireStudiesEngineering',
  'Computer Science and Information Technology': 'questionnaireStudiesComputer',
  'Health Sciences and Medicine (Medicine, Nursing, Pharmacy)': 'questionnaireStudiesHealth',
  'Education and Teaching': 'questionnaireStudiesEducation',
  'Agriculture, Forestry, and Veterinary': 'questionnaireStudiesAgriculture',
  'Services, Tourism, and Hospitality': 'questionnaireStudiesServices',
  'Vocational Training / Trade School': 'questionnaireStudiesVocational',
  'High School / Secondary Education': 'questionnaireStudiesHighSchool',
  Other: 'questionnaireStudiesOther',
  'None / Not Applicable': 'questionnaireStudiesNone',
}

export const COMPUTER_USE_TRANSLATION_KEYS: Record<ComputerUse, TranslationKey> = {
  Rarely: 'questionnaireRarely',
  Occasionally: 'questionnaireOccasionally',
  Sometimes: 'questionnaireSometimes',
  Frequently: 'questionnaireFrequently',
  Usually: 'questionnaireUsually',
}

export const DOMINANT_HAND_TRANSLATION_KEYS: Record<DominantHand, TranslationKey> = {
  Right: 'questionnaireRight',
  Left: 'questionnaireLeft',
  Ambidextrous: 'questionnaireAmbidextrous',
}

export const WEAR_GLASSES_TRANSLATION_KEYS: Record<WearGlasses, TranslationKey> = {
  Yes: 'questionnaireYes',
  No: 'questionnaireNo',
}

export const DROWSINESS_TRANSLATION_KEYS: Record<Drowsiness, TranslationKey> = {
  'Not Drowsy': 'questionnaireNotDrowsy',
  'Slightly Drowsy': 'questionnaireSlightlyDrowsy',
  'Moderately Drowsy': 'questionnaireModeratelyDrowsy',
  'Significantly Drowsy': 'questionnaireSignificantlyDrowsy',
  'Extremely Drowsy': 'questionnaireExtremelyDrowsy',
}

export const HUNGER_TRANSLATION_KEYS: Record<Hunger, TranslationKey> = {
  'Not Hungry': 'questionnaireNotHungry',
  'Slightly Hungry': 'questionnaireSlightlyHungry',
  'Moderately Hungry': 'questionnaireModeratelyHungry',
  'Significantly Hungry': 'questionnaireSignificantlyHungry',
  'Extremely Hungry': 'questionnaireExtremelyHungry',
}

export const ACTIVITY_INTERVAL_TRANSLATION_KEYS: Record<ActivityInterval, TranslationKey> = {
  '< 15 min': 'questionnaireIntervalLess15',
  '15-30 min': 'questionnaireInterval15To30',
  '30-60 min': 'questionnaireInterval30To60',
  '1-2 hours': 'questionnaireInterval1To2',
  '2-3 hours': 'questionnaireInterval2To3',
  '>3 hours / never': 'questionnaireIntervalMore3',
}
```

**Step 2: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors. If there are errors about circular imports (i18n imports from schema or vice versa), note that `schema.ts` only imports the `TranslationKey` **type** (erased at runtime), so there is no circular dependency.

**Step 3: Commit**

```bash
git add arstotzka/src/app/questionnaire/schema.ts
git commit -m "feat: add translation key maps to baseline questionnaire schema"
```

---

### Task 5: Update `page.tsx` to use schema + convert gender and study to selects

**Files:**
- Modify: `arstotzka/src/app/questionnaire/page.tsx`

**Step 1: Add schema imports at the top of `page.tsx`**

After the existing imports, add:

```typescript
import {
  GENDER_OPTIONS, GENDER_TRANSLATION_KEYS,
  STUDIES_OPTIONS, STUDIES_TRANSLATION_KEYS,
  COMPUTER_USE_OPTIONS, COMPUTER_USE_TRANSLATION_KEYS,
  DOMINANT_HAND_OPTIONS, DOMINANT_HAND_TRANSLATION_KEYS,
  WEAR_GLASSES_OPTIONS, WEAR_GLASSES_TRANSLATION_KEYS,
  DROWSINESS_OPTIONS, DROWSINESS_TRANSLATION_KEYS,
  HUNGER_OPTIONS, HUNGER_TRANSLATION_KEYS,
  ACTIVITY_INTERVAL_OPTIONS,
} from './schema'
```

**Step 2: Replace the `gender` text input with a select**

Find this block (around line 67-69):
```tsx
<div>
  <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireGender}</label>
  <input type="text" id="gender" name="gender" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
</div>
```

Replace with:
```tsx
<div>
  <label htmlFor="gender" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireGender}</label>
  <select id="gender" name="gender" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
    <option value="">{t.questionnaireComputerPlaceholder}</option>
    {GENDER_OPTIONS.map((opt) => (
      <option key={opt} value={opt}>{t[GENDER_TRANSLATION_KEYS[opt]]}</option>
    ))}
  </select>
</div>
```

**Step 3: Replace the `study` text input with a select**

Find this block (around line 70-73):
```tsx
<div>
  <label htmlFor="study" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireStudy}</label>
  <input type="text" id="study" name="study" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500" />
</div>
```

Replace with:
```tsx
<div>
  <label htmlFor="study" className="block text-sm font-medium text-slate-700 mb-1">{t.questionnaireStudy}</label>
  <select id="study" name="study" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
    <option value="">{t.questionnaireComputerPlaceholder}</option>
    {STUDIES_OPTIONS.map((opt) => (
      <option key={opt} value={opt}>{t[STUDIES_TRANSLATION_KEYS[opt]]}</option>
    ))}
  </select>
</div>
```

**Step 4: Replace the `computerUse` select with schema-driven version**

Find the block (around line 86-93):
```tsx
<select name="computerUse" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  <option value="Rarely">{t.questionnaireRarely}</option>
  <option value="Occasionally">{t.questionnaireOccasionally}</option>
  <option value="Sometimes">{t.questionnaireSometimes}</option>
  <option value="Frequently">{t.questionnaireFrequently}</option>
  <option value="Usually">{t.questionnaireUsually}</option>
</select>
```

Replace with:
```tsx
<select name="computerUse" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  {COMPUTER_USE_OPTIONS.map((opt) => (
    <option key={opt} value={opt}>{t[COMPUTER_USE_TRANSLATION_KEYS[opt]]}</option>
  ))}
</select>
```

**Step 5: Replace the `dominantHand` select with schema-driven version**

Find (around line 99-104):
```tsx
<select name="dominantHand" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  <option value="Right">{t.questionnaireRight}</option>
  <option value="Left">{t.questionnaireLeft}</option>
  <option value="Ambidextrous">{t.questionnaireAmbidextrous}</option>
</select>
```

Replace with:
```tsx
<select name="dominantHand" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  {DOMINANT_HAND_OPTIONS.map((opt) => (
    <option key={opt} value={opt}>{t[DOMINANT_HAND_TRANSLATION_KEYS[opt]]}</option>
  ))}
</select>
```

**Step 6: Replace the `wearGlasses` select with schema-driven version**

Find (around line 108-113):
```tsx
<select name="wearGlasses" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  <option value="Yes">{t.questionnaireYes}</option>
  <option value="No">{t.questionnaireNo}</option>
</select>
```

Replace with:
```tsx
<select name="wearGlasses" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  {WEAR_GLASSES_OPTIONS.map((opt) => (
    <option key={opt} value={opt}>{t[WEAR_GLASSES_TRANSLATION_KEYS[opt]]}</option>
  ))}
</select>
```

**Step 7: Replace the `drowsiness` select with schema-driven version**

Find (around line 118-126):
```tsx
<select name="drowsiness" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  <option value="Not Drowsy">{t.questionnaireNotDrowsy}</option>
  <option value="Slightly Drowsy">{t.questionnaireSlightlyDrowsy}</option>
  <option value="Moderately Drowsy">{t.questionnaireModeratelyDrowsy}</option>
  <option value="Significantly Drowsy">{t.questionnaireSignificantlyDrowsy}</option>
  <option value="Extremely Drowsy">{t.questionnaireExtremelyDrowsy}</option>
</select>
```

Replace with:
```tsx
<select name="drowsiness" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  {DROWSINESS_OPTIONS.map((opt) => (
    <option key={opt} value={opt}>{t[DROWSINESS_TRANSLATION_KEYS[opt]]}</option>
  ))}
</select>
```

**Step 8: Replace the `hunger` select with schema-driven version**

Find (around line 130-138):
```tsx
<select name="hunger" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  <option value="Not Hungry">{t.questionnaireNotHungry}</option>
  <option value="Slightly Hungry">{t.questionnaireSlightlyHungry}</option>
  <option value="Moderately Hungry">{t.questionnaireModeratelyHungry}</option>
  <option value="Significantly Hungry">{t.questionnaireSignificantlyHungry}</option>
  <option value="Extremely Hungry">{t.questionnaireExtremelyHungry}</option>
</select>
```

Replace with:
```tsx
<select name="hunger" required className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500">
  <option value="">{t.questionnaireComputerPlaceholder}</option>
  {HUNGER_OPTIONS.map((opt) => (
    <option key={opt} value={opt}>{t[HUNGER_TRANSLATION_KEYS[opt]]}</option>
  ))}
</select>
```

**Step 9: Refactor the activity-intervals radio table to use canonical English values**

Find the inner `<tbody>` map (around line 158-175). The buggy code is:

```tsx
<tbody className="divide-y divide-slate-200">
  {[
    { id: 'timeSinceSmoke', label: t.questionnaireActivitySmoke },
    { id: 'timeSinceCaffeine', label: t.questionnaireActivityCaffeine },
    { id: 'timeSinceAlcohol', label: t.questionnaireActivityAlcohol },
    { id: 'timeSinceActivity', label: t.questionnaireActivityExercise },
    { id: 'timeSinceStress', label: t.questionnaireActivityStress },
  ].map((item) => (
    <tr key={item.id} className="hover:bg-slate-50">
      <td className="px-4 py-4 font-medium text-slate-900">{item.label}</td>
        {[t.questionnaireIntervalLess15, t.questionnaireInterval15To30, t.questionnaireInterval30To60, t.questionnaireInterval1To2, t.questionnaireInterval2To3, t.questionnaireIntervalMore3].map((val) => (
        <td key={val} className="px-2 py-4 text-center">
          <input type="radio" name={item.id} value={val} required className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
        </td>
      ))}
    </tr>
  ))}
</tbody>
```

Replace the inner `.map` (the one that renders the `<td>`s with the radio inputs) so it iterates `ACTIVITY_INTERVAL_OPTIONS` and uses each canonical English value as the radio's `value`:

```tsx
<tbody className="divide-y divide-slate-200">
  {[
    { id: 'timeSinceSmoke', label: t.questionnaireActivitySmoke },
    { id: 'timeSinceCaffeine', label: t.questionnaireActivityCaffeine },
    { id: 'timeSinceAlcohol', label: t.questionnaireActivityAlcohol },
    { id: 'timeSinceActivity', label: t.questionnaireActivityExercise },
    { id: 'timeSinceStress', label: t.questionnaireActivityStress },
  ].map((item) => (
    <tr key={item.id} className="hover:bg-slate-50">
      <td className="px-4 py-4 font-medium text-slate-900">{item.label}</td>
      {ACTIVITY_INTERVAL_OPTIONS.map((opt) => (
        <td key={opt} className="px-2 py-4 text-center">
          <input type="radio" name={item.id} value={opt} required className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
        </td>
      ))}
    </tr>
  ))}
</tbody>
```

The `<thead>` headers above the tbody (which only DISPLAY interval text and don't affect the form submission) stay as they were — they keep using `t.questionnaireIntervalLess15` etc. directly.

**Step 10: Verify TypeScript compiles**

Run from `arstotzka/`:
```bash
npx tsc --noEmit
```
Expected: No errors.

**Step 11: Commit**

```bash
git add arstotzka/src/app/questionnaire/page.tsx
git commit -m "feat: refactor baseline questionnaire page to use schema-driven selects and fix Time_Since values"
```

---

### Task 6: Final verification

**Step 1: Run the dev server and manually verify the questionnaire page**

Run from `arstotzka/`:
```bash
npm run dev
```

Navigate to `/questionnaire` and verify:
- `Gender` is a select with "Male" / "Female" (English) or "Masculino" / "Femenino" (Spanish)
- `Study` is a select with all 14 options, showing translated labels
- All other selects (computerUse, dominantHand, wearGlasses, drowsiness, hunger) render the same translated options as before
- `work` field remains a free-text input
- Activity table radios still display interval labels in the user's language but submit canonical English values
- Submitting the form saves the English DB values (e.g., "Male", not "Masculino"; "1-2 hours", not "1-2 horas")

**Step 2: Switch language cookie to `es` and verify Spanish labels appear**

In browser devtools, set cookie `arstotzka_lang=es`, reload the page, and confirm Spanish labels are shown while the DB values remain in English. Specifically check that `timeSince*` columns in the resulting `BaselineQuestionnaire` row contain '1-2 hours' (not '1-2 horas'), '< 15 min', etc.

**Step 3: TypeScript final check**

```bash
npx tsc --noEmit
```
Expected: No errors.
