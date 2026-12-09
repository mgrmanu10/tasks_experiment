# Datos de salida del experimento

Qué se exporta, qué significa cada columna y cómo se calcula cada métrica.

> Todas las rutas son relativas a `arstotzka/`. Los nombres de columna van en inglés
> porque así aparecen en los ficheros.

---

## 1. Qué se genera y dónde

Al terminar el experimento, cada participante produce una carpeta:

```
media/FullExperiment/<participante>_<AAAAMMDD_HHMMSS>/
├── <prefijo>_baseline.csv          1 fila   demografía y estado previo
├── <prefijo>_dossiers.csv         12 filas  una por convocatoria
├── <prefijo>_cases.csv            36 filas  una por caso   ← unidad principal
├── <prefijo>_case_rules.csv      ~162 filas una por juicio de regla
├── <prefijo>_case_laps.csv         var.     una por tramo continuo de trabajo
├── <prefijo>_rule_events.csv     ~162 filas una por clic de marca, con su instante
├── <prefijo>_events.csv            var.     una por evento de la sesión del participante, con hora UTC
├── <prefijo>_nasa_tlx.csv         12 filas  carga de trabajo por convocatoria
├── <prefijo>_conditions.csv        4 filas  una por celda del 2×2
├── <prefijo>_global.csv            1 fila   resumen y versiones
├── <prefijo>_codebook.csv                   diccionario de datos
├── <prefijo>_full_experiment.csv  36 filas  una por caso experimental, lo esencial para analizar
├── <prefijo>_full_experiment.xlsx 36 filas  las mismas, para mirarlas en Excel con doble clic
├── <prefijo>_full_experiment.pdf            informe legible
├── <prefijo>_full_experiment.zip            los demás ficheros de la carpeta comprimidos, PDF y README incluidos
└── README.txt                               guía corta dentro de la propia carpeta
```

**El ZIP es la carpeta entera en un solo fichero**: lleva todos los demás ficheros,
el PDF incluido. Si el PDF no se puede generar, la carpeta y el ZIP salen sin él y
el error queda en el registro del servidor.

Al terminar, el navegador del participante descarga solo la ZIP. En el panel del
experimentador, los botones CSV, PDF y ZIP vuelven a generar la exportación de
cualquier participante desde la base.

El recuento de filas asume un participante que completa los 12 dossiers experimentales.
Los ficheros incluyen además los dossiers de calentamiento (`Phase = WARMUP`), salvo
`full_experiment.csv` y `full_experiment.xlsx`, que dejan fuera los expedientes de
calentamiento.

**Formato**: UTF-8 **con BOM** (para que Excel no rompa los acentos), separador coma,
todos los campos entrecomillados. Las listas de identificadores de regla van separadas
por `;`.

**El `.xlsx` es para mirar; para analizar, los CSV.** Un Excel con configuración
regional española usa `;` como separador de listas, y al abrir un CSV con doble clic
mete cada fila entera en la columna A. Para abrir un CSV en ese Excel: Datos › Obtener
datos › Desde texto/CSV, con delimitador coma. Para echar un vistazo a los datos basta
con abrir `full_experiment.xlsx` con doble clic (ver §3). Los CSV no se pasan a `;` con
decimal `,`: son los que se leen en pandas y R.

**La carpeta se ancla en `experimentFinishedAt`**, no en la hora actual: volver a la
pantalla de resultados sobrescribe la misma carpeta en vez de crear una nueva.

### Juntar varios participantes

```bash
npm run aggregate      # -> media/Aggregated/
```

Apila todos los participantes en un fichero por tabla. Si un participante tiene varias
carpetas se queda con la más reciente, y **avisa** si las columnas no coinciden entre
exportaciones (señal de que provienen de versiones distintas de la app; apilarlas en
silencio desalinearía los datos). La cabecera de cada tabla es la del primer
participante: quien tenga otra queda fuera de esa tabla, y el resumen de la consola lo
dice. El resumen dice también cuántas filas tiene cada fichero.

```
media/Aggregated/
├── all_baseline.csv                    los <prefijo>_baseline.csv de todos, uno tras otro
├── all_dossiers.csv                    y así con cada tabla, con la cabecera una sola vez
├── all_cases.csv
├── all_case_rules.csv
├── all_case_laps.csv
├── all_rule_events.csv
├── all_events.csv
├── all_nasa_tlx.csv
├── all_conditions.csv
├── all_global.csv
├── analysis_full_paper_experiment.csv  los <prefijo>_full_experiment.csv de todos, 36 filas por participante que terminó
└── codebook.csv                        el diccionario de datos, copiado de un participante
```

**`analysis_full_paper_experiment.csv` es el fichero para el análisis del paper**: lo
mismo que `full_experiment.csv` (§3), con todos los participantes. Por eso no se llama
`all_full_experiment.csv`. Solo cuenta el `.csv`: el `.xlsx`, el `.pdf` y el `.zip` de
`full_experiment` no se apilan. Todos los ficheros salen con BOM, como los de cada
participante.

### Métricas derivadas

```bash
npm run analysis       # -> media/Analysis/derived_measures.csv
```

Calcula d′, criterio C, IES, RCS, calibración y resumption lag por participante ×
condición. Ver §5.

---

## 2. Columnas comunes a casi todos los ficheros

Estas columnas se repiten para que cualquier fichero sea analizable por sí solo, sin
tener que cruzarlo con otro.

| Columna | Valores | Qué es |
|---|---|---|
| `Participant_ID` | texto | Clave de unión entre ficheros |
| `Dossier_OrderIndex` | entero | Orden en el *seed*. **No** es el orden en que trabajó el participante |
| `Dossier_Key` | texto | Nombre interno, `1_E_NI_International Mobility (Ph.D.)`. De aquí salen la convocatoria, la dificultad y el set (`NI` = set 1, `I` = set 2). El segmento `NI`/`I` **no** da la interrupción |
| `Dossier_Name` | texto | Nombre en clave que vio el participante, `Exp 24-Otter IntPhD`. Indica la convocatoria, nunca la condición (ADR 0002) |
| `Phase` | `WARMUP` \| `EXPERIMENTAL` | Filtra por `EXPERIMENTAL` para el 2×2 |
| `Call` | `1` \| `2` \| `3` | Convocatoria: 1 Movilidad, 2 Profesorado, 3 Spin-off |
| `Call_Label` | `IntPhD` \| `Prof` \| `SpinOff` | Lo mismo en legible |
| `Difficulty` | `E` \| `D` | **Factor 1**: Easy (3 reglas) / Difficult (6 reglas). Dice hasta dónde llega el expediente en la cadena de su convocatoria (ver `Rules_Count`) |
| `Version` | `A` \| `B` | Versión de contrabalanceo del participante, asignada en el alta alternando A y B (ADR 0003). Entra en el análisis como factor de contrabalanceo |
| `Case_Set` | `1` \| `2` | Set del expediente. En Fácil, los dos sets usan R1–R3; en Difícil, los dos usan R1–R6 |
| `Interruption` | `NI` \| `I` | **Factor 2**, el que vivió el participante: sin interrupciones / con interrupciones. Se calcula con `Case_Set` y `Version`: la versión A vive el set 1 sin interrupciones y el 2 con ellas; la B, al revés |
| `Condition` | `E_NI` `E_I` `D_NI` `D_I` | Celda del 2×2 que vivió el participante. El mismo expediente es `E_NI` en una versión y `E_I` en la otra |
| `Rules_Count` | `3` \| `6` | Reglas a gestionar y profundidad de la cadena que recorre el expediente: 3 en Fácil (`rule_1`…`rule_3`), sin más de un valor heredado pendiente a la vez, y 6 en Difícil (`rule_1`…`rule_6`), con dos pendientes a la vez de `rule_2` a `rule_4`, porque `rule_5` vuelve a necesitar el valor de `rule_1`. **Es la manipulación de dificultad** |
| `Presentation_Order` | 1..n | Orden real de ejecución, por `Session_Started_At` |
| `Case_Number` | texto | Identificador del caso, `1_E_NI_1.2` (`W1.1` en el calentamiento). `Case_Index` es su último número. Su segmento `NI`/`I` es el set, como en `Dossier_Key` |
| `Case_Index` | `1` \| `2` \| `3` | Posición del caso dentro de su convocatoria |
| `Trial_Number` | 1..n | Índice del caso en toda la sesión, en el orden vivido: por el inicio del primer tramo de cada caso (`Case_Started_At` de `full_experiment.csv`). En los bloques con interrupciones no sigue el orden de los expedientes |

