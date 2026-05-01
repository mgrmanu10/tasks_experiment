# ICI Scoring, i18n, and Export Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add ICI score calculation (28–140), full bilingual UI (EN/ES) for all 28 items and intro block, persist the score in DB, and export it to CSV and PDF.

**Architecture:** Score is computed server-side in `actions.ts` using a pure function from `schema.ts`. A single new field `internalControlScore` is added to the `EndQuestionnaire` Prisma model. The client selects Spanish or English item text based on the language prop already passed from the server component. No new routes or files are created.

**Tech Stack:** Next.js 14 App Router, Prisma + SQLite, TypeScript, pdfkit, Tailwind CSS.

---

### Task 1: Add scoring function to schema.ts

**Files:**
- Modify: `src/app/end-questionnaire/schema.ts`

**Step 1: Add the scoring constants and function**

Add at the bottom of `schema.ts`:

```typescript
// Items where higher letter = higher internal control (normal scoring)
export const NORMAL_ITEMS = new Set([3, 5, 7, 9, 10, 12, 13, 15, 16, 18, 20, 21, 25, 28])
// Items where higher letter = lower internal control (reversed scoring)
export const REVERSED_ITEMS = new Set([1, 2, 4, 6, 8, 11, 14, 17, 19, 22, 23, 24, 26, 27])

const LETTER_TO_VALUE: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5 }

/**
 * Calculates the Internal Control Index score.
 * @param answers Array of 28 letter answers (A-E), index 0 = item 1.
 * @returns Total score 28–140 (higher = more internal locus).
 */
export function calculateInternalControlScore(answers: string[]): number {
  return answers.reduce((sum, letter, index) => {
    const itemId = index + 1
    const baseValue = LETTER_TO_VALUE[letter] ?? 0
    const value = REVERSED_ITEMS.has(itemId) ? 6 - baseValue : baseValue
    return sum + value
  }, 0)
}
```

**Step 2: Verify the function logic manually (no test runner needed)**

- Item 1 is reversed. Answer A → baseValue=1 → 6-1=5. ✓ (forgetting problems rarely = high internal control)
- Item 3 is normal. Answer E → baseValue=5 → 5. ✓ (usually likes decision-making = high internal control)
- All 28 items answered A on normal items → 14×1=14; A on reversed items → 14×5=70; total=84. ✓ within 28-140.
- All E on normal → 14×5=70; All E on reversed → 14×1=14; total=84. ✓ same midpoint.
- All A everywhere → 14×1 + 14×5 = 84. Min is all normal=A(1) + all reversed=E(1) = 28. Max all normal=E(5) + all reversed=A(5) = 140. ✓

**Step 3: Commit**

```bash
git add src/app/end-questionnaire/schema.ts
git commit -m "feat: add ICI score calculation function to schema"
```

---

### Task 2: Add Spanish translations for 28 ICI items and option labels

**Files:**
- Modify: `src/app/end-questionnaire/schema.ts`

**Step 1: Add Spanish item array and option labels**

Add after the existing `INTERNAL_CONTROL_ITEMS` array:

