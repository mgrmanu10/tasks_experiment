# Resumen de cambios — Rama `score_logic`

Fecha: 2026-05-01
Branch: `score_logic`
Commits: 16 (desde la divergencia con `develop`)

## Objetivo

Reemplazar la lógica de scoring antigua (penalizaciones por casos fallados y timer expirado) por un nuevo sistema basado en **accuracy + performance por caso**, donde el usuario marca cada regla individualmente como Pass o Denied, y el score global es una métrica de "rendimiento" donde **mayor es mejor**.

---

## 1. Cambios en la base de datos

### Esquema Prisma (`prisma/schema.prisma`)

**`DossierCaseResponse`** — añadidos 4 nuevos campos:
- `correctRulesCount: Int` — número de reglas marcadas correctamente por el usuario.
- `totalRulesCount: Int` — número total de reglas del dossier (snapshot al momento de la decisión).
- `caseAccuracy: Float` — `correctRulesCount / totalRulesCount` (0.0 a 1.0).
- `casePerformance: Float` — `caseAccuracy / timeSpent` (rendimiento por segundo, mayor = mejor).

**Nueva tabla `DossierCaseRuleResponse`** — guarda la respuesta del usuario para cada regla individual:
- `responseId` (FK a `DossierCaseResponse`)
- `ruleId` (string)
- `userMark`: `'PASS'` o `'DENIED'` (lo que marcó el usuario)
- `correctMark`: `'PASS'` o `'DENIED'` (la respuesta correcta)
- `isCorrect: Boolean`

Esto permite analizar a posteriori qué reglas concretas falla cada participante.

**Migración aplicada:** `20260501132458_add_score_logic_fields` — preserva datos existentes mediante `INSERT ... SELECT`.

---

## 2. Lógica de scoring (`src/lib/scoring.ts`)

### Eliminado
- `FAILURE_PENALTY_SECONDS` (60s por caso fallado)
- `TIMER_EXPIRED_PENALTY_SECONDS` (60s si el timer del dossier llegaba a 0)
- `computeFinalScore` (sumaba tiempo + penalizaciones)
- Tipos `FinalScoreInput`, `FinalScoreResult`

### Nuevo
- **`computeDossierPerformance(performances)`** — media de `casePerformance` de los casos del dossier.
- **`computeGlobalPerformance(allPerformances)`** — media de `casePerformance` de TODOS los casos del experimento (la métrica del leaderboard).
- **`UserScore` reshapeado:** ahora tiene `totalTimeSeconds`, `totalCorrectRules`, `totalRules`, `globalAccuracy`, `globalPerformance` y `perDossier[]` con accuracy + performance por dossier.
- **Leaderboard:** `rankUserScores` ahora ordena DESCENDENTE por `globalPerformance` (higher is better). Tiebreak: `experimentFinishedAt` más temprano.

### Tests añadidos
- 6 tests en `scoring.test.js` (ranking direction, tiebreak, eligibility, dossier mean, global mean, missing-response zero-fill).

---

## 3. Evaluación de casos (`src/app/dashboard/verdict.ts`)

### Nueva función `evaluateCaseScore`
Función pura que recibe las marcas del usuario y calcula:
- Para cada regla: si la marca es correcta (PASS si la regla NO está en `failedRule`, DENIED si lo está).
- `correctRulesCount`, `totalRulesCount`, `caseAccuracy`.
- Decisión derivada: `REJECT` si hay alguna DENIED, `APPROVE` si todas son PASS.
- `decisionCorrect`, `rulesCorrect`, `isCorrect` (este último = `decisionCorrect && rulesCorrect`).
- `casePerformance` = `caseAccuracy / max(timeSpent, 1)` (evita división por cero).
- Lista detallada de evaluaciones por regla.

### Refactor
- Extraído helper `parseFailedRuleSet` reutilizado por `evaluateCaseCorrectness` y `evaluateCaseScore`.
- Tipos más estrictos: `correctDecision: 'APPROVE' | 'REJECT'` en lugar de `string`.

### Tests
- 9 tests en `score-evaluation.test.js` cubriendo todos los casos: marcado completo, parcial, vacío, marcas extrañas para reglas inexistentes, default a PASS, multi-rule failedRule, divide-by-zero, etc.

---

## 4. Server action `submitCaseDecision` (`src/app/dashboard/actions.ts`)

### Cambios en el input
**Antes:**
```typescript
{ decision, verdictMode, breachedRuleIds, timeSpent, ... }
```

