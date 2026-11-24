# El *Stage 1 Registered Report* (v3) frente a la plataforma

Nota de investigación. Fuentes primarias locales: el PDF `rr_stage1_bise_v3.pdf` (22 páginas, «Stage 1 Registered Report. Draft of 16 November 2026», PDF p. 1); la rama `develop` en `17adee4`, 32 commits por delante de `main` (`5c166cd`) y sin fusionar; las incidencias de `mgrmanu10/tasks_experiment` leídas con `gh` (#29, #31, #33–#59); `docs/adr/0001`–`0003`; `GLOSSARY.md`; `docs/paper/2026-11-15-metodologia-y-diseno.md`; `docs/paper/research_method.tex`; `docs/research/2026-11-12-forma-logica-de-las-reglas-y-dificultad.md`; `docs/EXPORTS.md`; el código de `arstotzka/` y `messages.py`; y la base local `arstotzka/prisma/dev.db`, abierta solo en lectura. Sirve a #50 («Artículo al día con el diseño nuevo»): qué cambiaron los tickets respecto al diseño que describe el PDF, dónde el PDF ya no coincide con la plataforma y qué hay que decidir antes del envío.

Convención: «PDF p. N, l. M» es la página y el número de línea del margen del PDF. Las rutas que empiezan por `src/` o `prisma/` cuelgan de `arstotzka/`; las demás, de la raíz del repositorio. **[C]** = comprobado en el código, en `dossiers.json`, en las pruebas o en la base (con fichero:línea o con un recuento hecho para esta nota). **[D]** = solo leído en un commit, una incidencia, un ADR o un documento. La aplicación no se ha ejecutado.

> **Estado a 21 de noviembre de 2026.** Esta nota describe la plataforma del 18 de noviembre. Desde entonces: el RTLX invierte el rendimiento (`14a3883`), la tarea de identidades salió del material (`8726ac4`) y la puntuación global deja fuera el calentamiento (`3fc76c8`), así que los puntos 5 y 8 del resumen ya no se aplican. Después vinieron #60 (reglas nuevas y dos oraciones afines por nota) y #62 (glosario: «set» en lugar de «juego», «oración afín» en lugar de «oración de ruido»). Las respuestas del investigador a la sección 9 están al final de esa sección. El 21 de noviembre la valoración pasó a la escala de esfuerzo mental de Paas, de 1 a 9 (#63, ADR 0004): donde esta nota dice «valoración 0–10» describe la escala anterior. El 24 de noviembre, con #78, cada expediente de calentamiento tiene dos casos, no tres: donde esta nota habla de tres casos de calentamiento, o de sus 6 casos, describe el material anterior.

## 1. Resumen ejecutivo

1. **El PDF ya describe casi todo el diseño nuevo, y el código lo confirma.** Es del 16 de noviembre (PDF p. 1) y recoge lo decidido el 15 (ADR 0003, spec #43, tabla de relojes de #31), que `develop` implementó del 16 al 18: contrabalanceo por versión (PDF p. 7, l. 195-200; Tabla A4), caso 2 de IntPhD y Prof como rechazo con 2 o 3 incumplimientos (PDF p. 18, l. 543-546), dos oraciones por nota que no son evidencia, una sobre el entorno y otra afín (PDF p. 17, l. 519-524; desde #60, las dos son afines), la redacción nueva de R5 de Prof (Tabla A2), los tres relojes en hora real y el cambio cancelado (Tabla A1), el registro de eventos (PDF p. 16, l. 504-505) y los nombres en clave (PDF p. 18, l. 547-552) [C, sección 4].
2. **Lo que los tickets dejaron desactualizado.** R6 de SpinOff es una negación desde #59 (`7256d3e`), y el PDF aún la da por atómica (Tabla A2; PDF p. 21, l. 667); por eso «negations by contradiction in all 15» (PDF p. 17, l. 529) pasa a 18 de 18. Las longitudes de la Tabla A3 son las del 15 de noviembre: con las notas de #47 y #48, Fácil tiene 65–101 palabras y Difícil 103–160, con un método que reproduce exactamente las cifras antiguas [C].
3. **La valoración 0–10 de la plataforma no es el ítem que registra el PDF.** El PDF pregunta «How much mental effort did this case require?» (PDF p. 8, l. 211-212; p. 20, l. 629-630). La plataforma pide «Califique la carga cognitiva requerida para {caso}» en un campo de texto (`src/lib/i18n.ts:428`; `src/app/dashboard/components/DashboardClient.tsx:1420-1444`), el tutorial habla de «la dificultad que te ha parecido» (`src/lib/i18n.ts:663`) y el diccionario de datos, de «Self-reported difficulty» (`src/app/end-questionnaire/export-codebook.ts:88`) [C]. Es la variable dependiente de H1a.
4. **Ni el envío ni la hora de los mensajes del jefe están en la plataforma**, aunque el PDF lo afirma (PDF p. 7, l. 193-194; p. 22, l. 696). `messages.py` los muestra para pegarlos a mano en Teams y su log no guarda horas (`messages.py:336-348`, `394-405`); `BOSS_MESSAGE_SENT` está reservado sin uso (`src/lib/participant-events.ts:57`); #29 sigue abierta [C]. Nada avisa al experimentador de la primera marca del caso 2 ni de los 60 s tras el NASA-TLX (PDF p. 7, l. 184-188). Afecta a OC3, al criterio de exclusión por cambio tardío y al recorte de tramos.
5. **El `RTLX` exportado no invierte la subescala de rendimiento**, en contra de PDF p. 21, l. 634: el servidor la guarda sin invertir (`src/app/dashboard/actions.ts:567`) y `RTLX` es la media simple de las seis (`src/app/end-questionnaire/export-normalized.ts:571-573`; la prueba espera 47,5 en `export-normalized.test.js:491-495`), mientras que `OverallScore` sí la invierte (`src/app/dashboard/components/NasaTlxModal.tsx:125`) [C]. El NASA-TLX bruto es el análisis de robustez de H1a (PDF p. 9, l. 244-245).
6. **El cuestionario inicial ya no tiene las preguntas de cribado** que el PDF dice repetir en él (cardiopatía y medicación que altera la frecuencia cardiaca; PDF p. 20, l. 627-628): salieron en `855173f` (21 de mayo) y el modelo no las tiene (`prisma/schema.prisma:202-225`) [C]. Tampoco pregunta por lentillas, solo por gafas (`src/lib/i18n.ts:481`). El TBD de A6 se puede rellenar ya con los formatos reales (4.9).
7. **Al participante se le anuncia una penalización que no existe.** El aviso de tiempo agotado y el paso 7 del tutorial dicen que se suman 60 s de penalización (`src/lib/i18n.ts:655`, `664`), pero la puntuación dejó de penalizar el 1 de mayo (`fb5fa1b`) y ningún código la aplica [C]. El PDF no la menciona (PDF p. 7, l. 180-181).
8. **La clasificación, según el código, sale siempre vacía.** `computeLeaderboard` exige una sesión terminada en todos los expedientes sembrados, también en `B_T_Identities` (`src/lib/scoring.ts:157-178`; `prisma/seed/seed.ts:16-26`), que el panel nunca muestra y que el fin del experimento no exige (`src/app/dashboard/actions.ts:81-83`, `145`); la base local lo tiene sembrado [C por lectura; sin ejecutar]. El PDF cuenta con la clasificación como incentivo (PDF p. 8, l. 209; p. 22, l. 679-680).
9. **No toda suspensión viene de una interrupción.** `Interrupted`, `Cases_Interrupted`, `Is_Resumption` y `Resumption_Lag_Ms` cuentan cualquier tramo posterior al primero (`src/app/dashboard/actions.ts:348-349`; `src/app/end-questionnaire/export-normalized.ts:262-298`, `448`): también los que abren una recarga (#54), un cierre de sesión (#55, `DOSSIER_SUSPENDED` con `Detail = LOGOUT`) o un cambio que el participante hace por su cuenta [C]. El PDF usa el tiempo de reanudación y la comparación entre casos interrumpidos y no interrumpidos (PDF p. 8, l. 216; p. 21, l. 639-643) sin decir cómo se separan.
10. **Los cinco arreglos del 18 (#54–#58) no cambian el diseño**: hacen ciertas en los casos límite afirmaciones que el PDF ya hacía sobre relojes, tramos, marcas y eventos (PDF p. 16, l. 498-505). Dejan dos detalles que el PDF debería recoger: la alarma suena una vez por expediente, pero se registra el instante en que la cuenta llega a 0 y no el de la alarma, y el aviso dura 6 s frente a la ventana de exclusión de 5 s (PDF p. 22, l. 702-703); y el final del experimento ya se guarda siempre, con su hora real (#58) [C].
11. **«Sessions use the Spanish version» (PDF p. 18, l. 553-555) depende del experimentador.** El idioma por defecto es el inglés (`src/lib/i18n.ts:3`), el selector está en la portada (`src/app/page.tsx:19`), el inglés conserva R5 de Prof y R6 de SpinOff antiguas, y ningún CSV recoge el idioma de la sesión [C].
12. **La versión se asigna contando todos los usuarios de la base** (`src/app/actions.ts:24-29`; `src/lib/experiment-factors.ts:57-62`): un alta de prueba desplaza la alternancia, y «a replacement inherits the version of the excluded participant» (PDF p. 18, l. 539-540) no está implementado [C]. Además, el experimentador pasa la versión a mano a `messages.py` (`messages.py:276-282`) mientras las exportaciones calculan la condición con la versión guardada: conviene comprobar la fidelidad con `events.csv`.

## 2. Qué versión del diseño describe el PDF

- Es un borrador del 16 de noviembre (PDF p. 1), escrito como Registered Report (introducción, hipótesis, método, resultados esperados y apéndices A1–A9), con 13 referencias pendientes de la bibliografía de Overleaf (PDF p. 10-14). **No sale de `docs/paper/research_method.tex`**, que es la sección *Research Method* anterior (Case Selection, Design, Execution) con un `.bib` de 10 entradas [C].
- Recoge decisiones que el 15 de noviembre estaban «[Decidido]» en `docs/paper/2026-11-15-metodologia-y-diseno.md` (secciones 2, 3.3, 3.4 y 4.2–4.4) y la tabla de relojes de #31. `develop` las implementó del 16 al 18 [D: commits `ea63f50` a `ba2b789`]. No recoge #59 ni las cifras finales de #47 y #48, ni los arreglos #54–#58 [C: comparación del texto].
- `research_method.tex` va más atrasado que el PDF: conserva la tabla de condiciones fija (`xx-001…xx-004`) y «R1--R3 in E-NI, R4--R6 in E-I» (líneas 144-166), los cinco idiomas a elección (121-124), R5 de Prof antigua (97), longitudes de las notas en inglés (110-113) y la penalización de 60 s (231-234). Solo va por delante en R6 de SpinOff (línea 102, de `7256d3e`) [C]. Las casillas de #50 se escribieron contra sus apartados (*Design*, *Case Selection*); la sección 8 da su estado frente al PDF.

## 3. Tickets y commits frente a las secciones del PDF

Estado: **al día** = el PDF ya dice lo que hace la plataforma; **desactualizado** = el PDF dice otra cosa; **no aparece** = el PDF no lo trata; **promete más** = el PDF afirma algo que la plataforma no hace.

| Commit | Ticket | Qué cambió | Sección del PDF | Estado |
|---|---|---|---|---|
| `ea63f50` | #33 | Tres relojes en hora real: tiempo acumulado más «corriendo desde» | A1 (p. 16, l. 498-500); Tabla A1 | Al día |
| `704e6ee` | #34 | Cambio cancelado sin suspensión; el tramo suspendido acaba en la elección | A1 (p. 16, l. 502-503); Tabla A1 | Al día |
| `4ad6e1f`, `b0cca36` | #35, #36 | `events.csv` con 16 tipos de evento y hora del navegador | A1 (p. 16, l. 504-505); A9 (p. 22, l. 692-696) | Al día en lo esencial; faltan el reloj del navegador, `LOGOUT` y que `BOSS_MESSAGE_SENT` no se usa |
| `2d822e5`, `f8c5d01`, `927ceac` | #37, #38, #53 | Informe PDF de cada participante: línea de tiempo, guía «How to read this report», gráficos | — | No aparece (no hace falta) |
| `9cde132` | #44 | Versión A/B al darse de alta; condición calculada; columnas `Version` y `Case_Set` | p. 7, l. 195-200; A2 (p. 18, l. 536-542); Tabla A4 | Al día, salvo los reemplazos (promete más) |
| `6fd0f91` | #45 | Mensajes del jefe según la versión | A5 (p. 20, l. 603-621) | Al día en calentamiento y bloques con interrupciones; desactualizado en bloques sin interrupciones |
| `fe2b7c0` | #41 | Nombres en clave sin regla (ADR 0002) | p. 7, l. 170-171; A2 (p. 18, l. 547-552) | Al día; matiz: la tabla del experimentador da set y versión, no condición |
| `80928c9`, `617df0d` | #39, #40 | Panel del experimentador: acceso, completitud, descargas | — | No aparece |
| `93978ab` | #46 | Notas en español anotadas por oración; `logicalForm` y `breachTypes` | A2 (p. 16-17, l. 516-531) | Al día |
| `50c5225` | #47 | R6 de IntPhD, R5 de Prof, ambigüedades, errata y caso 2 como rechazo | Tabla A2; p. 16, l. 512-515; p. 18, l. 543-546 | Al día (el PDF ya lo daba por hecho); cifras de la Tabla A3 desactualizadas |
| `7256d3e` | #59 | R6 de SpinOff como negación | Tabla A2; p. 16, l. 509-511; p. 17, l. 529; p. 21, l. 664-667 | Desactualizado |
| `ba2b789` | #48 | Una oración afín por nota, 12 por forma, sin presupuestos | A2 (p. 17, l. 519-524); Tabla A3 | Al día en la estructura; desactualizado en cifras; falta que la afín apunta a una regla que se cumple |
| `eeb9b32` | #49 | `Logical_Form`, `Breach_Type`, `Akin_Rule_ID`, `Akin_Rule_Logical_Form` | p. 17, l. 530-531; A7 (p. 21, l. 647-649) | Al día salvo redacción («type of each noise sentence») |
| `1f1362b` | #54 | Recargar con la valoración abierta guarda el tramo | A1; 4.2 *Data processing* (p. 8, l. 219-221) | No aparece |
| `c832bdd` | #56 | Desplegable inactivo durante el sello del veredicto y mientras se abre un expediente | Tabla A1; exclusiones (p. 8, l. 224-226) | No aparece |
| `65d5908` | #55 | Cerrar sesión con un caso en curso guarda la suspensión (`LOGOUT`) | A1; 4.2 | No aparece |
| `5f62a4c` | #57 | Alarma y aviso de tiempo agotado una vez por expediente | p. 7, l. 180-181; A9 (p. 22, l. 702-703) | Al día en lo esencial; falta el instante de la alarma |
| `17adee4` | #58 | Final del experimento con reintentos y con su hora real | Exclusiones (p. 8, l. 223); A9 (p. 22, l. 706) | No aparece |
| `f4bb4be`, `1c0c80d` | #32 | Pruebas obsoletas; bytecode de Python | — | Sin efecto |
| `1aa2ea4`, `d431d98`, `2fbfcea`, `26216cf`, `238e7fb`, `87aab95` | PR #51 | Informe de investigación, glosario, metodología, ADR 0003 | 4.1 y A2 en general | Fuente de lo que el PDF ya recoge |
| — | #29 (abierta) | Envío por Microsoft Graph y hora de envío | p. 7, l. 193-194; p. 22, l. 696 | Promete más |

## 4. Sección por sección

### 4.1 Diseño y factores

- PDF: 2×2 intra-sujeto; Dificultad = 3 o 6 reglas por caso con el mismo presupuesto; Interleaving = secuencial o con interrupciones urgentes; un bloque de tres expedientes por condición; 12 expedientes y 36 casos (PDF p. 6, l. 140-147; Fig. 1).
- Plataforma: igual. 12 expedientes experimentales de tres casos en `prisma/seed/seed_data/dossiers.json`, `Rules_Count` de 3 o 6, y la condición calculada con la versión (`src/lib/experiment-factors.ts:95-133`) [C]. Coinciden.

### 4.2 Participantes, versiones y reemplazos

- PDF: 48 participantes válidos, 24 por versión; los excluidos se reemplazan dentro de su versión, hasta 72 sesiones (PDF p. 6, l. 152-157); versiones alternas por orden de alta, y el reemplazo hereda la versión del excluido (PDF p. 18, l. 539-540).
- Plataforma: la versión se asigna al crear el usuario en su primer inicio de sesión, con `nextVersion(await tx.user.count())` (`src/app/actions.ts:24-29`; `src/lib/experiment-factors.ts:57-62`), y ya no cambia; las filas anteriores valen «A» (`prisma/schema.prisma:21`) [C]. Cuenta todos los usuarios de la base, de prueba incluidos; no hay forma de fijar la versión de un reemplazo. La base local tiene hoy un usuario, en A [C]. El panel muestra cuántos hay de cada versión (`src/app/experimenter/page.tsx:22`, `32`) [C].
- Estado: el PDF promete más. Pregunta 9.

### 4.3 Reglas, formas lógicas y tríadas

- PDF: seis reglas por convocatoria en dos tríadas, cada una con una conjunción, una disyunción y una negación (PDF p. 7, l. 162); la Tabla A2 marca R6 «¬ (a in SpinOff)» y A8 dice que R6 de SpinOff es atómica (PDF p. 21, l. 667).
- Plataforma: las 18 reglas llevan `logicalForm`, y R6 de SpinOff es `NEGATION` en 3_E_I, 3_D_NI y 3_D_I, de modo que cada tríada es una conjunción, una disyunción y una negación en las tres convocatorias [C: recuento sobre `dossiers.json`; prueba `src/notes-es.test.js:110`]. Redacción española: «El personal investigador del plan de contratación no debe estar compuesto exclusivamente por perfiles sénior (nivel postdoctoral o superior).» (`7256d3e`; prueba `src/notes-es.test.js:194`). Los 9 casos con R6 activa conservan su veredicto y sus incumplimientos [D: `7256d3e`].
- La redacción inglesa de `dossiers.json` sigue siendo la antigua, tanto en R6 de SpinOff («The hiring plan must include at least one junior profile…») como en R5 de Prof [C]. Es deliberado: solo se reescribe el español (#43). La Tabla A2 del PDF es una traducción propia y ya tiene R5 de Prof nueva [C contra `text_es`].
- Carga de negación por tríada (A8): SpinOff R4–R6 pasa de 0 a 1 elemento negativo (informe de investigación, sección 2.3, punto 4) [D].
- «The evidence sentences of the notes are affirmative statements, except for R6 of the doctoral mobility call» (PDF p. 16, l. 511-515) es demasiado fuerte [C: recuento de las oraciones de evidencia con «no», «ningún», «nunca», «ni» o «sin»]. R4 de IntPhD se cumple con una oración negada en 6 casos («Dicho simulador no está disponible en mi universidad de origen»), porque la regla incrusta una negación, y 6 contradicciones se dicen con oraciones negadas: R5 de IntPhD ×3 («No me comprometo…»), R4 de Prof ×2 y R5 de SpinOff ×1. La convención de mundo cerrado sí vale para todas las reglas: R6 de IntPhD tiene su oración negada en los 6 casos en que se cumple, también en 1_D_NI 1.1 y 1.3 desde `50c5225`, y lo exige la prueba `src/notes-es.test.js:156` [C].

### 4.4 Casos, incumplimientos y caso interrumpido

- PDF: un caso que se aprueba y dos que se rechazan; 51 incumplimientos en los 24 rechazos, 33 por contradicción y 18 por omisión; las conjunciones fallan por omisión en 13 de 15; las negaciones, por contradicción en las 15; 33 % y 31 % de juicios incumplidos (PDF p. 7, l. 167-168; p. 17, l. 525-531; Tabla A3).
- Plataforma [C: recuento sobre `dossiers.json`]: 51 incumplimientos, 33 por contradicción y 18 por omisión. Conjunción: 13 omisiones y 2 contradicciones. Disyunción: 5 y 13. **Negación: 0 y 18.** Fácil: 18 de 54 juicios (33 %); Difícil: 33 de 108 (31 %). Los rechazos incumplen 1 o 2 reglas en Fácil y 2 o 3 en Difícil. Todo coincide salvo «all 15», que ahora es 18 de 18.
- Caso interrumpido: el caso 2 de los 8 expedientes de IntPhD y Prof es un rechazo con 2 incumplimientos en Fácil y 3 en Difícil, en los dos sets [C; prueba `src/notes-es.test.js:137`]. El PDF ya lo dice (PDF p. 7, l. 191-192; p. 18, l. 543-546). Al día.
- El caso que se aprueba ocupa la 1.ª posición en 4 expedientes, la 2.ª en 3 y la 3.ª en 5 [C]. El PDF solo dice que hay uno por expediente (PDF p. 21, l. 670-671).

### 4.5 Notas: oraciones de evidencia y oraciones afines

- PDF: dos oraciones que no son evidencia en todas las condiciones, una que describe el entorno y otra que se parece a la evidencia de una regla activa, repartidas por igual entre las tres formas (PDF p. 16-17, l. 516-524). La Tabla A3 avisa de que sus cifras son las del 15 de noviembre.
- Plataforma [C], a 18 de noviembre: cada nota tiene exactamente dos oraciones que no son evidencia, una sobre el entorno (`AMBIENT`) y una afín (`AKIN`) con su `akinRule` (36 de 36); las afines apuntan a 12 conjunciones, 12 disyunciones y 12 negaciones, cuatro de cada forma por convocatoria; ninguna de las dos da una cantidad en euros (pruebas `src/notes-es.test.js:59`, `79`, `102`). **La afín siempre apunta a una regla que se cumple y tiene su propia evidencia en la misma nota** (`ba2b789`; prueba `src/notes-es.test.js:92`). El PDF no lo dice, y es lo que acota el análisis exploratorio «by the presence of a rule-related noise sentence» (PDF p. 21, l. 648-649): la oración afín solo puede provocar falsas alarmas, nunca omisiones. Desde #60 las dos son afines, una de cada sentido (propuesta 6.3).
- El ejemplo del PDF para R6 de IntPhD («The applicant took part in an opinion article published in the local newspaper», PDF p. 17, l. 522-523) corresponde a la oración real «Participé en un artículo de opinión publicado en el diario local de mi ciudad.» (1_E_I 1.3) [C]. Las notas de IntPhD y Prof van en primera persona.
- Cifras actuales con el mismo método: palabras separadas por espacios sobre la unión de `sentences_es`. Aplicado al material del 15 de noviembre (`a8d424c`), da exactamente las cifras antiguas: 64–98, 68–117, 103–149 y 108–154 [C].

| | Fácil | Difícil |
|---|---|---|
| Tríadas con evidencia en la nota | 1 | 2 |
| Oraciones por nota | 5–6 | 7–10 |
| Oraciones de evidencia | 3–4 | 5–8 |
| Oraciones que no son evidencia | 2 (una sobre el entorno, una afín) | 2 (una sobre el entorno, una afín); desde #60, 2 afines, una de cada sentido |
| Palabras por nota | 65–101 (media 84,2) | 103–160 (media 133,9) |
| Incumplimientos por caso que se rechaza | 1 o 2 | 2 o 3 |
| Juicios incumplidos | 18 de 54 (33 %) | 33 de 108 (31 %) |

  Los dos sets de Fácil quedan igualados en longitud (media de 83,8 y 84,7 palabras), cuando antes las notas de E_I eran unas 11 palabras más largas que las de E_NI (informe de investigación, sección 2.3) [C].

### 4.6 Dificultad, presupuesto de 180 s y tiempo agotado

- PDF: 180 s por expediente en todas las condiciones; el límite es blando: a cero suena un aviso y el participante termina el expediente (PDF p. 7, l. 176-181).
- Plataforma [C]: `timeLimit: 180` en todos los expedientes, calentamiento incluido (`prisma/seed/seed.ts:24`); la cuenta atrás se queda en 0 mientras el tiempo oculto sigue (`src/app/dashboard/participant-session.ts:521-525`); `DOSSIER_TIME_UP` lleva el instante exacto en que la cuenta llega a 0, una vez por expediente (`participant-session.ts:252-262`), y marca `Timed_Out` en `dossiers.csv` (`src/lib/participant-events.ts:188-193`); la alarma son tres pitidos de unos 0,8 s (`src/lib/alert-sound.ts:33-54`) y el aviso visual dura 6 s (`DashboardClient.tsx:398-402`), una vez por expediente desde #57. Coincide con el PDF.
- Lo que el PDF no dice:
  - El aviso y el tutorial anuncian **60 s de penalización** (`src/lib/i18n.ts:655`, `664`) que no se aplican. La puntuación es la media de la precisión por segundo de cada caso (`src/app/dashboard/verdict.ts:157-158`; `src/lib/scoring.ts:42-45`), sin término de penalización desde `fb5fa1b` [C].
  - En los últimos 30 s la cuenta atrás se pone roja y parpadea, y sigue así todo el tiempo extra (`DashboardClient.tsx:1217`) [C]. Es un estímulo visual más frecuente en Difícil, que A8 no cita entre las fuentes de luminancia (PDF p. 21, l. 662-663).
  - Cada suspensión o recarga guarda el tiempo del expediente en segundos enteros, así que la cuenta atrás devuelve al participante menos de 1 s por suspensión (`participant-session.ts:521`; `participant-events.ts:49`) [C]. Es irrelevante para el análisis, pero matiza «stay accurate» (PDF p. 16, l. 499).

### 4.7 Interrupción y mensajes del jefe

- PDF: el jefe asigna cada expediente por Teams (PDF p. 7, l. 182-184); en los bloques sin interrupciones llegan tres encargos, cada uno 60 s después del NASA-TLX anterior (l. 184-185); en los bloques con interrupciones, cinco mensajes, y los dos urgentes llegan cuando el participante hace la primera marca del caso 2 (l. 185-188); los dos últimos, tras el mismo descanso (l. 188-189); la plataforma envía los mensajes por Microsoft Graph y registra cada hora de envío (l. 193-194; p. 22, l. 696).
- Plataforma [C]:
  - **Estructura de los bloques: igual.** Tres encargos barajados, cinco mensajes anidados en orden fijo, y la versión elige el set (`messages.py:125-146`, `234-241`, `285-327`); la semilla y la versión quedan en el log (`messages.py:391-405`).
  - **Envío: manual.** `messages.py` muestra cada mensaje para copiarlo en Teams y avanza con Enter (`messages.py:3`, `336-348`); el log no guarda horas de envío; `BOSS_MESSAGE_SENT` está reservado sin uso (`src/lib/participant-events.ts:57`); #29 sigue abierta, con la viabilidad en el tenant por comprobar [D]. ADR 0001 admite los dos caminos.
  - **Momento: depende del experimentador.** La plataforma no avisa de la primera marca del caso 2 (las marcas solo llegan al servidor con la suspensión o el veredicto, como señala #29) ni de los 60 s tras `NASA_TLX_SUBMITTED`. El experimentador tiene que ver la pantalla del participante [C por ausencia; D: #29].
  - **Textos (A5).** Los del calentamiento y los cinco de los bloques con interrupciones coinciden palabra por palabra con `messages.py:127-145` [C]. **Los bloques sin interrupciones usan tres textos, uno por convocatoria, y no uno** (`messages.py:132-136`): «Cuando puedas, échale un vistazo al {IntPhD}. Gracias.», «Hola, necesito que tramites el {Prof} cuando tengas un hueco.» y «Hola, revisa el {SpinOff} cuando puedas, sin prisa.». Cada hueco recibe el nombre en clave completo, por ejemplo «Exp 24-Otter IntPhD». Con esto se cierra el TBD de A5 (PDF p. 20, l. 605-606).
- Estado: el diseño coincide; el PDF promete más en envío, horas y temporización. Consecuencias en 4.12.

### 4.8 Contrabalanceo, aleatorización, orden de las reglas y nombres en clave

- Contrabalanceo: en la versión A, el set 1 va sin interrupciones y el 2 con ellas; en la B, al revés (`src/lib/experiment-factors.ts:68-71`), como en la Tabla A4 (PDF p. 18) [C]. Las exportaciones derivan la condición de la versión (`docs/EXPORTS.md`, §2) [C]. Al día.
- Orden de los bloques y de los expedientes de los bloques sin interrupciones: lo fija la semilla de `messages.py`, que queda en `logs/` (PDF p. 7, l. 199-200) [C]. La semilla no queda unida al participante en la plataforma; el orden vivido sí sale en `Presentation_Order`.
- Orden de las reglas: barajado determinista por participante y caso con la semilla `hashSeed(userId:caseId)` (`DashboardClient.tsx:935`; `src/lib/shuffle.ts:13-34`), igual al reanudar (PDF p. 18, l. 532-535) [C]. `Panel_Position` lo exporta. Al día.
- Nombres en clave: mamíferos, plantas y colores en inglés, iguales para todos, agrupados por convocatoria y en orden alfabético (`dossiers.json`, `orderIndex` 3–14; `src/lib/code-names.test.js`) [C]. Matiz a «the experimenter holds the table that maps them to the conditions» (PDF p. 18, l. 549-550): con el contrabalanceo, la tabla da convocatoria, dificultad, set y en qué versión se interrumpe cada expediente (`src/app/experimenter/code-names.ts:20-42`) [C].

### 4.9 Procedimiento

- **Carta de bienvenida** en la portada, que anuncia los mensajes por Teams y las tareas prioritarias (PDF p. 16, l. 495-497): `src/app/page.tsx:37-39`; `src/lib/i18n.ts:367` [C]. Al día.
- **Cuestionario inicial** (PDF p. 8, l. 204-205; A6, p. 20, l. 623-628) [C: `src/app/questionnaire/schema.ts`; `src/app/questionnaire/QuestionnaireForm.tsx`; `prisma/schema.prisma:202-225`]: edad (número de 18 a 100); género (hombre o mujer); lengua materna (6 opciones); estudios (14 ramas); trabajo actual (texto libre); uso del ordenador en el trabajo diario (5 niveles); mano dominante (diestra, zurda, ambidiestra); «¿Usa gafas durante el experimento?» (sí o no); somnolencia y hambre (5 niveles cada una); y cuánto hace que fumó, tomó cafeína, bebió alcohol, hizo actividad física moderada o intensa y sintió estrés (6 intervalos, de «< 15 min» a «> 3 h / nunca»). Se cierra tecleando «Estoy preparado». **Faltan** las dos preguntas de cribado y las lentillas. El CSV heredado por expediente aún escribe `Heart_Disease` y `Heart_Medicine` con campos que ya no existen (`src/app/dashboard/actions.ts:692`, `717`) [C].
- **Línea base de 120 s** con el vídeo del acuario sin sonido (PDF p. 8, l. 205-206): el vídeo es `muted` y los 120 s los cuentan tics de `setInterval`; después el participante pulsa un botón para seguir (`DashboardClient.tsx:486-498`, `950-957`) [C]. **Ni el inicio ni el fin de la línea base quedan registrados**: el evento más cercano es `EXPERIMENT_STARTED`, al enviar el cuestionario (`src/app/actions.ts:64-71`, `105`) [C]. Si la línea base entra en algún análisis o comprobación, solo se podrá situar con el UI log o la cámara.
- **Tutorial de diez pasos**, siempre disponible (PDF p. 16, l. 497): `src/lib/i18n.ts:658-667`; se puede reabrir (`DashboardClient.tsx:564`) [C]. El paso 3 enseña el mundo cerrado y avisa del barajado; el paso 6 llama «dificultad» a la valoración; el paso 7 anuncia la penalización.
- **Calentamiento**: un expediente de 1 regla y otro de 8, de tres casos cada uno, encargados por mensajes en orden fijo (PDF p. 8, l. 206-208): `W_T_1` y `W_T_2` en `dossiers.json`; `messages.py:127-130` [C]. Sus tramos y eventos salen con `Phase = WARMUP` (`src/lib/experiment-factors.ts:111`; `b0cca36`) [C]. Al día.
- **Vídeo del acuario en las esperas** (PDF p. 8, l. 208): `DashboardClient.tsx:1044-1050` [C]. Al día.
- **Resultados y clasificación** (PDF p. 8, l. 209): la pantalla existe, pero la clasificación sale vacía (resumen, punto 8), y la puntuación propia promedia también los 6 casos del calentamiento y los 10 de `B_T_Identities` como ceros (`src/lib/scoring.ts:80-83`, `118-121`), la misma cifra que exporta `Global_Performance` (`src/lib/participant-export.ts:309`) [C por lectura]. La instrucción de trabajar «lo más rápido posible sin cometer errores» (PDF p. 22, l. 679) está en `src/lib/i18n.ts:413` [C]. Al día.
- **Botón «Cerrar sesión»** en la cabecera durante la tarea (`src/app/dashboard/page.tsx:58`) [C]. El PDF no lo prevé; desde #55, cerrar sesión con un caso en curso guarda una suspensión `LOGOUT`.

### 4.10 Relojes, tramos, suspensiones y registro de eventos (A1)

La Tabla A1 coincide fila por fila con la sesión del participante (`src/app/dashboard/participant-session.ts`) [C]:

| Momento (Tabla A1) | PDF: experimento / expediente / caso | Código | Coincide |
|---|---|---|---|
| Trabajando en un caso | corre / corre / corre | `openDossier` (`:273-293`) | Sí |
| Leyendo al jefe en Teams | corre / corre / corre | ninguna acción; relojes en hora real (`:174-185`) | Sí |
| Valoración 0–10 abierta | pausa / pausa / pausa | `giveVerdict` para los tres, desde el sello de 0,5 s (`:295-306`) | Sí |
| Otro expediente elegido, confirmación abierta | corre / pausa / pausa | `chooseDossier` (`:367-381`) | Sí |
| Cambio confirmado | corre / suspendido / suspendido | `confirmDossierChange` y `DOSSIER_SUSPENDED` (`:391-396`); el tramo acaba en la elección (`:502-514`) | Sí |
| Cambio cancelado | corre / sigue / mismo tramo | `cancelDossierChange` (`:383-389`) | Sí |
| NASA-TLX | pausa / parado / parado | `verdictStored` del último caso (`:329-334`) | Sí |
| Sin expediente abierto (acuario) | corre / — / — | `loadSession` y `closeDossier` (`:210-220`, `355-365`) | Sí |
| Cuenta atrás en 0 | corre / se queda en 0 y suena / corre | `readSession` y `timeUp` (`:398-403`, `521-525`) | Sí |
| «Volver» desde la valoración | — | mismo tramo, relojes en marcha (`:313-322`) | No está en la tabla |
| Cerrar sesión con un caso en curso | — | suspensión `LOGOUT`, tramo hasta el clic (`:411-424`) | No está en la tabla |
| Recarga de la página | solo como evento | `PAGE_RELOADED`; suspensión por baliza; tramo nuevo al volver (`DashboardClient.tsx:404-431`; `src/lib/interruption.ts:37-103`) | No está como fila |

- Eventos: el PDF enumera elección, confirmación y cancelación de expediente, suspensión, reanudación, marca de regla, veredicto, valoración, NASA-TLX, tiempo agotado y recarga (PDF p. 16, l. 504-505). La plataforma tiene 16 tipos (`src/lib/participant-events.ts:20-37`) y las marcas van aparte, en `rule_events.csv` [C]. Faltan en el PDF el inicio y el fin del experimento, la apertura, el «Volver» y la confirmación de la valoración, la apertura y el envío del NASA-TLX, el cierre de sesión (`LOGOUT`, `participant-events.ts:47`) y el hecho de que `BOSS_MESSAGE_SENT` no se usa.
- Relojes de las horas: todos los eventos, tramos y marcas llevan la hora del navegador; solo `EXPERIMENT_STARTED` lleva la del servidor (`participant-events.ts:64-65`) [C]. `Session_Started_At`, `Session_Finished_At`, `CreatedAt` y `Experiment_Finished_At` son del servidor (`docs/EXPORTS.md`, §3) [D]. En un único ordenador coinciden, que es lo que supone A9 (PDF p. 22, l. 693-694).

### 4.11 Medidas

- **Valoración 0–10**: resumen, punto 3. El formato, además, es un campo de texto que solo admite enteros de 0 a 10 (`DashboardClient.tsx:1420-1444`), no una escala visual de once puntos.
- **NASA-TLX**: seis subescalas de 0 a 10 con deslizador de paso 1 (`NasaTlxModal.tsx:208-211`), guardadas ×10 (`src/app/dashboard/actions.ts:564-569`); 15 comparaciones por pares con pesos que suman 15 (`NasaTlxModal.tsx:92-117`); puntuación ponderada con el rendimiento invertido (`NasaTlxModal.tsx:119-133`) [C]. Coincide con A6 (PDF p. 21, l. 632-635) salvo `RTLX` (resumen, punto 5). Además, `PerformanceWeighted` usa el rendimiento sin invertir (`export-normalized.ts:563`), así que las seis aportaciones no suman `OverallScore` cuando el rendimiento tiene peso [C].
- **Rendimiento y tiempos**: precisión por regla; aciertos, omisiones y falsas alarmas; d′ y C con corrección log-lineal (`docs/EXPORTS.md`, §5) [D]; tiempo por caso (`TimeSpent_Ms`, suma de los tramos), latencia de la primera acción (`First_Action_Ms`), tiempo de reanudación (`Resumption_Lag_Ms`) y revisiones de marca (`Mark_Revisions`) (`export-normalized.ts:262-298`) [C]. Cubren lo que piden PDF p. 8, l. 215-216 y A7 (PDF p. 21, l. 641-646), con la salvedad de 4.12.
- **Propiedades de cada ítem (#49)**: `Logical_Form` y `Breach_Type` por juicio de regla, y `Akin_Rule_ID` y `Akin_Rule_Logical_Form` por caso (`export-normalized.ts:390`, `420-421`; `src/lib/item-properties.ts:43-62`) [C]. El tipo de oración no salía oración por oración, pero con dos oraciones fijas por nota la regla afín era toda la información que hacía falta; desde #60, `cases.csv` lleva las dos afines y `case_rules.csv`, su sentido (PDF p. 17, l. 530-531).

### 4.12 Procesado, exclusiones y calidad de los datos

- **Ventanas de caso** (PDF p. 8, l. 219-221): los tramos tienen `Lap_Started_At` y `Lap_Ended_At` con el reloj del navegador (`case_laps.csv`) [C]. Los huecos de recarga y de cierre de sesión quedan fuera de los tramos, y `events.csv` permite medirlos: de `PAGE_RELOADED` a `DOSSIER_RESUMED`, y de `DOSSIER_SUSPENDED` con `LOGOUT` a `DOSSIER_RESUMED` (`docs/EXPORTS.md:287-292`) [D].
- **Tramos que no vienen de una interrupción.** El glosario define el tiempo de reanudación desde el inicio de un tramo posterior a una suspensión (`GLOSSARY.md:81-83`), pero la exportación marca como interrumpido cualquier caso que tuviera un tramo guardado antes del veredicto (`src/app/dashboard/actions.ts:348-349`) y promedia todos los tramos posteriores al primero (`export-normalized.ts:262-298`, `448`) [C]. Desde #54 y #55 hay más tramos de ese tipo, porque ya no se pierden. El PDF tiene que definir qué cuenta como reanudación (propuesta 6.15).
- **Exclusión por cambio tardío y OC3** (PDF p. 8, l. 224-226; Tabla 2): si el participante cambió antes del veredicto del caso interrumpido se lee en `events.csv` (un `DOSSIER_SUSPENDED` antes del `VERDICT` del caso 2) [C]. Desde #56 no se puede elegir otro expediente durante el sello ni la valoración (`participant-session.ts:451-453`), así que «antes del veredicto» es antes del clic en Aprobar o Rechazar. En cambio, «≥ 90 % of urgent messages interrupt a case before its verdict» exige la hora de llegada de cada mensaje, que la plataforma no tiene (4.7): tendrá que salir del UI log o de Teams.
- **Fidelidad de la condición**: la condición exportada se calcula con la versión guardada (`src/lib/experiment-factors.ts:95-133`), no con lo que pasó. Si el experimentador lanza `messages.py` con la otra versión, los datos dirán «con interrupciones» donde el participante no las tuvo [C]. Se puede comprobar con `events.csv`: en cada bloque con interrupciones deben aparecer las suspensiones de IntPhD y Prof.
- **Tiempo agotado y ventana de 5 s** (PDF p. 22, l. 702-703): desde #57 hay como mucho una alarma por expediente [C]. Pero `DOSSIER_TIME_UP` lleva el instante en que la cuenta llega a 0, no el de la alarma, que suena cuando la pantalla lo nota (repintado cada 250 ms, `src/app/dashboard/hooks/useParticipantSession.ts:39`, `123`, y más tarde con el navegador en segundo plano); el aviso visual dura 6 s; y si en esos 250 ms se confirma otro expediente, se cierra sesión o se recarga, el tiempo agotado queda registrado sin alarma (`5f62a4c`) [C/D]. Propuesta 6.16.
- **Final del experimento (#58)**: se guarda reintentando a los 2, 5 y 10 s y luego cada 30 s (`DashboardClient.tsx:146`, `794-804`), y `experimentFinishedAt` es la hora de `EXPERIMENT_FINISHED` pasada al reloj del servidor (`src/app/dashboard/actions.ts:439-456`) [C]. Antes, un fallo dejaba la exportación parcial y el panel en «In progress» aunque el participante hubiera terminado (#58) [D]. Refuerza el criterio «do not complete the four blocks» (PDF p. 8, l. 223), que el panel comprueba con NASA-TLX 12/12, valoraciones 36/36 y veredictos 36/36 (`src/app/experimenter/completeness.ts:39-64`) [C].
- **Ausentes «with a flag»** (PDF p. 22, l. 708-709): un NASA-TLX ausente sale vacío con `NASA_Submitted = FALSE` (`export-normalized.ts:548-550`) [C]; una valoración ausente sale como celda vacía, sin columna de marca (`export-normalized.ts:391`) [C], aunque el flujo actual no deja guardar un veredicto sin valoración. El arreglo de los NASA-TLX a cero sigue sin verificarse en una ejecución completa (#31, «Further Notes»; #6 abierta) [D].

### 4.13 Plan de análisis y potencia

- Las exportaciones tienen todo lo que usa el modelo de H1: `Version`, `Trial_Number` (posición del caso en la sesión), `Call` y `Case_Number` (`docs/EXPORTS.md`, §2) [C]. El modelo del PDF ya incluye la versión y los interceptos por caso (PDF p. 8, l. 232-236), que es lo que pide el comentario de #50. Al día.
- Lo que el comentario de #50 pide declarar y el PDF no dice con todas las letras: en Fácil la tríada va unida a su set (R1–R3 solo en el set 1, R4–R6 solo en el 2), y eso es lo único que queda mezclado [D: #50]. La Tabla A4 lo muestra, pero A8 no lo nombra como límite (propuesta 6.13).
- A3 y A4 no dependen de la plataforma, salvo en que A4 usa las ventanas del calentamiento como referencia (PDF p. 19, l. 589-591); esas ventanas existen, como tramos con `Phase = WARMUP` [C].

### 4.14 Gestión de datos y exportaciones

- La plataforma escribe por participante 11 CSV, un diccionario de datos, un PDF y un ZIP (`docs/EXPORTS.md`, §1), y el panel los regenera desde la base (#40) [D/C]. El PDF solo promete depositar materiales, plataforma, scripts y datos (PDF p. 10, l. 273-277). Al día; el panel y el diccionario se pueden citar en A9.
- `Dossiers_Version` es una huella de los nombres y las reglas, no del texto de los casos (`src/lib/participant-export.ts:224-240`). El diccionario de datos dice lo contrario (`export-codebook.ts:170`), y `docs/EXPORTS.md:344-346` dice lo correcto [C]. Un cambio solo en una nota no cambia la huella.
- El idioma de la sesión no está en ningún CSV (cabeceras de `export-normalized.ts`) [C].

### 4.15 Idioma

- PDF: el español es la versión de referencia, la única revisada oración por oración, y la que usan las sesiones (PDF p. 18, l. 553-555; p. 22, l. 681).
- Plataforma: resumen, punto 11. Las notas en inglés, alemán, italiano y francés no tienen los cambios de #47 y #48, pero se corrigen con los mismos `failedRules`. En inglés, por ejemplo, 1_D_NI 1.1 y 1.3 no dicen nada sobre R6 de IntPhD, que cuenta como cumplida, y un participante que siga el mundo cerrado sumaría un error. La regla afín exportada es siempre la de la anotación española (`src/lib/item-properties.ts:50-54`) [C].

## 5. Los cinco arreglos del 18 de noviembre (#54–#58)

Ninguno cambia el diseño, las condiciones ni las medidas del PDF. Lo que sí cambia es que la plataforma ya cumple lo que el PDF da por hecho en esos casos límite.

| Ticket | Antes | Ahora | Qué toca del PDF | Qué conviene decir |
|---|---|---|---|---|
| #54, `1f1362b` | Recargar con la valoración abierta no guardaba nada: el caso volvía sin marcas, faltaba su tramo y la cuenta atrás recuperaba ese tiempo [D] | `suspensionAt` también suspende en la valoración, con el tramo acabado en el veredicto (`participant-session.ts:498-514`); si el veredicto ya llegó, el servidor no toca el caso (`src/lib/interruption.ts:54-65`) [C] | Tabla A1; ventanas de caso (p. 8, l. 219-221) | El tramo siguiente no es una reanudación tras una interrupción, y `events.csv` tendrá dos `VERDICT` de ese caso |
| #56, `c832bdd` | Durante los 0,5 s del sello se podía elegir otro expediente y confirmarlo sin suspender el anterior: sin tramo, sin marcas, sin eventos [D] | Solo se elige otro expediente trabajando en un caso o sin expediente abierto (`participant-session.ts:451-453`); el desplegable tampoco responde mientras se abre un expediente [C/D] | Datos del caso interrumpido; criterio de cambio tardío (p. 8, l. 224-226) | Una línea en A1: no se puede cambiar de expediente entre el veredicto y el caso siguiente |
| #55, `65d5908` | «Cerrar sesión» no descargaba la página y perdía tramo, marcas y tiempo [D] | Suspensión con `Detail = LOGOUT` y tramo hasta el clic (`participant-session.ts:411-424`); no se puede durante el sello, la valoración, una confirmación abierta ni mientras se abre un expediente (`:460-462`) [C] | Tabla A1; tiempo de reanudación | El hueco se mide con `events.csv` y queda fuera de las ventanas; el tramo siguiente no cuenta como reanudación |
| #57, `5f62a4c` | Volver a un expediente sin tiempo, o recargar, repetía la alarma y el aviso [D] | La sesión recuerda si el expediente ya avisó, y uno que se abre sin tiempo cuenta como avisado (`participant-session.ts:282-285`, `469-473`); queda un caso sin aviso (`5f62a4c`) [C/D] | Límite blando (p. 7, l. 180-181); exclusión de 5 s (p. 22, l. 702-703) | Una alarma por expediente; anclar la ventana de exclusión (propuesta 6.16) |
| #58, `17adee4` | Si fallaba guardar el final, no se reintentaba: exportación parcial, «In progress» y `Experiment_Finished_At` vacío [D] | Reintentos y hora real del final (4.12) [C] | Criterio de bloques completos (p. 8, l. 223); A9 | Nada obligatorio; si se cita el panel, su estado «completo» ya es fiable |

## 6. Cambios propuestos al texto del PDF

Redacción en inglés, como el PDF. Donde el cambio depende de una decisión, se dan las dos opciones y se remite a la sección 9.

**6.1 Tabla A2** (p. 17). Las reglas españolas cambiaron en #60: todas en indicativo, con los términos de las notas y un conectivo visible que coincide con la forma («and» o «both… and» en las conjunciones, «or» en las disyunciones y en ninguna otra regla, «not» en las negaciones). Propuesta para las filas que cambian, en la redacción inglesa de `docs/paper/research_method.tex`:
> R2: The applicant's doctoral thesis belongs to Computer Science or to Engineering. | The applicant holds a PhD in Computer Science or in a branch of Engineering. | The proposal includes at least one form of protection of the technology: a patent application or a software registration.
>
> R3: The host research group is not composed exclusively of researchers from institutions of a single country. | The applicant's teaching methodology does not rely exclusively on traditional, non-digital teaching methods. | The proposal does not have fewer than two partners external to the university.
>
> R4 (doctoral mobility): The work plan identifies a research resource that is available at the host institution and not available at the applicant's home university.
>
> R1 (assistant professor): The applicant has at least three years and at least 120 hours of university teaching.
>
> R5 (assistant professor): The applicant has published at least two works, each in an indexed journal or at an indexed conference.
>
> R6: The applicant has no previous publications co-authored with members of the host group. | The applicant's professional experience is not developed exclusively in the academic environment. | The research staff in the hiring plan is not composed exclusively of senior profiles (postdoctoral level and above).

La forma de R6 de SpinOff es «¬», y en el pie de la tabla sobra «*a* atomic requirement».

**6.2 Forma lógica y evidencia** (p. 16, l. 511-515). Ahora: «the evidence sentences of the notes are affirmative statements, except for R6 of the doctoral mobility call, which passes when the note contains a negated sentence (…)». Propuesta:
> The logical form is a property of the rule, not of the note. Evidence sentences are affirmative statements, including those that contradict an affirmative rule ("The only expected outcome of the stay is an internal report"). Only the evidence of R4 and R6 of the doctoral mobility call is negated, because these rules require an absence: R6 passes with a negated sentence that no previous publication is co-authored with the host group, present in every case where the rule is active and satisfied, and the second member of R4 states that the resource is not available at the home university. The closed-world convention therefore applies to all rules.

**6.3 Oraciones afines** (p. 17, l. 521-524). Desde #60 las dos oraciones de cada nota que no son evidencia son afines, una de cada sentido. Propuesta:
> Both noise sentences of a note are akin to an active rule: each resembles that rule's evidence without being it, so it changes no judgement. One suggests that its rule is breached and invites a false alarm if it is taken for the rule's evidence ("My thesis supervisor has not yet confirmed the dates of his own stay abroad", akin to R1 of the doctoral mobility call); the other suggests that its rule holds and invites a false alarm only if it is taken for the evidence, dismissed and the search stopped ("I have never met the members of the host group at a conference", akin to R6). They point to different rules, which hold in the case and have their own evidence in the same note, except in the six Easy cases where only one rule holds: there the breach-suggesting sentence points to the rule that the note contradicts. In each call and difficulty, each rule has one akin sentence of each kind, so each logical form has 24 of the 72 akin sentences, 12 of each kind, and no noise sentence states a monetary amount.

**6.4 Tabla A3** (p. 17). Pie actual: «Sentence and word counts correspond to the Spanish notes audited on 15 November 2026; the final counts follow the revision of the 36 notes». Propuesta: «Counts over the 36 Spanish notes used in the sessions; words are separated by spaces.» Fila «Words per note»: «67 to 102 (mean 84)» y «103 to 160 (mean 134)», contadas tras #60. Fila nueva opcional: «Evidence sentences per note: 3 to 4 | 5 to 8».

**6.5 Incumplimientos** (p. 17, l. 528-531). Propuesta:
> Conjunctions are breached by omission in 13 of 15 instances, disjunctions in 5 of 18, and negations never (18 of 18 by contradiction). The materials keep this association, balanced across the two case sets (9 omissions in each), and the platform exports the logical form of each rule, the type of each breach and, for each case, the rules that its two akin sentences resemble, with their logical forms and the kind of lure of each (A7). The interrupted case breaches the same logical forms in the same way in both case sets of a call and difficulty.

**6.6 A8, Materials** (p. 21, l. 664-667). Ahora: «…R3 of the assistant professor and spin-off calls combine two negative elements, the second with a decreasing quantifier, (…) and R6 of the spin-off call is atomic.» Propuesta:
> R4 of the doctoral mobility call embeds a negation; R3 of the assistant professor call combines a negation with a negative prefix ("non-digital"), and R3 of the spin-off call a negation with a decreasing quantifier ("fewer than two"), a form that costs more to process (Geurts and van der Slik 2005); R6 of the spin-off call negates an exclusivity restricted to the research staff. All rules are stated in the indicative, and each shows the connective of its form: "or" appears only in the disjunctions.

**6.7 Envío de los mensajes** (p. 7, l. 193-194; p. 22, l. 696). Depende de la pregunta 9.2.
- Si la plataforma envía por Graph antes del registro: mantener, y añadir «and records each send time in its event log».
- Si no:
> The experimenter sends the scripted messages from the supervisor's Teams account, in the sequence that the message generator produces from the participant's version and a logged seed, and follows a mirror of the participant's screen to send each urgent message right after the first rule mark of the second case. The send time of every message is taken from [the Teams message timestamps / the UI log].

**6.8 Descanso de 60 s** (p. 7, l. 184-185). Si se mantiene, decir quién lo cronometra y con qué: «each sent 60 s after the NASA-TLX of the previous dossier, timed by the experimenter [from the platform / with a timer]». Si no, «after a rest of about 60 s».

**6.9 Tiempo agotado** (p. 7, l. 180-181). Depende de la pregunta 9.4. Si se mantiene la penalización (y se implementa):
> The limit is soft: at zero, an alarm sounds once, a notice says that 60 s are added to the final score as a penalty, and the participant finishes the dossier.

Si se quita de la plataforma, el texto actual vale.

**6.10 A5, mensajes** (p. 20, l. 604-611). Quitar el TBD de l. 605-606 y sustituir la línea de los bloques secuenciales por:
> *Sequential blocks* (one per dossier, non-urgent, in random order): "Cuando puedas, échale un vistazo al Exp [IntPhD]. Gracias." (When you can, have a look at Exp [IntPhD]. Thanks.); "Hola, necesito que tramites el Exp [Prof] cuando tengas un hueco." (Hi, I need you to process Exp [Prof] when you get a moment.); "Hola, revisa el Exp [SpinOff] cuando puedas, sin prisa." (Hi, check Exp [SpinOff] when you can, no rush.)

**6.11 A6, cuestionario inicial** (p. 20, l. 623-628). Sustituir el TBD por los formatos reales (si no se añaden preguntas a la plataforma):
> *Initial questionnaire*, administered in the platform before the resting baseline. Demographics: age (number); gender (male, female); mother tongue (six options); field of study (14 fields); current occupation (free text); daily computer use at work (five levels, from rarely to usually); dominant hand (right, left, ambidextrous); glasses during the experiment (yes, no). Current state: drowsiness and hunger (five levels each); time since the last cigarette, caffeine, alcohol, moderate or intense physical activity and stressful experience (six intervals, from less than 15 min to more than 3 h or never). Screening, at recruitment: diagnosed heart condition (yes, no); medication that affects heart rate, such as beta-blockers or antiarrhythmics (yes, no).

**6.12 Valoración 0–10** (p. 8, l. 211-212; p. 20, l. 629-631). Depende de la pregunta 9.1. Si se mantiene el ítem del PDF, el texto no cambia y hay que cambiar la plataforma. Si se mantiene la plataforma:
> Reported CL comprises the rating after each case, an integer from 0 (none) to 10 (extreme) typed in answer to "Rate the cognitive load that this case required".

**6.13 A8, límite de los materiales** (p. 21, tras l. 669). Añadir, como pide el comentario de #50:
> Within the Easy level, each triad comes with its own set of notes (R1 to R3 with set 1, R4 to R6 with set 2), so a difference between the two Easy dossiers of a call cannot be attributed to the rules or to the notes separately; the counterbalancing version crosses both with Interleaving, and the case enters the models as a random effect.

**6.14 Versiones y nombres en clave** (p. 18, l. 539-540 y 549-550).
- «Participants receive the versions alternately in order of enrolment» → «alternately in order of registration on the platform». La parte de los reemplazos depende de la pregunta 9.9.
- «the experimenter holds the table that maps them to the conditions» → «the experimenter holds the table that maps them to the call, the difficulty and the material set, and states in which version each dossier is interrupted».

**6.15 Procesado** (p. 8, tras l. 221). Añadir:
> A resumption is the lap that opens when the participant returns to a case suspended by a confirmed switch after an urgent message. Laps that follow a page reload or a logout, which the event log marks, and switches that the supervisor did not request are flagged and kept out of the resumption measures; the gaps they leave fall outside the case windows.

**6.16 Ventana de exclusión del tiempo agotado** (p. 22, l. 702-703). Depende de la pregunta 9.11. Sin cambios en la plataforma:
> We exclude the samples from the expiry of the budget, logged at the instant the countdown reaches zero, to 6 s after it, which covers the alarm and the on-screen notice.

**6.17 A1, eventos y tabla** (p. 16, l. 504-505 y Tabla A1). Propuesta:
> The platform logs every event with its UTC time on the browser clock of the experiment computer: start and end of the experiment, selection, confirmation and cancellation of a dossier, suspension (by a switch or by a logout), resumption, rule mark, verdict, opening, cancellation and confirmation of the rating, opening and submission of the NASA-TLX, expiry of the budget (once per dossier, at the instant the countdown reaches zero) and page reload.

Filas nuevas de la Tabla A1: «Back from the rating dialog: runs / runs / same lap resumes»; «Logout with a case in progress: — / suspended / suspended».

**6.18 Ausentes** (p. 22, l. 708-709). Si la plataforma no añade una marca para la valoración: «The platform exports a missing NASA-TLX as empty values with a flag, and a missing rating as an empty value».

## 7. Riesgos para el envío del Stage 1

Por orden de importancia para un Registered Report, donde todo lo que difiera tras la aceptación es una desviación que hay que declarar.

| # | Riesgo | Por qué importa | Qué hace falta |
|---|---|---|---|
| 1 | La valoración 0–10 no es el ítem registrado (resumen, punto 3) | Es la variable dependiente de H1a y de H2 | Alinear plataforma (modal, tutorial, diccionario) o PDF (9.1) |
| 2 | Mensajes del jefe sin envío ni hora en la plataforma (4.7) | OC3, exclusión por cambio tardío, recorte de tramos y respuestas al mensaje urgente dependen de esa hora | Cerrar #29 o reescribir el PDF con el envío manual y la fuente de la hora (9.2) |
| 3 | Momento de las interrupciones y descanso de 60 s a mano (4.7) | La fidelidad de la manipulación queda en manos del experimentador | Aviso de la plataforma o protocolo escrito (9.3) |
| 4 | `RTLX` sin invertir (4.11) | Análisis de robustez de H1a | Corregir la exportación o recalcularlo en el análisis |
| 5 | Cribado cardiaco fuera de la plataforma (4.9) | Criterio de exclusión y frase del PDF | Añadir las preguntas o decir que solo se pregunta al reclutar (9.5) |
| 6 | Penalización anunciada y no aplicada; clasificación vacía (4.6, 4.9) | Incentivo descrito en A8; información falsa al participante, que el comité de ética debería conocer | Decidir (9.4) y arreglar la clasificación |
| 7 | Idioma no impuesto ni exportado (4.15) | Una sesión en otro idioma tendría otro material y se corregiría mal, sin rastro | Fijar el español y exportar el idioma (9.6) |
| 8 | Versión por recuento de usuarios; reemplazos; versión tecleada en `messages.py` (4.2, 4.12) | Equilibrio 24/24 y condición exportada | Asignación controlada y comprobación de fidelidad (9.9) |
| 9 | Suspensiones técnicas en las medidas de reanudación (4.12) | Tiempo de reanudación y casos interrumpidos | Definición en el PDF (6.15) y, si se quiere, columna en la exportación |
| 10 | Línea base sin horas en la plataforma (4.9) | Situar la línea base en la misma línea de tiempo | Eventos de inicio y fin, o decir que sale del UI log (9.10) |
| 11 | Instante de la alarma sin registrar (4.12) | Ventana de exclusión de A9 | Ampliar la ventana (6.16) o registrar el instante (9.11) |

## 8. Otros documentos del repositorio que ya no cuadran

- `docs/paper/research_method.tex`: ver sección 2.
- `docs/EXPORTS.md:556-559` sigue diciendo que E_NI usa siempre R1–R3 y E_I siempre R4–R6, lo que dejó de ser cierto con ADR 0003 y #44 [C]. `docs/EXPORTS.md:430` dice que `Global_Performance` es la media de los 36 casos, pero incluye el calentamiento y los ceros de `B_T_Identities` (4.9) [C].
- Diccionario de datos (`src/app/end-questionnaire/export-codebook.ts`): llama a la valoración «Self-reported difficulty» (`:88`), dice que `Is_Resumption` marca trabajo retomado tras una interrupción (`:121`) y que `Dossiers_Version` cambia con el texto de los casos (`:170`) [C]. Como la guía del PDF de cada participante se genera desde él (`f8c5d01`), los tres errores salen también allí.
- `docs/paper/2026-11-15-metodologia-y-diseno.md`: muchos «[Decidido]» ya están hechos en `develop` (contrabalanceo, caso 2, nombres en clave, relojes, eventos, panel, R6 de IntPhD, oraciones afines, propiedades exportadas) [D].
- Casillas de #50, frente al PDF v3 y a `research_method.tex`:

| Casilla de #50 | PDF v3 | `research_method.tex` |
|---|---|---|
| *Design*: contrabalanceo por versión y versión como covariable; fuera la tríada fija por condición | Hecho (p. 7, l. 195-200; Tabla A4; p. 8, l. 233) | Pendiente (líneas 144-166) |
| *Case Selection*: tríadas, evidencia y las oraciones que no son evidencia (entonces, de dos tipos); R5 de Prof nueva | Hecho (p. 16-17; Tabla A2), salvo R6 de SpinOff | Pendiente (R5 antigua, sin esas oraciones) |
| Caso interrumpido = caso 2, rechazo con 2 o 3 incumplimientos | Hecho (p. 7, l. 191-192; p. 18, l. 543-546) | Parcial: solo el momento (líneas 511-514) |
| Longitudes recalculadas sobre el español reescrito | Pendiente (Tabla A3; propuesta 6.4) | Pendiente (cifras del inglés) |
| Referencias nuevas en el `.bib`, solo las verificadas | Pendiente: 13 entradas sin completar (p. 10-14) | — |
| Comentario: en Fácil, la tríada va unida a su set | Implícito en la Tabla A4; falta como límite (propuesta 6.13) | Pendiente |
| Comentario: caso o expediente como efecto aleatorio | Hecho (p. 8, l. 235-236) | — |

## 9. Preguntas abiertas para el autor

1. **Ítem de la valoración 0–10.** ¿Se registra el ítem de esfuerzo mental de Paas («How much mental effort did this case require?») y se cambian el modal, el paso 6 del tutorial y el diccionario de datos, o se cambia el PDF para describir lo que hoy pregunta la plataforma («carga cognitiva requerida»)? ¿Escala tecleada o escala visual de once puntos? Si se cambia la plataforma, falta la redacción española aprobada; la traducción literal sería «¿Cuánto esfuerzo mental le ha exigido este caso?», con 0 (ninguno) y 10 (extremo).
2. **Mensajes del jefe.** ¿Se intenta #29 (Graph) antes del envío del Stage 1, o se registra el envío manual? En el segundo caso, ¿de dónde sale la hora de cada mensaje: de las marcas de tiempo de Teams, del UI log o de un botón en la plataforma que el experimentador pulse al enviar (el plan B de #29)?
3. **Temporización.** ¿Cómo sabrá el experimentador que el participante ha hecho la primera marca del caso 2 y que han pasado 60 s desde el NASA-TLX: pantalla duplicada, aviso de la plataforma, cronómetro? ¿Se mantiene la cifra exacta de 60 s?
4. **Penalización de 60 s.** ¿Se aplica en la puntuación y se declara en el PDF, o se quita del aviso y del tutorial? Ahora mismo se anuncia y no se aplica. Relacionado: ¿se arregla la clasificación (excluir `B_T_Identities` y el calentamiento) antes del Testeo Final (#27)?
5. **Cribado cardiaco y lentillas.** ¿Vuelven las dos preguntas de cribado al cuestionario de la plataforma, o el PDF dice que solo se hacen al reclutar? ¿Se pregunta por las lentillas, que importan para el seguimiento ocular?
6. **Idioma.** ¿Se fija el español en la plataforma durante la recogida (idioma por defecto o selector oculto) y se exporta el idioma de cada sesión? Mientras tanto, A2 promete algo que depende de que el experimentador elija bien.
7. **`RTLX`.** ¿Se corrige la exportación para invertir el rendimiento (y `PerformanceWeighted`), o se deja como está y el plan de análisis lo recalcula desde las subescalas? Lo primero evita que alguien use la columna tal cual.
8. **Suspensiones técnicas.** ¿Basta con la definición del PDF (propuesta 6.15), o se añade a `case_laps.csv` una columna con el motivo del fin de cada tramo (veredicto, cambio, recarga, cierre de sesión)? ¿Se quita el botón «Cerrar sesión» durante los bloques? ¿Qué se hace con un cambio que el jefe no pidió?
9. **Versiones y reemplazos.** ¿Cómo se garantiza el 24/24: base limpia antes de la recogida, asignación desde el panel del experimentador, o corrección manual? ¿Cómo hereda un reemplazo la versión del excluido? ¿Se añade al análisis una comprobación de que las suspensiones observadas coinciden con la versión?
10. **Línea base.** ¿Entra la línea base de 120 s en algún análisis o comprobación? Si es así, ¿se registran su inicio y su fin en `events.csv`, o se sitúa con el UI log o la cámara?
11. **Ventana de exclusión del tiempo agotado.** ¿Se amplía a 6 s desde `DOSSIER_TIME_UP` (propuesta 6.16), o se registra en la plataforma el instante en que suena la alarma? ¿Se menciona la cuenta atrás roja y parpadeante entre las fuentes de luminancia de A8?
12. **Qué documento se pone al día con #50.** El PDF del Registered Report (Overleaf) y `research_method.tex` ya divergen. ¿Sigue `research_method.tex` siendo la fuente del método, o pasa a serlo el PDF?

### Respuestas del investigador (19 de noviembre de 2026)

1. **Ítem de la valoración 0–10:** esfuerzo mental. La plataforma pregunta «¿Cuánto esfuerzo mental le ha exigido el caso N de [nombre en clave]?», de 0 (ninguno) a 10 (extremo), tecleado como hasta ahora. El aviso, el paso 6 del tutorial y el diccionario de datos dicen lo mismo, y el aviso ya no muestra el número interno del caso (`c4f0096`).
2. **Mensajes del jefe:** no se registra la hora de envío. El experimentador no tiene acceso a la plataforma durante la sesión. #29 sigue abierta, para una persona, y el artículo no dice que la plataforma registre los envíos.
3. **Temporización:** el experimentador sigue la pantalla del participante en un segundo monitor y usa un cronómetro; se mantienen los 60 s.
4. **Penalización de 60 s:** se sigue anunciando en el aviso, en el tutorial y en los resultados, pero no se aplica, y el artículo no la menciona. La clasificación ya funciona (`8726ac4`, `3fc76c8`).
5. **Cribado cardiaco y lentillas:** el cribado cardiaco se hace al reclutar y el artículo lo dice así. El cuestionario inicial pregunta por gafas o lentillas (`c4f0096`).
6. **Idioma:** se deja como está. El experimentador elige el español al empezar cada sesión, y ningún CSV exporta el idioma. Los CSV y el diccionario de datos siguen en inglés, para el artículo.
7. **`RTLX`:** ya invertía el rendimiento desde `14a3883`; la pregunta partía de un estado anterior.
8. **Suspensiones técnicas:** `case_laps.csv` dice por qué terminó cada tramo (`Lap_End_Reason`), y las medidas de reanudación solo cuentan los tramos que siguen a un cambio de expediente, no a una recarga ni a un cierre de sesión. «Cerrar sesión» desaparece mientras hay un caso en curso (`c4f0096`). Un cambio que el jefe no pidió no se puede distinguir, porque no se registra la hora de los mensajes.
9. **Versiones y reemplazos:** el experimentador puede fijar la versión de un participante desde su panel hasta que empieza el primer expediente experimental; así corrige una alta de prueba y da a un reemplazo la versión del excluido (`c4f0096`).
10. **Línea base:** no se registra en `events.csv`; si hace falta, se sitúa con el UI log o la cámara.
11. **Ventana del tiempo agotado:** no se descarta ningún dato; el tiempo agotado queda como covariable del expediente (`Timed_Out`). Queda por decidir si A8 menciona la cuenta atrás roja y parpadeante entre las fuentes de luminancia.
12. **Documento:** `docs/paper/research_method.tex` es la fuente del método, y es lo que pone al día #50.

Además:

- **Limitaciones:** el artículo declara como limitación que el descanso entre expedientes depende de cuándo envía el experimentador el siguiente mensaje. No declara el anidamiento fijo de los bloques con interrupciones, la regularidad de un caso aprobado por expediente ni el incentivo a la velocidad.
- **Vocabulario:** «set» en lugar de «juego», también en ADR 0003, y «oración afín» en lugar de «oración de ruido» o «ambiental».
- **Interfaz:** los textos del participante no se alinean con el glosario (siguen «convocatoria» en el selector, «Denegar» y «Reglas 1»).
- **`docs/paper/diseno_experimental.md`:** el documento de trabajo del 27 de octubre se queda fuera del repositorio.

### Respuesta del investigador (21 de noviembre de 2026)

1. **Ítem de la valoración:** escala de esfuerzo mental de Paas (1992), de 1 («esfuerzo mental muy, muy bajo») a 9 («esfuerzo mental muy, muy alto»), con las nueve etiquetas a la vista en los cinco idiomas y el número tecleado como hasta ahora. Ningún reloj corre con la valoración abierta, que ya era así. Sustituye a la respuesta 1 del 19 de noviembre: la pregunta no cambia, cambia el formato de respuesta (#63, ADR 0004). La propuesta 6.12 deja de aplicarse, y el término del glosario pasa a ser «valoración del esfuerzo mental». No hay una adaptación española validada de la escala; las etiquetas en español son una traducción literal propia.

## 10. Qué se comprobó y cómo

- **Material**: recuentos con un script sobre `prisma/seed/seed_data/dossiers.json` (formas lógicas, incumplimientos por forma y tipo, oraciones de evidencia y afines, reglas a las que apuntan las afines, caso 2, posición del caso que se aprueba, palabras por nota) y sobre la versión del 15 de noviembre sacada de `a8d424c`, que reproduce las cifras de la Tabla A3 [C].
- **Plataforma**: lectura de la sesión del participante, el registro de eventos, la suspensión, los factores, las propiedades de los ítems, la puntuación, el cuestionario, el NASA-TLX, las exportaciones, el panel del experimentador y `messages.py`, con sus pruebas [C]. La base local se abrió solo en lectura para ver que tiene 15 expedientes, entre ellos `B_T_Identities`, y un usuario de prueba [C].
- **Solo en documentos** [D]: el motivo y el escenario de cada arreglo (#54–#58), lo que falta por comprobar en #29, el estado sin verificar del NASA-TLX (#31, #6) y el razonamiento del comentario de #50.
- **No ejecutado**: la aplicación. Lo de la clasificación vacía es una inferencia del código (`src/lib/scoring.ts:157-178`) que conviene confirmar en el Testeo Final.