```typescript
export const INTERNAL_CONTROL_ITEMS_ES: { id: number; text: string }[] = [
  { id: 1,  text: 'Cuando me enfrento a un problema, ___ intento olvidarlo.' },
  { id: 2,  text: '___ necesito que otros me animen con frecuencia para seguir trabajando en una tarea difícil.' },
  { id: 3,  text: '___ me gustan los trabajos donde puedo tomar decisiones y ser responsable de mi propio trabajo.' },
  { id: 4,  text: '___ cambio de opinión cuando alguien a quien admiro no está de acuerdo conmigo.' },
  { id: 5,  text: 'Si quiero algo, ___ trabajo duro para conseguirlo.' },
  { id: 6,  text: '___ prefiero aprender los hechos sobre algo de otra persona en lugar de tener que investigarlos yo mismo/a.' },
  { id: 7,  text: '___ acepto trabajos que me requieren supervisar a otros.' },
  { id: 8,  text: '___ me cuesta decir "no" cuando alguien intenta venderme algo.' },
  { id: 9,  text: '___ me gusta tener voz en cualquier decisión tomada por un grupo del que formo parte.' },
  { id: 10, text: '___ considero los diferentes aspectos de un asunto antes de tomar cualquier decisión.' },
  { id: 11, text: 'Lo que piensan los demás ___ tiene una gran influencia en mi comportamiento.' },
  { id: 12, text: 'Cuando me sucede algo bueno, ___ siento que es porque me lo he ganado.' },
  { id: 13, text: '___ disfruto estando en una posición de liderazgo.' },
  { id: 14, text: '___ necesito que alguien más elogie mi trabajo antes de sentirme satisfecho/a con lo que he hecho.' },
  { id: 15, text: '___ estoy suficientemente seguro/a de mis opiniones como para intentar influir en los demás.' },
  { id: 16, text: 'Cuando algo me va a afectar, ___ aprendo todo lo que puedo sobre ello.' },
  { id: 17, text: '___ tomo decisiones de forma impulsiva, sin pensarlo.' },
  { id: 18, text: 'Para mí, saber que he hecho algo bien es ___ más importante que el reconocimiento de otra persona.' },
  { id: 19, text: '___ dejo que las demandas de los demás me impidan hacer las cosas que quiero.' },
  { id: 20, text: '___ mantengo mis opiniones cuando alguien no está de acuerdo conmigo.' },
  { id: 21, text: '___ hago lo que me apetece, no lo que los demás piensan que debería hacer.' },
  { id: 22, text: '___ me desanimo cuando hago algo que tarda mucho en dar resultados.' },
  { id: 23, text: 'Cuando formo parte de un grupo, ___ prefiero que sean los demás quienes tomen todas las decisiones.' },
  { id: 24, text: 'Cuando tengo un problema, ___ sigo el consejo de amigos o familiares.' },
  { id: 25, text: '___ disfruto más intentando hacer tareas difíciles que tareas fáciles.' },
  { id: 26, text: '___ prefiero situaciones donde puedo depender de la habilidad de otro en lugar de solo la mía.' },
  { id: 27, text: 'Que alguien importante me diga que hice un buen trabajo es ___ más importante para mí que sentir que lo he hecho bien.' },
  { id: 28, text: 'Cuando estoy involucrado/a en algo, ___ intento averiguar todo lo que puedo sobre lo que está pasando, incluso cuando otra persona está a cargo.' }
]

export const LOCUS_OPTION_LABELS_ES: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A: Rara vez (menos del 10% del tiempo)',
  B: 'B: Ocasionalmente (alrededor del 30% del tiempo)',
  C: 'C: A veces (alrededor de la mitad del tiempo)',
  D: 'D: Frecuentemente (alrededor del 70% del tiempo)',
  E: 'E: Habitualmente (más del 90% del tiempo)'
}
```

**Step 2: Commit**

```bash
git add src/app/end-questionnaire/schema.ts
git commit -m "feat: add Spanish translations for ICI items and option labels"
```

---

### Task 3: Add i18n keys for intro block and option labels

**Files:**
- Modify: `src/lib/i18n.ts`

**Step 1: Add English keys to the `en` object**

Add after `endLocusInstructions` in the `en` block:

```typescript
endLocusIntroTitle: 'About This Section',
endLocusIntroPurpose: 'This final section helps us understand how you perceive decision-making and control over events in your environment. This information is essential for cross-referencing with your performance during the experiment.',
endLocusIntroSincerity: 'There are no right or wrong answers. Please be as honest and sincere as possible, based on how you normally act — not on how you think you should act. Your candid responses are what make this data meaningful.',
endLocusOptionA: 'A: Rarely (less than 10% of the time)',
endLocusOptionB: 'B: Occasionally (about 30% of the time)',
endLocusOptionC: 'C: Sometimes (about half the time)',
endLocusOptionD: 'D: Frequently (about 70% of the time)',
endLocusOptionE: 'E: Usually (more than 90% of the time)',
```