**Ahora:**
```typescript
{ ruleMarks: { ruleId; mark: 'PASS' | 'DENIED' }[], timeSpent, ... }
```

### Nueva lógica
1. **Autorización:** verifica que la sesión pertenece al usuario y que el caso pertenece al dossier de la sesión.
2. **JSON parsing seguro:** wrap en try/catch con error con contexto (`Dossier rules malformed for case <id>`).
3. **Validación runtime:** `correctDecision` debe ser exactamente `'APPROVE'` o `'REJECT'`.
4. **Llama `evaluateCaseScore`** y persiste todos los campos nuevos.
5. **Transacción atómica única:** ahora la actualización de la `taskSession` también está dentro de la `$transaction` (antes estaba fuera).
6. **Mantiene tabla legacy:** `DossierCaseResponseBreachedRule` se sigue rellenando con las reglas marcadas DENIED por compatibilidad con código legacy.
7. **Nueva tabla:** `DossierCaseRuleResponse` se rellena con TODAS las marcas (PASS y DENIED).

---

## 5. Timer wallclock por caso (`src/app/dashboard/hooks/useCaseTimer.ts`)

Hook nuevo que reemplaza el `setTimeout` tick anterior.

### Características
- **Wallclock-based:** usa `Date.now()` deltas en lugar de incrementos por `setInterval`. Esto significa que el timer **sigue contando preciso aunque el navegador throttle la pestaña** (cuando cambias de pestaña, abres otra app, etc.).
- **Re-render UI cada 250ms** (solo cuando está corriendo) para mostrar el tiempo actualizado.
- **API:** `start()`, `pause()`, `reset()`, `getElapsedMs()`, `elapsedMs`, `elapsedSeconds`, `isRunning`.
- **Idempotente:** llamar `start()` dos veces no reinicia; llamar `pause()` dos veces no falla.
- **`reset()` siempre pausa** (documentado).
- **Helper `formatCaseTime(seconds)`** → `"MM:SS"`.

---

## 6. UI del Dashboard (`src/app/dashboard/components/DashboardClient.tsx`)

### Eliminado
- Selector de dos botones grandes "No rules breached" / "One or more rules were breached".
- Lista condicional de checkboxes para reglas violadas (solo aparecía al elegir "breached").
- Estado `verdictMode`, `breachedRuleIds`, `timeSpentOnCase` y su useEffect tick.

### Añadido

#### Tabla de reglas Pass/Denied
- Todas las reglas del dossier se muestran en una tabla con dos columnas de radio buttons (Pass | Denied).
- El usuario debe marcar **todas** las reglas antes de poder enviar.
- **Botón Approve desbloqueado** solo si todas marcadas Y todas son Pass.
- **Botón Reject desbloqueado** solo si todas marcadas Y al menos una es Denied.
- Mensaje informativo si faltan reglas por marcar.
- A11y: cada radio tiene `aria-label` descriptivo, `<th scope="col">` en cabeceras.

#### Timer del caso visible
- Tile nuevo bajo "Time Remaining" mostrando el tiempo del caso en formato MM:SS.
- Sigue contando con precisión aunque cambies de pestaña.

#### Lifecycle del timer
- Se **resetea y arranca** al confirmar un dossier nuevo o al avanzar al siguiente caso.
- Se **pausa** al hacer click en Approve/Reject (mientras se muestra modal Likert).
- Se **pausa** mientras se muestra modal NASA-TLX (al completar dossier).
- Se **reanuda** si el usuario cancela el modal Likert con "back".
- El stamp animation tiene su `setTimeout` limpiado en handlers de cierre/error.

### Otros fixes
- Guard contra doble click en Approve/Reject (`if (stampDecision) return`).
- Invariant runtime que valida que todas las reglas tienen mark antes de submit.

---

## 7. i18n (`src/lib/i18n.ts`)

Nuevas claves en inglés y español:
- `dashboardCaseTime`: "CASE TIME" / "TIEMPO DEL CASO"
- `dashboardMarkAllRules`: mensaje pidiendo marcar todas las reglas
- `dashboardRulePass`: "Pass" / "Aprobada"
- `dashboardRuleDenied`: "Denied" / "Denegada"
- `leaderboardColumnGlobalAccuracy`: "Accuracy" / "Precisión"
- `leaderboardColumnGlobalPerformance`: "Performance" / "Rendimiento"
- `leaderboardColumnTotalTime`: "Total time" / "Tiempo total"
- `resultsAccuracy`, `resultsPerformance`, `resultsDossierAccuracy`, `resultsDossierPerformance`
- `leaderboardExplanation` actualizado: "Score is your global performance: average accuracy per second across all cases. Higher is better."

