# Experimento de tareas

Plataforma del experimento de laboratorio en el que cada participante, en el papel de personal administrativo, revisa expedientes contra las reglas de una convocatoria bajo distintas condiciones de dificultad e interrupción.

## Lenguaje

### Diseño del experimento

**Convocatoria**:
Cada una de las tres convocatorias del experimento (IntPhD, Prof, SpinOff), con sus propias reglas.
_Evitar_: call, topic, tema

**Dificultad**:
Hasta dónde llega un expediente en la cadena de su convocatoria. Fácil usa R1–R3 (una tríada) y nunca tiene más de un valor pendiente a la vez; Difícil usa R1–R6 (dos tríadas) y tiene dos valores pendientes a la vez de R2 a R4, porque R5 vuelve a necesitar el de R1. Los dos sets de una misma dificultad usan las mismas reglas.
_Evitar_: carga, complejidad

**Condición**:
Combinación de dificultad (Fácil o Difícil) e interrupción (sin interrupciones, NI, o con interrupciones, I): E_NI, E_I, D_NI o D_I.

**Expediente**:
Tres casos de una convocatoria bajo una condición, con un presupuesto de 180 s compartido entre ellos.
_Evitar_: dossier, sesión

**Set**:
Cada uno de los dos conjuntos de expedientes de una convocatoria y dificultad: set 1 y set 2. Su condición de interrupción depende de la versión (ADR 0003). En los nombres internos aparecen como `NI` (set 1) e `I` (set 2), por razones históricas.
_Evitar_: juego, juego de casos, material set, `NI`/`I` como nombre del set

**Nombre interno**:
Prefijo del nombre de un expediente en el material (`1_E_NI` en `name` de `dossiers.json`). Codifica la convocatoria (1 IntPhD, 2 Prof, 3 SpinOff), la dificultad (`E` Fácil, `D` Difícil) y el set (`NI` set 1, `I` set 2), pero no la condición de interrupción, que depende de la versión del participante. Los casos se numeran con él y con su posición: `1_E_NI_1.2` es el caso 2 de `1_E_NI`.

**Nombre en clave**:
Código con el que el participante ve un expediente: «Exp», el número de la convocatoria (24, 34, 44), un nombre en inglés (un mamífero en IntPhD, una planta en Prof, un color en SpinOff) y la convocatoria. Indica la convocatoria, pero nunca la condición: el nombre se asigna sin ninguna regla (ADR 0002), y solo el experimentador tiene la tabla que lo traduce.
_Evitar_: nombre visible

Correspondencia de los expedientes y su condición en cada versión:

| Nombre en clave | Nombre interno | Convocatoria | Dificultad | Set | Versión A | Versión B |
|---|---|---|---|---|---|---|
| Exp 10-001 LibExt | `W_T_1` | Calentamiento (1 regla) | — | — | — | — |
| Exp 10-002 ConfFund | `W_T_2` | Calentamiento (8 reglas) | — | — | — | — |
| Exp 24-Marten IntPhD | `1_E_NI` | IntPhD | Fácil (R1–R3) | 1 | E_NI | E_I |
| Exp 24-Otter IntPhD | `1_E_I` | IntPhD | Fácil (R1–R3) | 2 | E_I | E_NI |
| Exp 24-Lynx IntPhD | `1_D_NI` | IntPhD | Difícil (R1–R6) | 1 | D_NI | D_I |
| Exp 24-Badger IntPhD | `1_D_I` | IntPhD | Difícil (R1–R6) | 2 | D_I | D_NI |
| Exp 34-Willow Prof | `2_E_NI` | Prof | Fácil (R1–R3) | 1 | E_NI | E_I |
| Exp 34-Birch Prof | `2_E_I` | Prof | Fácil (R1–R3) | 2 | E_I | E_NI |
| Exp 34-Cedar Prof | `2_D_NI` | Prof | Difícil (R1–R6) | 1 | D_NI | D_I |
| Exp 34-Maple Prof | `2_D_I` | Prof | Difícil (R1–R6) | 2 | D_I | D_NI |
| Exp 44-Amber SpinOff | `3_E_NI` | SpinOff | Fácil (R1–R3) | 1 | E_NI | E_I |
| Exp 44-Indigo SpinOff | `3_E_I` | SpinOff | Fácil (R1–R3) | 2 | E_I | E_NI |
| Exp 44-Teal SpinOff | `3_D_NI` | SpinOff | Difícil (R1–R6) | 1 | D_NI | D_I |
| Exp 44-Coral SpinOff | `3_D_I` | SpinOff | Difícil (R1–R6) | 2 | D_I | D_NI |