**`Presentation_Order` y `Trial_Number` son las covariables de aprendizaje y fatiga.**
El supervisor reparte las tareas en orden barajado, así que `Dossier_OrderIndex` no
dice nada sobre la secuencia que experimentó el participante. Ejemplo real: un
participante hizo los dossiers de índice 3, 5, 9, 4, 7, 6, 8, 10, 11, 12, 14, 13.

`Trial_Number` cuenta los casos por el **primer contacto** con cada uno: el inicio de su
primer tramo, no el veredicto. En un bloque con interrupciones el participante deja un
caso a medias, hace los de otro expediente y vuelve, así que los casos no salen
expediente a expediente. Ejemplo (bloque E_I, interrumpido en IntPhD 2 y en Prof 2):
IntPhD 1 → 1, IntPhD 2 → 2, Prof 1 → 3, Prof 2 → 4, SpinOff 1–3 → 5–7, Prof 3 → 8,
IntPhD 3 → 9. Con el orden del veredicto, un caso interrumpido pasaría a ser tardío *por
haber sido interrumpido*, y la covariable quedaría mezclada con la condición; lo que le
pasa al caso después ya lo miden `Interrupted`, `Resumption_Lag_Ms`, `Suspensions` y
`Time_Ms`. Quien quiera el orden por veredicto lo saca de `Case_Finished_At`. Un caso sin
hora de tramo (sin abrir, o en datos anteriores a las horas de los tramos) va detrás del
caso anterior de su expediente, o delante del siguiente si es el primero: sin horas de
tramo se mantiene el orden de los expedientes. Los casos de los expedientes que no se
llegaron a empezar van al final, expediente a expediente.

---

## 3. Fichero a fichero

### `baseline.csv` — 16 columnas, 1 fila

Cuestionario demográfico y de estado previo: `Age`, `Gender`, `Mother_Language`,
`Study`, `Current_Work`, `Computer_Use`, `Dominant_Hand`, `Wear_Glasses`,
`Drowsiness`, `Hunger` y `Time_Since_{Smoke,Caffeine,Alcohol,Activity,Stress}`.

`Study` recoge la rama de estudios y sirve de covariable de conocimiento previo.

### `dossiers.csv` — 27 columnas, 1 fila por expediente

| Columna | Unidad | Qué es |
|---|---|---|
| `Session_Status` | texto | `IN_PROGRESS` / `INTERRUPTED` / `COMPLETED` / `NOT_STARTED` |
| `Total_Elapsed_Time_Secs` | segundos | Tiempo acumulado. El límite son 180 s |
| `Session_Started_At` / `Session_Finished_At` | ISO 8601 UTC | Hora del servidor en que se abrió el expediente por primera vez / en que se envió su NASA-TLX y quedó cerrado |
| `Remaining_Time_Secs` | segundos | Tiempo restante al acabar |
| `Dossier_Case_Accuracy` | 0–1 | Casos totalmente correctos ÷ casos del expediente (3, o 2 en el calentamiento) |
| `Dossier_Rule_Accuracy` | 0–1 | Media de las `Case_Accuracy` de sus casos (3, o 2 en el calentamiento) |
| `Correct_Rules` / `Total_Rules` | entero | Reglas acertadas / reglas de los casos respondidos: de 9 en Fácil y de 18 en Difícil (2 y 16 en los dos de calentamiento) |
| `Time_Ms` | ms | Tiempo en los casos: la suma de sus tramos, es decir, de sus `TimeSpent_Ms` |
| `Cases_Interrupted` | 0–3 | Casos (de 3, o de 2 en el calentamiento) suspendidos por un cambio de expediente y retomados (ver `Interrupted` en `cases.csv`) |
| `Total_Laps` | entero | Tramos continuos sumando los casos del expediente (3, o 2 en el calentamiento) |
| `Timed_Out` | TRUE/FALSE | El reloj de 180 s llegó a cero |

> **`Timed_Out = TRUE` invalida la comparabilidad de ese dossier.** Decide de antemano
> si los excluyes o los modelas.

### `cases.csv` — 46 columnas, 1 fila por caso · **unidad de análisis principal**

**Decisión y verdad de referencia**

| Columna | Qué es |
|---|---|
| `Decision` | Veredicto enviado. Derivado: todas PASS → APPROVE |
| `Correct_Decision` | Veredicto correcto |
| `Breached_Rule_IDs` | Reglas que el participante marcó DENIED (`;`) |
| `Failed_Rule_IDs` | Reglas que el caso incumple de verdad (`;`) |
| `DecisionCorrect` / `RulesCorrect` / `IsCorrect` | Decisión correcta / todas las reglas correctas / ambas |

**Oraciones afines de la nota**

| Columna | Qué es |
|---|---|
| `Akin_Breach_Rule_ID` | Regla a la que apunta la oración afín que sugiere incumplimiento |
| `Akin_Breach_Rule_Logical_Form` | Su forma lógica: `CONJUNCTION` \| `DISJUNCTION` \| `NEGATION` |
| `Akin_Compliance_Rule_ID` | Regla a la que apunta la oración afín que sugiere cumplimiento |
| `Akin_Compliance_Rule_Logical_Form` | Su forma lógica |

Cada nota tiene dos oraciones afines, cada una afín a una regla del expediente: se
parecen a su evidencia sin serlo y nunca cambian el veredicto. Una sugiere que su regla
se incumple y la otra que se cumple, y apuntan a reglas distintas. Las dos engañan de
forma distinta:

- La que **sugiere incumplimiento** provoca una falsa alarma si el participante la toma
  por la evidencia de su regla. Esa regla se cumple en el caso, así que una
  `False_Alarm` en ella puede venir de la oración afín. La excepción son los 6 casos
  Fácil en los que solo se cumple una regla: allí apunta a la regla que la nota
  contradice, y no cambia el juicio.