---

## 8. Leaderboard (`src/app/leaderboard/LeaderboardTable.tsx`)

### Columnas eliminadas
- Dossier time (era `baseTimeSeconds`)
- Failed cases (era `failedCases`)
- Penalty (era `penaltySeconds`)
- Final score (era `finalScoreSeconds`)

### Columnas nuevas
1. **#** (rank)
2. **Participant** (username)
3. **Accuracy** (`globalAccuracy * 100`%, 1 decimal)
4. **Total time** (`totalTimeSeconds`, MM:SS)
5. **Performance** (`globalPerformance`, 4 decimales) ← métrica principal en negrita

Ordenado descendente por Performance. Tiebreak: terminación más temprana.

---

## 9. Página de resultados (`src/app/end-questionnaire/thank-you/ResultsView.tsx`)

### Tabla por dossier
Nueva columna `Dossier accuracy` (%) y `Dossier performance` (4 decimales).

### Bloque final
Reemplazada la fórmula "base + penalty = total" por:
- **Total time** (MM:SS)
- **Accuracy** (%)
- **Performance** (4 decimales, en negrita como métrica titular)

Mantiene posición en leaderboard y CTA.

---

## 10. Exportaciones CSV/PDF

### CSV (`src/app/end-questionnaire/export.ts`)

**Columnas añadidas (al final, preservando orden existente):**

Por caso:
- `Correct_Rules_Count`
- `Total_Rules_Count`
- `Case_Accuracy` (4 decimales)
- `Case_Performance` (4 decimales)

Por dossier:
- `Dossier_Accuracy`
- `Dossier_Performance`

Globales (al final):
- `Global_Accuracy`
- `Global_Performance`
- `Total_Time_Secs`

### PDF (`src/app/end-questionnaire/pdf.ts`)

- Tabla por dossier: nuevas filas `Accuracy` (%) y `Performance` (4 decimales).
- Detalle por caso: línea `Correct rules: x/y | Accuracy: x% | Performance: x.xxxx`.
- Bloque final `GLOBAL SUMMARY` con accuracy/performance global y tiempo total.

### Wiring (`src/app/end-questionnaire/actions.ts`, `src/app/dashboard/actions.ts`)
- `getFullExperimentDownload` y `submitEndQuestionnaire` ahora llaman `computeUserScore` y pasan los nuevos campos al CSV/PDF.
- NASA-TLX CSV (por dossier) también incluye los nuevos campos por caso.

---

## 11. Fix backfill script (`prisma/scripts/backfill-correctness.ts`)

Validación runtime de `correctDecision` antes de pasarlo a `evaluateCaseCorrectness` (necesario tras tightening de tipos en Task 2).

---

## Resumen de archivos modificados

| Archivo | Tipo |
|---|---|
| `prisma/schema.prisma` | DB schema |
| `prisma/migrations/20260501132458_add_score_logic_fields/migration.sql` | DB migration |
| `prisma/scripts/backfill-correctness.ts` | DB script fix |
| `src/lib/scoring.ts` | Lógica scoring |
| `src/lib/scoring.test.js` | Tests scoring |
| `src/app/dashboard/verdict.ts` | Lógica veredicto |
| `src/app/dashboard/score-evaluation.test.js` | Tests veredicto (nuevo) |
| `src/app/dashboard/actions.ts` | Server action |
| `src/app/dashboard/hooks/useCaseTimer.ts` | Timer hook (nuevo) |
| `src/app/dashboard/components/DashboardClient.tsx` | UI dashboard |
| `src/app/leaderboard/LeaderboardTable.tsx` | UI leaderboard |
| `src/app/end-questionnaire/thank-you/ResultsView.tsx` | UI resultados |
| `src/app/end-questionnaire/export.ts` | CSV |
| `src/app/end-questionnaire/pdf.ts` | PDF |
| `src/app/end-questionnaire/actions.ts` | Wiring exports |
| `src/lib/i18n.ts` | Traducciones |

---

## Métricas finales

- **16 commits** en total (1 doc plan + 14 implementación + 1 fix)
- **23 tests pasando** (9 nuevos en `score-evaluation`, 6 nuevos en `scoring`, 13 existentes en `correctness`)
- **0 errores TypeScript** introducidos por los cambios
- **0 dependencias** nuevas añadidas (todo CSS/React/Prisma puro)
- **Persistencia 100%:** todos los datos clave se guardan en BD para análisis posterior