**Caso**:
Una solicitud que el participante aprueba o rechaza tras juzgar cada regla.

**Caso interrumpido**:
El caso 2 de los expedientes de IntPhD y de Prof en un bloque con interrupciones. Siempre es un rechazo, con 2 incumplimientos en Fácil y 3 en Difícil, y tiene la misma composición en los dos sets.

**Bloque**:
Los tres expedientes de una misma condición, uno por convocatoria.
_Evitar_: sesión

**Versión**:
Grupo de contrabalanceo de un participante (A o B), que determina en qué set de expedientes de cada dificultad se le interrumpe. La condición de interrupción de un expediente depende de la versión, no del expediente.

**Calentamiento**:
Los dos expedientes de práctica (`W_T_1` y `W_T_2`) que preceden a los experimentales, de dos casos cada uno: uno que se aprueba y otro que se rechaza. No cuentan en los totales de reglas acertadas y de tiempo, ni en la clasificación.
_Evitar_: warmup

**Línea base**:
Los dos minutos de reposo, con el vídeo del acuario a pantalla completa, entre el calentamiento y el primer expediente experimental. Empieza en cuanto se envía el NASA-TLX del segundo expediente de calentamiento; al acabar, el participante vuelve a la lista de expedientes y espera el mensaje del jefe.
_Evitar_: baseline

**Experimentador**:
Quien dirige la sesión, envía los mensajes del jefe y usa el panel del experimentador.
_Evitar_: investigador (para este papel), supervisor

**Jefe**:
Papel que asigna cada expediente y envía las interrupciones por Microsoft Teams.
_Evitar_: supervisor

**Mensaje secuencial**:
Mensaje del jefe que asigna un expediente sin prisa, en los bloques sin interrupciones.

**Interrupción**:
Mensaje urgente del jefe, en un bloque I, que ordena dejar el caso en curso y pasar a otro expediente. Provoca una suspensión.
_Evitar_: interleave (para el mensaje; Interleaving es el nombre de la condición)

**Semilla**:
Número que registra `messages.py` para fijar el orden de los bloques y de los mensajes de un participante. Con la misma semilla, las dos versiones tienen el mismo orden de bloques.

### Material

**Regla**:
Exigencia de una convocatoria que el participante juzga en cada caso. Cada convocatoria tiene seis, R1–R6. Esos identificadores son internos: el panel de reglas las numera por la posición que ocupan en pantalla.
_Evitar_: requisito, criterio

**Regla activa**:
Regla que usa un expediente: R1–R3 en Fácil y R1–R6 en Difícil, en los dos sets.

**Forma lógica**:
Conjunción, disyunción o negación de una regla (`logicalForm`). R1 y R4 son conjunciones; R2 y R5, disyunciones; R3 y R6, negaciones.
_Evitar_: tipo de regla

**Tríada**:
Tres reglas de una convocatoria: una conjunción, una disyunción y una negación. Cada convocatoria tiene dos (R1–R3 y R4–R6). Un expediente Fácil usa la primera, en los dos sets, y uno Difícil, las dos. La segunda nunca se usa sola, porque la cadena entra en ella con valores de la primera: R4 usa el de R3, y R5, el de R1.
La [comprobación de las tríadas](docs/TRIADAS.md) recoge las condiciones de cada regla y los patrones que aún pueden dar pistas.
_Evitar_: subconjunto de reglas

**Cadena**:
Las seis reglas de una convocatoria, una tras otra: al juzgar cada regla, de R1 a R5, se obtiene un valor heredado que necesita la regla siguiente, y R5 usa además el de R1. Se monta sobre las tríadas: un expediente Fácil usa R1–R3 y uno Difícil, R1–R6. Cada regla declara su posición (`chainPosition`), el valor que produce (`produces`) y los que usa (`uses`).
_Evitar_: secuencia, dependencia entre reglas

**Valor heredado**:
Dato que la nota no dice y que se obtiene al juzgar una regla de la cadena, se cumpla o no, para juzgar una regla posterior (V1–V5). Es de uno de cuatro tipos: cantidad (`QUANTITY`), categoría (`CATEGORY`), identidad (`IDENTITY`) o fecha o periodo (`DATE_OR_PERIOD`). Cada caso guarda su solución: el valor, su tipo y sus expresiones prohibidas (`chainSolutions`).
_Evitar_: dato intermedio, resultado de la regla