**Step 2: Add Spanish keys to the `es` object**

Add after `endLocusInstructions` in the `es` block:

```typescript
endLocusIntroTitle: 'Sobre esta sección',
endLocusIntroPurpose: 'Esta última sección nos ayuda a entender cómo percibe la toma de decisiones y el control sobre los eventos de su entorno. Esta información es fundamental para cruzarla con su rendimiento durante el experimento.',
endLocusIntroSincerity: 'No hay respuestas correctas ni incorrectas. Le pedimos que sea lo más sincero/a y honesto/a posible, basándose en cómo actúa normalmente — no en cómo cree que debería actuar. Sus respuestas honestas son las que hacen que estos datos tengan valor.',
endLocusOptionA: 'A: Rara vez (menos del 10% del tiempo)',
endLocusOptionB: 'B: Ocasionalmente (alrededor del 30% del tiempo)',
endLocusOptionC: 'C: A veces (alrededor de la mitad del tiempo)',
endLocusOptionD: 'D: Frecuentemente (alrededor del 70% del tiempo)',
endLocusOptionE: 'E: Habitualmente (más del 90% del tiempo)',
```

**Step 3: Commit**

```bash
git add src/lib/i18n.ts
git commit -m "feat: add i18n keys for ICI intro block and bilingual option labels"
```

---

### Task 4: Add internalControlScore field to Prisma schema and migrate

**Files:**
- Modify: `prisma/schema.prisma`

**Step 1: Add the field**

In the `EndQuestionnaire` model, add after `internalControl28 String`:

```prisma
internalControlScore Int
```

**Step 2: Run migration**

```bash
npx prisma migrate dev --name add_internal_control_score
```

Expected: migration created and applied, Prisma client regenerated.

**Step 3: Commit**

```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "feat: add internalControlScore field to EndQuestionnaire"
```

---

### Task 5: Compute and persist score in actions.ts

**Files:**
- Modify: `src/app/end-questionnaire/actions.ts`

**Step 1: Import the scoring function**

At the top of the imports from `./schema`, add `calculateInternalControlScore`:

```typescript
import {
  EXPERTISE_OPTIONS,
  WILLINGNESS_OPTIONS,
  LEARNING_OPTIONS,
  STRESS_OPTIONS,
  TASK_DELEGATED_OPTIONS,
  STRESSFUL_FEATURE_OPTIONS,
  LOCUS_OPTIONS,
  INTERNAL_CONTROL_ITEMS,
  calculateInternalControlScore   // <-- add this
} from './schema'
```

**Step 2: Calculate the score after building locusAnswers**

After the `locusAnswers` reduce block, add:

```typescript
const locusAnswerArray = INTERNAL_CONTROL_ITEMS.map(item =>
  String(formData.get(`internalControl_${item.id}`) ?? '')
)
const internalControlScore = calculateInternalControlScore(locusAnswerArray)
```

**Step 3: Add the score to baseData**

In the `baseData` object, add `internalControlScore` alongside the spread of `locusAnswers`:

```typescript
const baseData = {
  date,
  time,
  participantNumber,
  expertiseFrequency,
  willingnessRepetitiveTasks: Number(willingnessRepetitiveTasks),
  willingnessDifferentTasks: Number(willingnessDifferentTasks),
  learningImprovement,
  stressSelfFeeling: Number(stressSelfFeeling),
  taskDelegatedPreference,
  stressfulFeature,
  ...locusAnswers,
  internalControlScore,   // <-- add this
  comments
} as const
```

**Step 4: Pass the score to export functions**

In `generateAndSendFullExperimentExports`, update the `endQuestionnaire` object passed to both `buildFullExperimentCsvData` and `buildFullExperimentPdf`:

```typescript
endQuestionnaire: {
  // ...existing fields...
  internalLocusResponses: INTERNAL_CONTROL_ITEMS.map(item => {
    const key = `internalControl${item.id}` as keyof typeof user.endQuestionnaire
    return String(user.endQuestionnaire?.[key] ?? '')
  }),
  internalControlScore: user.endQuestionnaire.internalControlScore,  // <-- add
  comments: user.endQuestionnaire.comments || '',
  email: user.email
}
```

Do the same in `getFullExperimentDownload` for the `buildFullExperimentCsvData` call.

**Step 5: Commit**

```bash
git add src/app/end-questionnaire/actions.ts
git commit -m "feat: compute and persist ICI score in end questionnaire submission"
```

---

### Task 6: Update export.ts (CSV) to include score column

**Files:**
- Modify: `src/app/end-questionnaire/export.ts`

**Step 1: Add `internalControlScore` to the `EndQuestionnaire` type**

```typescript
type EndQuestionnaire = {
  // ...existing fields...
  internalLocusResponses: string[]
  internalControlScore: number          // <-- add
  comments: string
  email?: string | null
}
```

**Step 2: Add CSV header and row value**

In the `headers.push(...)` block after the 28 individual columns, add `'End_InternalControl_Score'`:

```typescript
headers.push(
  'End_Date',
  // ...existing...
  ...Array.from({ length: 28 }, (_, index) => `End_InternalControl_${index + 1}`),
  'End_InternalControl_Score',   // <-- add after the 28 individual columns
  'End_Comments',
  'Participant_Email'
)
```

In the `row.push(...)` block, add the score value at the same position:

```typescript
row.push(
  // ...existing...
  ...input.endQuestionnaire.internalLocusResponses,
  input.endQuestionnaire.internalControlScore,   // <-- add
  input.endQuestionnaire.comments,
  input.endQuestionnaire.email ?? ''
)
```

**Step 3: Commit**

```bash
git add src/app/end-questionnaire/export.ts
git commit -m "feat: add ICI score column to full experiment CSV export"
```

---

### Task 7: Update pdf.ts to show score

**Files:**
- Modify: `src/app/end-questionnaire/pdf.ts`

**Step 1: Add `internalControlScore` to `EndSnapshot` type**

```typescript
type EndSnapshot = {
  // ...existing fields...
  internalLocusResponses: string[]
  internalControlScore: number    // <-- add
  email?: string | null
}
```

**Step 2: Render the score in the PDF Locus section**

After the `INTERNAL_CONTROL_ITEMS.forEach(...)` block that renders the 28 items, add:

```typescript
doc.moveDown(0.6)
doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
  .text(`Internal Control Score: ${input.endQuestionnaire.internalControlScore} / 140`)
doc.font('Helvetica').fontSize(9).fillColor('#475569')
  .text('(28 = minimum internal locus, 140 = maximum internal locus)')
```

**Step 3: Commit**

```bash
git add src/app/end-questionnaire/pdf.ts
git commit -m "feat: add ICI score to full experiment PDF report"
```

---

### Task 8: Update EndQuestionnaireClient.tsx — intro block + bilingual items

**Files:**
- Modify: `src/app/end-questionnaire/components/EndQuestionnaireClient.tsx`

**Step 1: Accept `language` prop and import bilingual data**

The component already receives `language` prop but currently ignores it. Use it to select the correct items array.

Update imports from `../schema`:

```typescript
import {
  EXPERTISE_OPTIONS,
  WILLINGNESS_OPTIONS,
  LEARNING_OPTIONS,
  STRESS_OPTIONS,
  TASK_DELEGATED_OPTIONS,
  STRESSFUL_FEATURE_OPTIONS,
  LOCUS_OPTIONS,
  INTERNAL_CONTROL_ITEMS,
  INTERNAL_CONTROL_ITEMS_ES,
  LOCUS_OPTION_LABELS,
  LOCUS_OPTION_LABELS_ES
} from '../schema'
```

**Step 2: Select items and labels based on language inside the component**

At the top of the component body, after the state declarations:

```typescript
const locusItems = language === 'es' ? INTERNAL_CONTROL_ITEMS_ES : INTERNAL_CONTROL_ITEMS
const locusOptionLabels = language === 'es' ? LOCUS_OPTION_LABELS_ES : LOCUS_OPTION_LABELS
```

Note: `language` is already in the component props destructuring — add it:
```typescript
export default function EndQuestionnaireClient({ language, participantId, labels: t }: EndQuestionnaireClientProps) {
```

**Step 3: Replace the existing Locus section with the new design**

Replace the entire `{/* Internal locus */}` section with:

```tsx
{/* Internal locus */}
<section className="border-t border-slate-200 pt-6">
  <h2 className="text-lg font-medium text-slate-900 mb-3">{t.endLocusTitle}</h2>

  {/* Intro block */}
  <div className="mb-5 space-y-3">
    <div className="bg-blue-50 border border-blue-200 rounded-md px-4 py-3">
      <p className="text-sm font-semibold text-blue-900 mb-1">{t.endLocusIntroTitle}</p>
      <p className="text-sm text-blue-800">{t.endLocusIntroPurpose}</p>
    </div>
    <div className="bg-amber-50 border border-amber-300 rounded-md px-4 py-3">
      <p className="text-sm font-semibold text-amber-900 mb-1">⚠ {language === 'es' ? 'Importante' : 'Important'}</p>
      <p className="text-sm text-amber-800">{t.endLocusIntroSincerity}</p>
    </div>
  </div>

  <p className="text-sm text-slate-600 mb-3">{t.endLocusInstructions}</p>
  <div className="flex flex-wrap gap-3 mb-4 text-xs text-slate-500">
    {LOCUS_OPTIONS.map(option => (
      <span key={option} className="px-2 py-1 rounded bg-slate-100 border border-slate-200">{locusOptionLabels[option]}</span>
    ))}
  </div>
  <div className="overflow-x-auto">
    <table className="w-full text-sm border border-slate-200">
      <thead className="bg-slate-50 text-slate-700">
        <tr>
          <th className="px-3 py-2 text-left">#</th>
          <th className="px-3 py-2 text-left">{t.endLocusItemHeader}</th>
          {LOCUS_OPTIONS.map(option => (
            <th key={option} className="px-2 py-2 text-center">{option}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">
        {locusItems.map(item => (
          <tr key={item.id}>
            <td className="px-3 py-2 font-semibold text-slate-700 align-top">{item.id}</td>
            <td className="px-3 py-2 text-slate-700 align-top">{item.text}</td>
            {LOCUS_OPTIONS.map(option => (
              <td key={option} className="px-2 py-2 text-center">
                <input type="radio" name={`internalControl_${item.id}`} value={option} required className="text-blue-600 focus:ring-blue-500" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
</section>
```

**Step 4: Commit**

```bash
git add src/app/end-questionnaire/components/EndQuestionnaireClient.tsx
git commit -m "feat: bilingual ICI items + prominent intro block in end questionnaire UI"
```

---

### Task 9: Smoke test the full flow

**Step 1: Start the dev server**

```bash
npm run dev
```

**Step 2: Test with a Spanish-language participant**

- Log in as a participant who has the language set to Spanish
- Navigate to `/end-questionnaire`
- Verify: intro block appears in Spanish, all 28 items are in Spanish, option labels are in Spanish
- Fill in all fields, submit
- Check DB: `internalControlScore` is a number 28–140

**Step 3: Test with an English-language participant**

- Same as above but in English
- Check intro block is in English, items in English

**Step 4: Verify CSV export**

- Open the downloaded CSV
- Column `End_InternalControl_Score` should be present with the correct numeric value

**Step 5: Verify PDF export**

- Open the generated PDF in `media/FullExperiment/`
- Locus section should end with `Internal Control Score: XX / 140`

**Step 6: Final commit if any fixes were needed**

```bash
git add -A
git commit -m "fix: smoke test corrections for ICI scoring and export"
```