- La que **sugiere cumplimiento** apunta siempre a una regla que se cumple, y solo
  provoca una falsa alarma si el participante la toma por la evidencia, la descarta y
  deja de buscar.

En cada convocatoria y dificultad, cada regla activa tiene el mismo número de afines de
cada sentido: dos de cada sentido en Fácil, donde los expedientes usan tres reglas, y una
de cada sentido en Difícil. Así, cada forma lógica tiene 24 afines en el conjunto del
material, 12 de cada sentido. `Akin_Lure` de `case_rules.csv` lleva lo mismo en cada
juicio de regla. Las cuatro columnas van vacías en un caso sin oraciones afines con
sentido (material sembrado antes de #60).

**Tiempo**

| Columna | Unidad | Qué es |
|---|---|---|
| `TimeSpent_Ms` | ms | Suma de los laps. **Usa esta** |
| `TimeSpent_Secs` | s | Versión heredada, redondeada a segundos enteros |
| `First_Action_Ms` | ms | Desde que empieza el caso hasta su primera marca (primer tramo). Vacío si se interrumpió antes de marcar nada |
| `Resumption_Lag_Ms` | ms | Desde que vuelve al caso hasta la primera acción (media de los tramos que lo reanudan tras un cambio de expediente); ver §4. Vacío si nunca se interrumpió |
| `Laps_Count` / `Interrupted` | | Tramos continuos / el caso se suspendió por un cambio de expediente y se retomó. Una recarga o un cierre de sesión también abren un tramo nuevo, pero no cuentan (`Lap_End_Reason` en `case_laps.csv`) |
| `RemainingTime_Secs` | s | El `Remaining_Time_Secs` del expediente, repetido en cada caso: lo que quedaba al acabar el expediente, no al responder ese caso |

**Aciertos y errores**

| Columna | Qué es |
|---|---|
| `Correct_Rules_Count` / `Total_Rules_Count` | Reglas acertadas / total del dossier |
| `Case_Accuracy` | `Correct_Rules_Count / Total_Rules_Count` |
| `Hits` | Reglas incumplidas correctamente marcadas DENIED |
| `Misses` | Reglas incumplidas que dejó en PASS (**error por omisión**) |
| `False_Alarms` | Reglas correctas marcadas DENIED (**falsa alarma**) |
| `Correct_Rejections` | Reglas correctas dejadas en PASS |
| `Mark_Revisions` | Marcas cambiadas de valor antes de enviar, también a través de una interrupción (indicador de incertidumbre) |

**Otros**: `Mental_Effort` (valoración del esfuerzo mental del caso en la escala de Paas, de
1 «esfuerzo mental muy, muy bajo» a 9 «esfuerzo mental muy, muy alto», preguntada justo
después del veredicto y con los relojes parados; vacía si el caso no tiene valoración),
`Verdict_Mode`, `CreatedAt` (hora del servidor a la que se guardó el
veredicto; el clic es el `VERDICT` de `events.csv`, con el reloj del navegador),
`Attachments`.

### `case_rules.csv` — 28 columnas, 1 fila por juicio de regla

| Columna | Qué es |
|---|---|
| `Rule_ID` | `rule_1` … `rule_6` |
| `Logical_Form` | `CONJUNCTION` \| `DISJUNCTION` \| `NEGATION` (`ATOMIC` solo en material antiguo) |
| `Panel_Position` | Hueco 1..n que ocupó la regla **en pantalla** |
| `UserMark` / `CorrectMark` | `PASS` \| `DENIED` |
| `Breach_Type` | `OMISSION` \| `CONTRADICTION`. Vacío cuando la regla se cumple |
| `Akin_Lure` | `BREACH` \| `COMPLIANCE`: sentido de la oración afín de la nota que apunta a esta regla. Vacío en las demás reglas del caso |
| `IsCorrect` | Coinciden |
| `Outcome` | `HIT` \| `MISS` \| `FALSE_ALARM` \| `CORRECT_REJECTION` |
| `Chain_Position` | Posición 1..6 de la regla en la cadena de su convocatoria |
| `Inherits_From` | Reglas que producen los valores heredados que usa, separadas por `;` |
| `Produced_Value` | Solución, en este caso, del valor heredado que produce la regla |
| `Produced_Value_Type` | `QUANTITY` \| `CATEGORY` \| `IDENTITY` \| `DATE_OR_PERIOD`: tipo de ese valor |

`Logical_Form` permite analizar la precisión por forma lógica. Cada tríada es una
conjunción (`rule_1`, `rule_4`), una disyunción (`rule_2`, `rule_5`) y una negación
(`rule_3`, `rule_6`), en las tres convocatorias. `Breach_Type` separa las dos clases de
incumplimiento, que no son igual de fáciles de detectar: por **omisión**, la nota no
dice nada que haga cumplir la regla; por **contradicción**, dice algo en contra.
`Akin_Lure` dice si una oración afín de la nota apunta a esa regla y en qué sentido (ver
«Oraciones afines de la nota» en `cases.csv`), sin tener que cruzar tablas.

`Panel_Position` es el orden en que la regla está guardada en el material, empezando
en 1: el panel muestra las reglas en ese orden, igual para todos los participantes y
todos los casos, y **se marca en orden**: una regla solo se puede marcar cuando todas
las anteriores tienen marca, y una marca ya puesta se puede revisar en cualquier
momento (ADR 0006).

Las cuatro columnas de la **cadena** describen la regla dentro de su convocatoria: las
seis reglas forman una cadena y al juzgar cada una se obtiene un valor heredado que
necesita la siguiente (ver «Cadena» y «Valor heredado» en `GLOSSARY.md`). `Chain_Position`
es también la profundidad de la regla en la cadena. `Inherits_From` es la regla anterior,
y además `rule_1` en `rule_5`. `Produced_Value` va vacío cuando ninguna regla activa del
expediente usa ese valor (la última del expediente), y `Produced_Value_Type` cuando la
regla no produce ninguno (`rule_6`). En el material sin cadena (el calentamiento y el
material anterior a las reglas encadenadas) las cuatro van vacías.

> **Material anterior.** En las sesiones recogidas con el material anterior a las
> reglas encadenadas, el panel sí estaba barajado por (participante, caso) con una
> semilla determinista y se podía marcar en cualquier orden. En esas exportaciones
> `Panel_Position` es el hueco barajado, y una exportación nueva de una de esas
> sesiones daría el orden guardado, que no es el que vio el participante.

### `case_laps.csv` — 22 columnas, 1 fila por tramo continuo

| Columna | Unidad | Qué es |
|---|---|---|
| `Lap_Number` | entero | Secuencia del tramo, empezando en 1 |
| `Session_Time_Ms` / `Session_Time_Secs` | ms / s | Duración del tramo |
| `Is_Resumption` | TRUE/FALSE | El tramo reanuda el caso tras una suspensión: el tramo anterior terminó con un cambio de expediente. El que sigue a una recarga o a un cierre de sesión es FALSE. En datos sin registro de eventos, todos los tramos posteriores al primero |
| `Lap_Started_At` / `Lap_Ended_At` | ISO 8601 UTC | Hora de reloj de inicio y fin del tramo, tomada en el navegador. El fin es el clic del veredicto o el momento en que se dejó el caso. Vacías en datos anteriores a estas columnas |
| `Lap_End_Reason` | `VERDICT` \| `SWITCH` \| `RELOAD` \| `LOGOUT` | Por qué terminó el tramo, según `events.csv`: el veredicto, la suspensión por un cambio de expediente, una recarga de la página o un cierre de sesión. Un veredicto que se retira desde la valoración no termina el tramo. Vacío si el registro no lo dice (datos antiguos, un navegador cerrado) |

Un caso con `Lap_Number` máximo = 1 nunca se interrumpió; uno con más tramos, solo si alguno tiene `Is_Resumption` = TRUE. La suma de los laps de un
caso es su `TimeSpent_Ms`.

**Para sincronizar con las señales fisiológicas** usa `Lap_Started_At` y `Lap_Ended_At`.
Cada tramo es un periodo de trabajo continuo sobre un caso.

### `rule_events.csv` — 25 columnas, 1 fila por clic de marca

**Es el fichero que hace calculable el resumption lag.**

| Columna | Unidad | Qué es |
|---|---|---|
| `Sequence` | entero | Orden de la marca dentro del caso |
| `Rule_ID` / `Mark` | | Regla y valor fijado. Una regla puede repetirse si se revisó |
| `Lap_Number` | entero | En qué tramo continuo ocurrió |
| `Elapsed_Ms` | ms | Tiempo total en el caso en ese instante, sumando todos los laps |
| `Since_Resume_Ms` | ms | Tiempo desde que empezó el tramo actual |
| `Is_First_Of_Lap` | TRUE/FALSE | Primera marca del tramo |
| `Is_Revision` | TRUE/FALSE | La regla ya tenía otra marca, aunque fuera de antes de una interrupción |
| `Occurred_At` | ISO 8601 UTC | Hora de reloj del clic, tomada en el navegador. Es la que se alinea con ECG y mirada. Vacía en datos anteriores a esta columna |

Las marcas **sobreviven a las interrupciones**: al volver a un caso se restauran, junto con
su reloj, en vez de empezarlo de cero. Por eso un caso interrumpido tiene aquí todos sus
eventos, los de antes y los de después de cada interrupción.

Para obtener los resumption lags en bruto:

```sql
SELECT * FROM rule_events
WHERE Is_First_Of_Lap = 'TRUE' AND Lap_Number > 1
-- Since_Resume_Ms es el resumption lag
```

Esta consulta no ve los tramos reanudados sin ninguna marca nueva: los de un participante
que ya lo había marcado todo y al volver solo dio el veredicto. `Resumption_Lag_Ms`, en
`cases.csv`, sí los incluye (ver §4).

### `events.csv` — 20 columnas, 1 fila por evento

**Es el registro de la sesión del participante**: lo que ocurre en el panel y cuándo, para
reconstruirla y alinearla con el UI log, el ECG y la mirada. Cada evento se sitúa
en el expediente, el caso y el tramo en curso cuando ocurrió. Si se elige un expediente
desde la lista sin ninguno abierto, el evento se sitúa en el expediente elegido, de modo
que los eventos del calentamiento salen con `Phase = WARMUP`. El inicio y el fin del
experimento no están en ningún expediente y dejan esas columnas vacías.

| Columna | Unidad | Qué es |
|---|---|---|
| `Event_Type` | vocabulario cerrado | Tipo de evento (tabla siguiente) |
| `Occurred_At` | ISO 8601 UTC | Hora de reloj del evento, tomada en el navegador: el mismo reloj que `Lap_Started_At` y las marcas de regla. Solo `EXPERIMENT_STARTED` la toma el servidor. Los eventos del mismo instante salen en el orden en que ocurren |
| `Case_Number` / `Case_Index` | | Caso en curso |
| `Lap_Number` | entero | Tramo en curso de ese caso, como en `case_laps.csv` |
| `Detail` | texto | En los cambios de expediente, la `Dossier_Key` del expediente elegido; en el veredicto, `APPROVE` o `REJECT`; en la confirmación de la valoración, la valoración (1–9); en la suspensión por cerrar sesión, `LOGOUT` |

Además lleva las columnas comunes (§2): participante, expediente y factores.

| `Event_Type` | Cuándo |
|---|---|
| `EXPERIMENT_STARTED` | Se envía el cuestionario inicial y arranca el reloj del experimento. Lo registra el servidor, a la misma hora desde la que cuenta ese reloj |
| `DOSSIER_CHOSEN` | Se elige otro expediente en el desplegable y se abre la confirmación. Los relojes del expediente y del caso se pausan aquí |
| `DOSSIER_CHANGE_CANCELLED` | Se cancela la confirmación: un **cambio cancelado**. Sigue el mismo tramo y no hay suspensión |
| `DOSSIER_CHANGE_CONFIRMED` | Se confirma el cambio |
| `DOSSIER_SUSPENDED` | El expediente en curso queda suspendido por la confirmación. Su tramo terminó en el `DOSSIER_CHOSEN` anterior. Con `Detail` = `LOGOUT`, queda suspendido porque el participante cierra sesión con un caso en curso: su tramo termina aquí y no le precede ningún cambio de expediente |
| `DOSSIER_RESUMED` | Se vuelve a abrir un expediente que se dejó sin terminar, en un tramo nuevo |
| `DOSSIER_TIME_UP` | La cuenta atrás de 180 s llega a 0, en ese instante de tiempo real del expediente, aunque la pantalla lo note después. Una vez por expediente, y marca `Timed_Out` en `dossiers.csv`. Tras cada suspensión o recarga la cuenta atrás sigue desde segundos enteros, así que cada una puede desplazar este instante menos de un segundo |
| `VERDICT` | Clic en Aprobar o Rechazar; el tramo termina aquí. «Volver» y decidir de nuevo deja otro `VERDICT` |
| `RATING_OPENED` | Se muestra la valoración del esfuerzo mental, tras el sello del veredicto y con los tres relojes parados. Se abre de nuevo si falla guardar el veredicto |
| `RATING_BACK` | «Volver» desde la valoración, para cambiar una marca: sigue el mismo tramo |
| `RATING_CONFIRMED` | Se confirma la valoración y se envía el veredicto. El caso siguiente empieza cuando queda guardado |
| `NASA_TLX_OPENED` | Se muestra el NASA-TLX de un expediente terminado, situado en ese expediente y su último caso. Se abre de nuevo tras una recarga si aún no se envió |
| `NASA_TLX_SUBMITTED` | Se envía el NASA-TLX |
| `PAGE_RELOADED` | Se recarga o se cierra la página durante el experimento. Con un expediente en curso, el `DOSSIER_RESUMED` siguiente cierra el hueco |
| `BOSS_MESSAGE_SENT` | Reservado para los mensajes del jefe que la plataforma envíe a Teams. Todavía sin uso |
| `EXPERIMENT_FINISHED` | Se terminan todos los expedientes y acaba el experimento |

Un cambio cancelado aparece siempre como `DOSSIER_CHOSEN` + `DOSSIER_CHANGE_CANCELLED`, nunca como
suspensión, y la diferencia entre sus dos horas es lo que duró la pausa. Del mismo modo,
el hueco de una recarga es la diferencia entre `PAGE_RELOADED` y el `DOSSIER_RESUMED`
que la sigue, y el de un cierre de sesión, la diferencia entre el `DOSSIER_SUSPENDED` con
`LOGOUT` y ese `DOSSIER_RESUMED`. Para contar los cambios de expediente, cuente
`DOSSIER_CHANGE_CONFIRMED`, no `DOSSIER_SUSPENDED`.

Los eventos se guardan en la tabla `ParticipantEvent`. El navegador da a cada uno un
identificador, y el servidor ignora los que ya tiene, de modo que una recarga no los
duplica.

### `nasa_tlx.csv` — 36 columnas, 1 fila por expediente

| Grupo | Columnas | Rango |
|---|---|---|
| Crudas | `MentalDemand`, `PhysicalDemand`, `TemporalDemand`, `Performance`, `Effort`, `Frustration` | 0–100 |
| Pesos | `MentalWeight` … `FrustrationWeight` | 0–5, suman 15 |
| Ponderadas | `MentalWeighted` … `FrustrationWeighted` | 0–100 |
| Totales | `Weights_Sum` (control, debe ser 15), `OverallScore`, `RTLX` | |
| Control | `NASA_Submitted` | `TRUE` / `FALSE` |

**Un cuestionario que falta se exporta vacío, nunca con ceros.** La fila se mantiene, con
todos los valores en blanco y `NASA_Submitted = FALSE`. En el PDF aparece como "Not
submitted" y no entra en las medias. Hoy la app no deja terminar el experimento sin
todos los NASA-TLX, así que esto solo debería verse en datos antiguos.

**Datos anteriores a este cambio:** las exportaciones rellenaban con ceros los
cuestionarios que faltaban. Se detectan fácilmente: un NASA-TLX real siempre tiene
`Weights_Sum = 15`, así que **cualquier fila con `Weights_Sum = 0` es un cuestionario
perdido**, no una respuesta. Trátala como dato ausente.

### `conditions.csv` — 19 columnas, 1 fila por celda del 2×2

Una fila por celda que vivió el participante, con su `Version` y el `Case_Set` de sus
expedientes (los tres de una celda comparten set). Agregado sobre las tres
convocatorias de cada celda: `N_Dossiers`, `N_Cases`,
`Rule_Accuracy`, `Case_Level_Accuracy`, `Mean_TimeSpent_Ms`,
`Hits`, `Misses`, `False_Alarms`, `Correct_Rejections`, `Mean_Mental_Effort` (media de
los casos valorados, de 1 a 9; los que no tienen valoración no cuentan como 0),
`Mean_NASA_TLX` (media de los dossiers que tienen cuestionario; los que faltan no
cuentan como 0), `Cases_Interrupted`.

Es la tabla que describe el diseño; útil para una inspección rápida, pero para
contrastes estadísticos conviene partir de `cases.csv`.

### `global.csv` — 10 columnas, 1 fila

| Columna | Qué es |
|---|---|
| `Version` | Versión de contrabalanceo del participante (§2) |
| `Global_Rule_Accuracy` | Reglas acertadas ÷ reglas totales, agrupando en bruto |
| `Global_Rule_Accuracy_Balanced` | Media de las medias por dossier. **Usa esta** |
| `Correct_Rules` / `Total_Rules` | Reglas acertadas / reglas de los 36 casos experimentales, sin el calentamiento: de 162 para quien terminó. La clasificación ordena por la primera (§4) |
| `Total_Time_Ms` | Suma de los `Time_Ms` de los expedientes experimentales, sin el calentamiento: el tiempo en los casos, en milisegundos, no la duración del experimento. Sustituye a `Total_Time_Secs`, que sumaba segundos truncados |
| `Experiment_Finished_At` | Hora del servidor a la que terminó el experimento; da nombre a la carpeta. `EXPERIMENT_FINISHED`, en `events.csv`, es el mismo instante con el reloj del navegador |
| `App_Version` | Build de la aplicación |
| `Dossiers_Version` | Huella del contenido servido (nombres + reglas) |

`Dossiers_Version` cambia en cuanto se toca el nombre de un dossier o el enunciado de una
regla. **No cubre el texto de los casos**: un cambio solo en una nota no la altera. Sirve
para separar datos recogidos con materiales distintos.

### `full_experiment.csv` — 44 columnas, 1 fila por caso experimental

El fichero para analizar sin preparar nada: una fila por cada uno de los 36 casos
experimentales, con los datos de su expediente repetidos en sus tres casos. Funciona en
pandas tal cual:

```python
df = pd.read_csv("participant-006_20261122_101500_full_experiment.csv")
df.groupby("Condition")["Mental_Effort"].mean()
```

El calentamiento queda fuera (sigue en los demás ficheros, con `Phase = WARMUP`). Una
columna con el mismo nombre que en `cases.csv` o `dossiers.csv` significa lo mismo, salvo
`Correct_Rules`, `Total_Rules` y `Time_Ms`, que son las del caso y no las de su
expediente; la tabla dice de qué columna sale cada una cuando el nombre cambia.

| # | Columnas | De dónde salen |
|---|---|---|
| 1–12 | `Participant_ID`, `Version`, `Call`, `Difficulty`, `Interruption`, `Condition`, `Case_Set`, `Dossier_Name`, `Case_Number`, `Case_Index`, `Dossier_Order`, `Trial_Number` | Identificación y factores (§2). `Dossier_Order` es el orden real del expediente, de 1 a 12, y `Trial_Number` el del caso, de 1 a 36: los dos cuentan solo los expedientes experimentales, mientras que `Presentation_Order` y `Trial_Number` de los demás ficheros cuentan también el calentamiento |
| 13–22 | `Decision`, `Correct_Decision`, `Decision_Correct`, `Case_Accuracy`, `Correct_Rules`, `Wrong_Rules`, `Total_Rules`, `Failed_Rule_IDs`, `Marked_Failed_Rule_IDs`, `Wrong_Rule_IDs` | Acierto, de `cases.csv`. `Decision_Correct` es `DecisionCorrect`; `Correct_Rules` y `Total_Rules`, `Correct_Rules_Count` y `Total_Rules_Count`; `Marked_Failed_Rule_IDs`, `Breached_Rule_IDs` (las reglas que el participante marcó como incumplidas, frente a `Failed_Rule_IDs`, las que el caso incumple de verdad). `Wrong_Rules` son las reglas mal juzgadas, en cualquier sentido (`Total_Rules` − `Correct_Rules`), y `Wrong_Rule_IDs`, cuáles son |
| 23–26 | `Time_Ms`, `First_Action_Ms`, `Laps`, `Mark_Revisions` | Tiempo, de `cases.csv`. `Time_Ms` es `TimeSpent_Ms`, el tiempo trabajando en el caso; `Laps`, `Laps_Count` |
| 27–34 | `Interrupted`, `Resumption_Lag_Ms`, `Case_Started_At`, `Case_Finished_At`, `Case_Duration_Ms`, `Suspended_At`, `Resumed_At`, `Suspensions` | Interleaving. Las dos primeras, de `cases.csv`; las demás, de los tramos del caso (`case_laps.csv`), con el reloj del navegador, el de `events.csv`. Ver abajo |
| 35 | `Mental_Effort` | Valoración de 1 a 9 con la escala de Paas, de `cases.csv` |
| 36–43 | `NASA_MentalDemand`, `NASA_PhysicalDemand`, `NASA_TemporalDemand`, `NASA_Performance`, `NASA_Effort`, `NASA_Frustration`, `RTLX`, `TLX_Weighted` | NASA-TLX del expediente, de `nasa_tlx.csv`, repetido en sus tres casos. `NASA_Performance` va tal como se respondió (éxito percibido, sin invertir), igual que `Performance`; `RTLX` y `TLX_Weighted` (`OverallScore`) ya la invierten |
| 44 | `Timed_Out` | Del expediente, de `dossiers.csv` |

**Las horas del caso.** `Case_Started_At` es el inicio de su primer tramo, y
`Case_Finished_At`, el clic del veredicto, al final del último. `Case_Duration_Ms` es la
diferencia entre las dos: la duración de reloj, que incluye el tiempo que el caso estuvo
suspendido, mientras que `Time_Ms` es solo el tiempo trabajando en él. `Suspended_At` es
cuándo se dejó el caso por una interrupción (el fin del tramo que terminó con el cambio
de expediente) y `Resumed_At`, cuándo se volvió a él; el tiempo de reanudación
(`Resumption_Lag_Ms`) cuenta desde ahí. Si hubo más de una suspensión, son las de la
primera, y `Suspensions` dice cuántas hubo. Una recarga o un cierre de sesión no cuentan
como suspensión, igual que en `Interrupted`. Vacías si no se aplican, o en datos
anteriores a las horas de los tramos.

Las filas van en el orden de `Trial_Number`. Los casos de un expediente que no se llegó a
empezar van al final, con `Dossier_Order` y `Trial_Number` vacíos. **Un NASA-TLX o una valoración que falten
van vacíos, nunca a cero.**

Lo demás sigue en su fichero normalizado y se une por `Participant_ID` y `Case_Number`
si hace falta: los recuentos de detección de señales, `Hits`, `Misses`, `False_Alarms`
y `Correct_Rejections` (`cases.csv`), el detalle regla a regla (`case_rules.csv`), cada tramo y sus horas
(`case_laps.csv`), los pesos del NASA-TLX y sus aportaciones (`nasa_tlx.csv`), el estado,
las horas, la precisión, las reglas acertadas y el tiempo del expediente (`dossiers.csv`),
el cuestionario inicial (`baseline.csv`) y las oraciones afines (`cases.csv`).

**`full_experiment.xlsx`.** Las mismas filas y columnas que `full_experiment.csv`, en el
mismo orden y sacadas de la misma tabla, en una hoja `full_experiment`, para abrirlas
con doble clic en Excel (§1). Cada celda va con su tipo: los números como números, `TRUE`
y `FALSE` como valores lógicos (un Excel en español los muestra como `VERDADERO` y
`FALSO`), las horas como el mismo texto ISO 8601 UTC del CSV y las celdas vacías
vacías, nunca a cero. La fila de cabecera queda fija al desplazarse y lleva filtros
para ordenar y filtrar. Es para mirar los datos; para analizarlos, el CSV.

---

## 4. Las métricas, una a una

### Nivel de caso

**`Case_Accuracy`** — `Correct_Rules_Count / Total_Rules_Count`, rango 0–1.
Medida graduada: acertar 5 de 6 reglas puntúa 0,83.

**`TimeSpent_Ms`** — suma de los tramos del caso: el tiempo trabajando en él, sin el que
estuvo suspendido. `Time_Ms` de `dossiers.csv` y `Total_Time_Ms` de `global.csv` suman el
de sus casos, y son los tiempos que ve el participante. Las reglas acertadas y el tiempo
se dan siempre por separado (ADR 0005); para combinarlos, los compuestos estándar del §5.

**`Resumption_Lag_Ms`** — media, sobre los tramos que reanudan el caso tras un cambio de expediente (no tras una recarga ni un cierre de sesión), del tiempo hasta la primera
acción. Es la medida habitual en la literatura de interrupciones: cuánto tarda alguien en
volver a actuar tras retomar la tarea. La primera acción suele ser una marca
(`Since_Resume_Ms` de la primera marca del tramo). Pero las marcas se restauran al
volver: si el participante ya lo había marcado todo antes de la interrupción, su primera
acción es el veredicto que cierra el tramo, y entonces cuenta la duración de ese tramo.
Sin ese caso, el lag solo mediría los casos en los que aún quedaba algo por marcar.

**`First_Action_Ms`** — tiempo hasta la primera marca del tramo inicial. Es la línea base
con la que comparar: sin ella, un resumption lag alto no se distingue de "esta persona es
lenta".

**Aciertos y errores** — clasificación de cada juicio de regla:

|  | Regla incumplida | Regla correcta |
|---|---|---|
| **Marcó DENIED** | `HIT` | `FALSE_ALARM` |
| **Marcó PASS** | `MISS` | `CORRECT_REJECTION` |

Distinguir `MISS` de `FALSE_ALARM` importa: son mecanismos distintos. Un `MISS` es no
ver un incumplimiento; una `FALSE_ALARM` es desconfiar de algo correcto.

### Nivel de convocatoria

**`Dossier_Rule_Accuracy`** — media de las 3 `Case_Accuracy`. Graduada.

**`Dossier_Case_Accuracy`** — casos totalmente correctos ÷ 3.

> ⚠️ **Es todo-o-nada por caso.** En un dossier Difficult, acertar 5 de 6 reglas
> puntúa **0**. Eso hunde la condición Difficult por construcción y mete efecto suelo
> justo donde quieres medir el efecto. Para un participante real: media de
> `Dossier_Case_Accuracy` 0,19 frente a 0,56 de `Case_Accuracy`. **Prefiere
> `Dossier_Rule_Accuracy`.**

**`Correct_Rules` y `Time_Ms`** — las dos cifras del expediente que ve el participante: las
reglas acertadas en sus 3 casos, de 9 o de 18 (`Total_Rules`), y la suma de su tiempo. Con
los 3 casos respondidos, `Correct_Rules / Total_Rules` es `Dossier_Rule_Accuracy`.

**NASA-TLX** — 6 subescalas 0–100 y 6 pesos 0–5 obtenidos por comparación de pares,
que suman 15.

`Performance` se pregunta como éxito, de bajo (0) a alto (100): al revés que las otras
cinco, en las que más es más carga. Las columnas de puntuación la invierten
(`100 − Performance`), igual que la puntuación ponderada que calcula el propio
cuestionario, y la columna `Performance` guarda la respuesta tal cual.

```
OverallScore  = Σ(puntuación_i × peso_i) / 15          rango 0–100
<Dim>Weighted = puntuación_i × peso_i / 15             aportación de cada dimensión; las seis suman OverallScore
RTLX          = media simple de las 6 puntuaciones     sin pesos
                (en las tres, Performance invertida: 100 − Performance)
```

`RTLX` se exporta porque buena parte de la literatura de carga mental reporta solo la
versión sin pesos; tenerla permite comparar con otros estudios sin recalcular.

### Nivel global

**`Global_Rule_Accuracy`** — reglas acertadas ÷ reglas totales de todo el experimento.

> ⚠️ **Pondera mal.** Cada dossier Difficult aporta 18 juicios de regla y cada Easy
> solo 9, así que la métrica pesa el doble los juicios de Difficult.

**`Global_Rule_Accuracy_Balanced`** — media de las medias por dossier, de modo que cada
celda del diseño cuenta lo mismo. Es la que conviene reportar.

**Clasificación** — el participante ve dos cifras por separado, las reglas acertadas y el
tiempo en los casos, en cada expediente y en total (ADR 0005). La clasificación pone
primero a quien más reglas acierta (`Correct_Rules` de `global.csv`); a igualdad, a quien
menos tarda (`Total_Time_Ms`), y a igualdad, a quien terminó antes
(`Experiment_Finished_At`). Solo entran quienes terminaron todos los expedientes, y el
calentamiento no cuenta.

---

## 5. Métricas derivadas (`npm run analysis`)

`media/Analysis/derived_measures.csv`, una fila por participante × condición.
El script solo usa la librería estándar de Python.

### d′ y criterio C

Teoría de detección de señal aplicada a los juicios de regla, agregando los 9 casos de
cada celda (27–54 juicios por participante y condición).

```
tasa_aciertos  = (Hits + 0.5) / (Hits + Misses + 1)
tasa_falsas    = (False_Alarms + 0.5) / (False_Alarms + Correct_Rejections + 1)

d′ = z(tasa_aciertos) − z(tasa_falsas)
C  = −0.5 × (z(tasa_aciertos) + z(tasa_falsas))
```

El `+0.5 / +1` es la corrección log-linear: sin ella, quien detecta todos los
incumplimientos tendría tasa 1, cuyo *z* es infinito.

- **d′ alto** = distingue bien una regla incumplida de una que se cumple.
- **C > 0** = conservador, le cuesta marcar DENIED. **C < 0** = liberal, marca con
  facilidad.

Es la pregunta que la accuracy sola no puede responder: al interrumpir a alguien,
**¿deja de detectar los incumplimientos (baja d′) o simplemente cambia su umbral
(se desplaza C)?**

### Compuestos velocidad–precisión

```
IES = tiempo_medio_ms / accuracy_media          menor es mejor
RCS = reglas_acertadas_totales / tiempo_total_s  mayor es mejor
```

Definiciones estándar y citables, calculadas sobre milisegundos. `IES` no está
definida si la accuracy es 0.

### Calibración metacognitiva

`Calibration_r`: correlación de Pearson intra-sujeto entre `Mental_Effort` (esfuerzo
mental declarado) y `Case_Accuracy` (precisión real), sobre los casos de esa celda. Como
la valoración mide esfuerzo, **se espera negativa**: más esfuerzo, menos acierto.
Cerca de 0 significa que el participante no percibe cómo lo está haciendo. Necesita al
menos 3 casos con varianza en ambas variables.

### Resumption lag agregado

`Mean_Resumption_Lag_Ms` frente a `Mean_First_Action_Ms_Uninterrupted`. La diferencia
entre ambos es el coste de reanudación propiamente dicho.

---

## 6. El PDF

`<prefijo>_full_experiment.pdf`, un informe legible por participante. Siempre en
inglés, para que todos los informes se lean igual independientemente del idioma en que
corrió el participante.

1. **Portada** — participante, fecha y **tabla resumen del 2×2**: por cada celda,
   reglas, casos, accuracy, tiempo medio (de los milisegundos, como
   `Mean_TimeSpent_Ms` de `conditions.csv`), misses, falsas alarmas y NASA-TLX.
2. **How metrics are calculated** — glosario con las fórmulas, el tiempo y el orden de
   la clasificación.
3. **Baseline questionnaire**.
4. **Experiment dossiers** — una sección por convocatoria, **ordenadas por ejecución
   real**, encabezadas `3. Exp 24-Lynx IntPhD — Difficult / Not interleaved`. Por cada
   una: posición en la secuencia, condición, tiempos, accuracy graduada y todo-o-nada,
   reglas acertadas y tiempo en los casos (m:ss), casos interrumpidos; luego caso por
   caso, con su tiempo en segundos con un decimal y el detalle regla a regla en verde o
   rojo, la **línea de tiempo** del expediente y su NASA-TLX.
5. **Charts** — reglas acertadas y NASA-TLX por convocatoria.
6. **Global summary** — reglas acertadas, precisión global y tiempo total, como en la
   pantalla de resultados.
7. **How to read this report** — qué significa cada tiempo y cada campo de la
   exportación. Primero, los tiempos de todos los ficheros (horas ISO 8601 UTC y
   duraciones), cada uno con su fichero; después, los demás campos, fichero a fichero.

La **línea de tiempo** de cada expediente sale del registro de eventos (`events.csv`):
sus eventos principales en el orden en que ocurrieron, con la hora UTC, el caso y el
tramo, el detalle y cuánto duró cada uno hasta el siguiente evento del mismo expediente.
Así se lee la pausa de un cambio cancelado o el tiempo que pasó suspendido. Un cambio de
expediente aparece en el que se deja, con el nombre del elegido; el expediente al que se
entra empieza con el cambio confirmado. El tiempo agotado va en rojo. Las marcas de
regla no aparecen; están en `rule_events.csv`.

La guía **How to read this report** se genera a partir del codebook: reproduce cada
entrada de `codebook.csv` con sus mismas palabras, en inglés, así que el PDF y los CSV no
pueden contradecirse. Una entrada nueva del codebook aparece sola en la guía. Las pruebas
comprueban que la guía recoge todo el codebook y que explica cada columna de los ficheros
normalizados y de `full_experiment.csv`; en este, las columnas que se llaman igual que
en `cases.csv` o `dossiers.csv` se explican allí y las renombradas tienen entrada propia. Para cambiar la
explicación de un campo, se cambia en el codebook. Los valores posibles de las respuestas
del cuestionario inicial salen de sus propias listas de opciones
(`src/app/questionnaire/schema.ts`). La guía va entera en inglés, títulos incluidos, aunque
el resto de etiquetas del PDF existan en cinco idiomas.

El índice del PDF no lleva números de página, pero el documento tiene marcadores
(*bookmarks*) para navegar; los de la guía llevan a cada una de sus partes.

---

## 7. Avisos antes de analizar

1. **Filtra `Phase == "EXPERIMENTAL"`.** Los ficheros incluyen los dossiers de
   calentamiento.
2. **Usa `Presentation_Order`, no `Dossier_OrderIndex`**, para cualquier efecto de
   orden.
3. **Usa `TimeSpent_Ms`, no `TimeSpent_Secs`.**
4. **Prefiere `Dossier_Rule_Accuracy` y `Global_Rule_Accuracy_Balanced`** a sus
   equivalentes todo-o-nada o mal ponderados.
5. **Las exportaciones anteriores al 23 de noviembre de 2026 llevan el «rendimiento»**
   (`Case_Performance`, `Dossier_Performance`, `Mean_Performance`, `Global_Performance`)
   y `Total_Time_Secs`, y les faltan las reglas acertadas y el tiempo de `dossiers.csv` y
   `global.csv` (ADR 0005). Sus cabeceras de `cases.csv`, `dossiers.csv`,
   `conditions.csv` y `global.csv` no coinciden con las nuevas, así que
   `npm run aggregate` deja fuera de esas tablas a los participantes cuya cabecera no es
   la del primero. No mezcles las dos tandas.
6. **Decide qué hacer con `Timed_Out == TRUE`** antes de mirar los resultados.
7. **`Resumption_Lag_Ms` solo existe para sesiones posteriores a la introducción del
   registro de eventos.** Los participantes anteriores lo tendrán vacío. Lo mismo pasa
   con `Occurred_At`, `Lap_Started_At` y `Lap_Ended_At`. Además, antes de esta versión
   un caso interrumpido se retomaba con el panel vacío y el reloj del caso a cero:
   **no mezcles datos de ambas versiones**. Comprueba `Dossiers_Version` y
   `App_Version` antes de mezclar tandas.
8. **NASA-TLX de participantes pasados antes del 21 de mayo de 2026 a las 15:59**
   (commit `855173f`). En los bloques con interrupciones, el cuestionario de un dossier
   recién terminado podía guardarse en el dossier interrumpido que quedaba a la espera.
   El resultado típico en un bloque I: SpinOff sin NASA-TLX (ceros), Prof con las
   respuestas de SpinOff, y las de Prof perdidas. Esos valores no son fiables.
9. **Los dos sets de una misma dificultad usan las mismas reglas**: R1–R3 en Fácil y
   las 6 en Difícil. El set solo cambia los casos. El contrabalanceo por versión
   (ADR 0003) cruza cada set con las dos condiciones de interrupción, de modo que el
   efecto de la interrupción no está mezclado con el de las notas de un set. Mete el caso
   (o el expediente) como efecto aleatorio. En el material anterior a las reglas encadenadas,
   el set 2 de Fácil usaba R4–R6: no compares regla a regla una tanda recogida con aquel
   material y una recogida con el nuevo (`Dossiers_Version`).
10. **`Logical_Form`, `Breach_Type`, `Akin_Lure` y las columnas `Akin_*` de `cases.csv`
    salen del material guardado en la base de datos.** El tipo de incumplimiento necesita la
    columna `breachTypes` de los casos: una base anterior necesita `npx prisma db push`
    para arrancar, y aun así esas columnas van vacías hasta que se vuelve a sembrar
    (`npm run db:reset`, que borra los datos de los participantes). Siembra antes de
    recoger datos. Lo mismo vale para las columnas de la cadena de `case_rules.csv`, que
    necesitan la columna `chainSolutions` de los casos.
11. **La valoración del esfuerzo mental cambió de escala el 21 de noviembre de 2026**
    (#63). Hasta entonces era una escala propia de 0 (ninguno) a 10 (extremo), en la
    columna `Likert_Case_10`; desde entonces es la escala de Paas (1992), de 1 a 9, en
    `Mental_Effort`. **No mezcles valoraciones de las dos escalas.** Lo único que las
    distingue es el nombre de esa columna en `cases.csv` y el de la media en
    `conditions.csv`, y solo en las exportaciones que ya estaban hechas:
    - `npm run aggregate` compara las cabeceras tabla a tabla. Deja fuera de
      `all_cases.csv`, `all_conditions.csv` y `analysis_full_paper_experiment.csv` a
      los participantes cuya cabecera no coincide con la del primero, pero los apila
      en las otras ocho tablas. Una de ellas
      es `all_events.csv`, que lleva la valoración en el `Detail` de `RATING_CONFIRMED`
      sin decir de qué escala es. Saca de `media/FullExperiment` las carpetas anteriores
      antes de agregar.
    - La base de datos no guarda con qué escala se dio cada valoración. Un participante
      antiguo exportado de nuevo, también con los botones de descarga del panel del
      experimentador, sale con `Mental_Effort`, el diccionario nuevo y el `App_Version`
      nuevo, y su carpeta anterior se sobrescribe. Reinicia la base (`npm run db:reset`)
      antes de recoger datos.
    - `App_Version` es la versión de la aplicación que generó la exportación (`0.2.0`
      desde este cambio, arrancando con `npm`), no la que recogió las valoraciones.
    - `0.3.0` es la del material encadenado y el marcado en orden (ADR 0006). Las
      exportaciones del 22 y el 23 de noviembre de 2026, con el panel barajado, dan
      `0.2.0`, y también las del material encadenado hechas antes de este cambio (#113). Como arriba, un participante antiguo exportado de nuevo sale con la
      versión nueva: para separar las tandas, mira también `Dossiers_Version`.
    - `1.0.0` es la versión con la que se recogen los datos del estudio: la misma
      plataforma que `0.3.0`, publicada con la imagen de Docker para los revisores
      (#117). La da también el contenedor, que no arranca con `npm`.

---

## 8. Dónde vive cada cosa en el código

| Qué | Fichero |
|---|---|
| Generación de los CSV normalizados | `src/app/end-questionnaire/export-normalized.ts` |
| Diccionario de datos, README y guía «How to read this report» del PDF | `src/app/end-questionnaire/export-codebook.ts` |
| Vocabulario y guardado del registro de eventos | `src/lib/participant-events.ts` |
| Factores derivados y clasificación de aciertos | `src/lib/experiment-factors.ts` |
| Propiedades de cada ítem (forma lógica, tipo de incumplimiento, oraciones afines) | `src/lib/item-properties.ts` |
| Por qué termina cada tramo y qué tramos reanudan un caso | `src/lib/lap-ends.ts` |
| Informe PDF | `src/app/end-questionnaire/pdf.ts` |
| Línea de tiempo de cada expediente en el PDF | `src/app/end-questionnaire/timeline.ts` |
| `full_experiment.csv` | `buildFullExperimentCsv`, en `src/app/end-questionnaire/export-normalized.ts`; el nombre de la carpeta, en `src/app/end-questionnaire/export.ts` |
| `full_experiment.xlsx` | `buildFullExperimentXlsx`, de la misma tabla que el CSV, en `src/app/end-questionnaire/export-normalized.ts`; la hoja, la cabecera fija y los filtros, en `src/lib/xlsx.ts` |
| Nombres de los ficheros de la carpeta | `exportFileNames`, en `src/lib/export-folder.ts` |
| Accuracy, reglas acertadas, tiempo y orden de la clasificación | `src/app/dashboard/verdict.ts`, `src/lib/scoring.ts`; cómo se escriben en pantalla y en el PDF, `src/lib/score-format.ts` |
| Qué reglas se pueden marcar (marcado en orden) | `canMarkRule` y `nextRuleToMark`, en `src/lib/rule-mark-events.ts` |
| Recogida de datos y escritura de la carpeta | `src/app/dashboard/actions.ts` |
| Agregador entre participantes | `scripts/aggregate-exports.js` |
| Métricas derivadas | `scripts/analysis-metrics.py` |
| Participante simulado y revisión de su exportación | `scripts/simulate-participant/` |
| Modelo de datos | `prisma/schema.prisma` |