**Valor pendiente**:
Valor heredado ya obtenido que una regla activa posterior aún necesita. Lo que la cadena carga en la memoria de trabajo es cuántos hay a la vez: como mucho uno en Fácil y dos en Difícil.

**Expresión prohibida**:
Forma de escribir un valor heredado que no puede aparecer en la nota de su caso, porque daría el valor sin deducirlo: la cifra con su unidad en una cantidad («5 meses», «cinco meses»), o la frase que diría directamente quién es en una identidad.

**Nota**:
Texto libre de un caso en el que el participante busca la evidencia de cada regla.
_Evitar_: solicitud (para el texto), value

**Oración de evidencia**:
Oración de la nota de un caso que sirve para juzgar una regla activa en ese expediente.

**Oración afín**:
Oración de la nota de un caso que se parece a la evidencia de una regla activa sin serlo: no sirve para juzgar ninguna regla y nunca cambia el veredicto. Cada nota tiene dos, una de cada sentido, que apuntan a reglas distintas. En el material lleva `role: NOISE` y `noiseType: AKIN`; en las exportaciones, `Akin_*`. Se abrevia «afín».
_Evitar_: oración de ruido, ruido, ruido ambiental, relleno, humo, basura, señuelo

**Sentido de una oración afín**:
La oración afín sugiere que su regla se incumple (`BREACH`) o que se cumple (`COMPLIANCE`). Ambos sentidos aparecen en reglas que se cumplen y en reglas que se incumplen. Para identificar un error se compara la marca del participante con la correcta, como explica la [guía de exportaciones](docs/EXPORTS.md). En inglés se usan *breach-suggesting akin sentence* y *compliance-suggesting akin sentence*.
_Evitar_: dirección, polaridad; en inglés, *direction*, *polarity*, *kind*, *lure* (salvo en el nombre de la columna `Akin_Lure`)

**Incumplimiento**:
Regla que un caso no cumple. Es por omisión cuando la nota no da el dato que la regla exige, y por contradicción cuando dice algo en contra (`breachTypes`).
_Evitar_: fallo, violación

**Convención de mundo cerrado**:
Una regla falla tanto si la nota la contradice como si no aporta el dato que la regla exige. Se enseña en el tutorial.

### Trabajo sobre los expedientes

**Panel de reglas**:
Columna de la pantalla con las reglas activas, en el orden en que están guardadas en el material, igual para todos los participantes y casos. Se marca en orden: una regla solo se puede marcar cuando todas las anteriores tienen marca, y una marca ya puesta se puede revisar. La posición de cada regla queda en `Panel_Position`.

**Marca**:
Juicio del participante sobre una regla en un caso: apta o fallida (`PASS` o `DENIED`).
_Evitar_: check, voto

**Revisión de marca**:
Cambiar una marca ya puesta por otro valor antes de enviar el veredicto (`Mark_Revisions`).

**Veredicto**:
Aprobar o rechazar el caso. Se deriva de las marcas: solo se aprueba si todas las reglas son aptas.
_Evitar_: decisión (en textos para el participante)

**Presupuesto de tiempo**:
Los 180 s de un expediente, compartidos entre sus tres casos.
_Evitar_: tiempo límite, cuenta atrás

**Tiempo agotado**:
El presupuesto de un expediente llega a cero: suena una alarma, una sola vez, y el participante termina el expediente igualmente (`Timed_Out`).

**Suspensión**:
Dejar un expediente sin terminar al confirmar otro. El expediente conserva su caso en curso, sus marcas y su tiempo, y se reanuda más tarde en ese mismo punto.
_Evitar_: interrupción, abandono

**Cambio cancelado**:
Elegir otro expediente y cancelar la confirmación. No es una suspensión: el tramo en curso continúa.
_Evitar_: suspensión cancelada

**Tramo**:
Periodo continuo de trabajo sobre un caso. Termina con el veredicto, con una suspensión, con una recarga de la página o con un cierre de sesión (`Lap_End_Reason`), y volver al caso abre uno nuevo. Solo el tramo que sigue a una suspensión reanuda el caso.
_Evitar_: lap, vuelta

**Sesión del participante**:
Lo que el participante está haciendo en el panel en cada momento (trabajar en un caso, dar la valoración del esfuerzo mental, elegir otro expediente, responder el NASA-TLX) y los tres relojes que dependen de ello: el del experimento, el del expediente y el del caso. Los relojes miden hora real.
_Evitar_: «sesión» a secas, que no nombra ni un expediente ni un bloque

### Medidas y datos

**Valoración del esfuerzo mental**:
Esfuerzo mental que el participante declara al terminar cada caso, en la escala de nueve puntos de Paas (1992): teclea un número de 1 («esfuerzo mental muy, muy bajo») a 9 («esfuerzo mental muy, muy alto») ante las nueve etiquetas, en respuesta a «¿Cuánto esfuerzo mental le ha exigido el caso N de [nombre en clave]?». Ningún reloj corre mientras se pregunta. Columna `Mental_Effort`.
_Evitar_: valoración 0–10 (la escala anterior), likert, puntuación, carga cognitiva, dificultad percibida

**NASA-TLX**:
Cuestionario de carga de trabajo que el participante responde al terminar cada expediente. No se confunde con la valoración del esfuerzo mental, que es de cada caso y va de 1 a 9; los deslizadores del NASA-TLX van de 0 a 10.

**Ponderación**:
Parte 2 del NASA-TLX: en cada uno de los 15 pares de subescalas, el participante elige la que más pesó en la carga de trabajo, y el peso de cada subescala es cuántas veces la eligió (0 a 5; suman 15). Desde el segundo expediente experimental puede cargar la ponderación anterior, la del último NASA-TLX experimental que envió en la página; el calentamiento se pondera siempre a mano. Lo que se guarda son los pesos, no las 15 elecciones.
_Evitar_: pesos (para el cuestionario; son su resultado), comparaciones

**Precisión**:
Proporción de reglas, o de casos, juzgados correctamente.
_Evitar_: puntuación

**Reglas acertadas**:
Reglas cuya marca coincide con la verdad de referencia: de 3 o de 6 en un caso, de 9 o de 18 en un expediente y de 162 en los 36 casos experimentales. Comprende los aciertos (`HIT`) y los rechazos correctos (`CORRECT_REJECTION`). Es lo que ve el participante, siempre por reglas y nunca por casos enteros, junto con el tiempo en los casos (ADR 0005).
_Evitar_: acierto (es solo `HIT`), rendimiento (es una subescala del NASA-TLX), puntuación, casos acertados

**Tiempo en los casos**:
Suma de los tramos de un caso, en milisegundos (`TimeSpent_Ms`, `Time_Ms`): el tiempo trabajando en él, sin el que estuvo suspendido. El de un expediente suma sus 3 casos, y el total, los 36 casos experimentales. No es el reloj del experimento.

**Clasificación**:
Orden de los participantes que han terminado todos los expedientes: primero quien más reglas acierta; a igualdad, quien menos tiempo pasa en los casos, y a igualdad, quien terminó antes (ADR 0005).
_Evitar_: leaderboard, ranking

**Resultado de una marca**:
Clasificación de cada marca frente a la verdad de referencia (`Outcome`): acierto (regla incumplida marcada fallida, `HIT`), incumplimiento no detectado (marcada apta, `MISS`), falsa alarma (regla cumplida marcada fallida, `FALSE_ALARM`) o rechazo correcto (marcada apta, `CORRECT_REJECTION`).
_Evitar_: omisión (para `MISS`: se reserva para el incumplimiento por omisión), error de comisión

**Primera acción**:
Primera marca de un tramo o, si todas las reglas ya estaban marcadas, el veredicto que lo cierra. Marca el final del tiempo de reanudación.

**Tiempo de reanudación**:
Tiempo desde el inicio de un tramo posterior a una suspensión hasta la primera acción en el caso. Es la medida principal del coste de una interrupción.
_Evitar_: resumption lag (en textos en español)

**Exportación normalizada**:
Conjunto de CSV de un participante (`cases.csv`, `case_rules.csv` y los demás de `docs/EXPORTS.md`). `full_experiment.csv` reúne lo esencial de ellos en una fila por caso experimental.

**Huella del material**:
Identificador de los nombres de los expedientes y del enunciado de sus reglas en una sesión (`Dossiers_Version`). Separa datos recogidos con reglas distintas; un cambio solo en el texto de las notas no la altera.
