# Metodología y diseño del experimento: estado a 15 de noviembre de 2026

Documento de trabajo para redactar el *protocol report*. Reúne el planteamiento, el diseño, el material, el procedimiento, las medidas, el glosario y la bibliografía, tal como han quedado tras las dos entrevistas de diseño.

Cada punto lleva su estado:

- **[Hecho]**: ya está en la plataforma o en el material.
- **[Decidido]**: acordado, todavía sin implementar.
- **[Pendiente]**: sin decidir, o dato que falta.

Fuentes de este documento: `docs/paper/research_method.tex` (método ya redactado en inglés), `docs/research/2026-11-12-forma-logica-de-las-reglas-y-dificultad.md` (revisión bibliográfica y auditoría del material), `GLOSSARY.md`, `docs/adr/` y `docs/EXPORTS.md`.

## 1. Pregunta de investigación

**Objetivo.** Comprobar si las interrupciones moderan el efecto de la dificultad de la tarea, cuando el tiempo disponible es el mismo en todas las condiciones (180 s por expediente).

**Hipótesis central.** Hay una interacción entre dificultad e interrupción: el coste de las interrupciones sobre el rendimiento y la carga de trabajo es mayor en la condición Difícil que en la Fácil. El antecedente directo es Speier, Valacich y Vessey (1999): las interrupciones mejoraron el rendimiento en tareas simples y lo empeoraron en las complejas, y los autores lo explican por la presión temporal que genera el tiempo perdido.

**[Pendiente]** Fijar la redacción exacta y la dirección de la hipótesis, y si hay hipótesis secundarias (carga subjetiva, medidas fisiológicas, tiempo de reanudación).

## 2. Diseño

| Elemento | Definición | Estado |
|---|---|---|
| Tipo | Factorial 2×2 intra-sujeto: cada participante pasa por las cuatro condiciones | Hecho |
| Factor Dificultad | Fácil: una tríada (3 reglas). Difícil: dos tríadas (6 reglas) | Hecho |
| Factor Interrupción | Sin interrupciones (NI): los tres expedientes del bloque se hacen uno tras otro. Con interrupciones (I): dos interrupciones anidadas por bloque | Hecho |
| Condiciones | E_NI, E_I, D_NI, D_I | Hecho |
| Bloque | Los tres expedientes de una condición, uno por convocatoria | Hecho |
| Volumen por participante | 4 bloques, 12 expedientes, 36 casos, 36 valoraciones del esfuerzo mental, 12 NASA-TLX | Hecho |
| Tiempo | 180 s por expediente, compartidos por sus tres casos, iguales en todas las condiciones. Límite blando: al agotarse suena un aviso y el expediente se termina igualmente | Hecho |
| Orden de los bloques | Aleatorio por participante, con semilla registrada | Hecho |
| Orden dentro de un bloque NI | Aleatorio | Hecho |
| Contrabalanceo | Cada participante tiene una versión, A o B, asignada alternando por orden de alta. La versión determina en qué set de expedientes de cada dificultad se le interrumpe. Así ninguna tríada ni ningún set va siempre con la misma condición de interrupción | Decidido |

**Por qué el contrabalanceo.** Antes, Fácil sin interrupciones usaba siempre la tríada R1–R3 y Fácil con interrupciones, siempre la R4–R6. Cualquier diferencia de dificultad entre tríadas se sumaba al efecto de la interrupción en Fácil. Contrabalancear no exige textos nuevos, porque la interrupción no está en el expediente sino en cómo se administra el bloque. Consecuencia: la condición de interrupción de un expediente ya no se deduce de su nombre interno; se calcula con la versión del participante.

## 3. Tarea y material

### 3.1 La tarea

El participante hace de personal administrativo de una universidad. En cada caso lee una nota de texto libre, marca cada regla de la convocatoria como cumplida o incumplida, y aprueba o rechaza la solicitud. Solo puede aprobar si todas las reglas se cumplen, y solo puede rechazar si al menos una se incumple. **[Hecho]**

**Convención de mundo cerrado.** Una regla se incumple tanto si la nota la contradice como si la nota no da la información que la regla exige. Se enseña en el tutorial y se recuerda en pantalla. **[Hecho]**

### 3.2 Convocatorias, reglas y tríadas

Hay tres convocatorias: movilidad doctoral (IntPhD), contrato de profesorado (Prof) y creación de una spin-off (SpinOff). Cada una tiene seis reglas, agrupadas en dos tríadas. Una **tríada** son tres reglas: una conjunción, una disyunción y una negación.

| Regla | Forma | IntPhD | Prof | SpinOff |
|---|---|---|---|---|
| R1 | Conjunción | El plan de trabajo especifica tanto una fecha de inicio como una fecha de finalización de la estancia de investigación. | El solicitante acredita al menos tres años y al menos 120 horas de docencia universitaria. | La propuesta incluye tanto una descripción del producto mínimo viable como un plan de negocio. |
| R2 | Disyunción | La tesis doctoral del solicitante pertenece al ámbito de la Informática o al de la Ingeniería. | El solicitante es doctor en Informática o en alguna rama de la Ingeniería. | La propuesta incluye al menos una forma de protección de la tecnología: una solicitud de patente o un registro de software. |
| R3 | Negación | El grupo de investigación de destino no está compuesto exclusivamente por investigadores de instituciones de un solo país. | La metodología docente del solicitante no se basa exclusivamente en métodos de enseñanza tradicionales no digitales. | La propuesta no cuenta con menos de dos socios externos a la universidad. |
| R4 | Conjunción | El plan de trabajo identifica un recurso de investigación disponible en la institución de destino y no disponible en la universidad de origen del solicitante. | El solicitante ha participado en un proyecto de investigación y dicho proyecto recibió financiación externa en los últimos cinco años. | La propuesta identifica al menos un competidor y describe una ventaja diferenciadora. |
| R5 | Disyunción | Se especifica un entregable concreto esperado de la estancia: una publicación o un conjunto de datos. | El solicitante ha publicado al menos dos trabajos, cada uno en una revista indexada o en un congreso indexado. | La propuesta cuantifica el mercado objetivo en términos de ingresos anuales o número de clientes potenciales. |
| R6 | Negación | El solicitante no tiene publicaciones previas en coautoría con miembros del grupo de destino. | La experiencia profesional del solicitante no se desarrolla exclusivamente en el entorno académico. | El personal investigador del plan de contratación no está compuesto exclusivamente por perfiles sénior (de nivel postdoctoral en adelante). |

- Tríada 1: R1–R3. Tríada 2: R4–R6. **[Hecho]**
- Un expediente Fácil usa una tríada; uno Difícil, las dos. **[Hecho]**
- La forma lógica está en la regla, no en la oración de la nota: las oraciones de evidencia son hechos en afirmativo, también cuando contradicen una regla afirmativa («El único resultado previsto de la estancia es un informe interno»). Solo la evidencia de R4 y R6 de IntPhD es negada, porque lo es por naturaleza: el recurso no está en la universidad de origen, no hay publicaciones en coautoría. **[Hecho]**
- Todas las reglas están en indicativo, con los mismos términos que las notas y un conectivo visible que coincide con su forma: «y» o «tanto… como» en las conjunciones, «o» en las disyunciones y en ninguna otra regla, «no» en las negaciones (#60). **[Hecho]**
- El orden de las reglas en el panel se baraja por participante y caso, con una semilla derivada de sus identificadores, y se mantiene al reanudar un caso. **[Hecho]**

**[Hecho]** R5 de Prof no admite dos lecturas: «El solicitante ha publicado al menos dos trabajos, cada uno en una revista indexada o en un congreso indexado» cuenta juntos los dos tipos, con la «o» de una disyunción, y las notas dicen «congresos indexados» (#47, #60). Las dobles negaciones de R3 de Prof («no… no digitales») y de R3 de SpinOff («no… con menos de dos») se mantienen: con el contrabalanceo ya no sesgan el efecto de la interrupción.

### 3.3 Expedientes y casos

- Un **expediente** son tres casos de una convocatoria. Hay 12 expedientes experimentales (3 convocatorias × 2 dificultades × 2 sets) y 36 casos. Ningún caso se repite. **[Hecho]**
- Cada expediente tiene un caso que se aprueba y dos que se rechazan. Los rechazos incumplen 1 o 2 reglas en Fácil y 2 o 3 en Difícil. En total hay 51 incumplimientos en 24 casos de rechazo. **[Hecho]**
- **El caso interrumpido es siempre un rechazo**: el caso 2 de los expedientes de IntPhD y de Prof, con 2 incumplimientos en Fácil y 3 en Difícil. Así se puede medir tanto el tiempo de reanudación como los fallos que se escapan tras la interrupción. Tiene la misma composición en los dos sets de cada convocatoria y dificultad: en Fácil, una conjunción incumplida por omisión y una negación por contradicción; en Difícil, en IntPhD una conjunción por omisión y una disyunción y una negación por contradicción, y en Prof las tres por contradicción (#60). **[Hecho]**
- **Nombres en clave.** El participante ve cada expediente con un código que indica la convocatoria pero no la condición: un mamífero en IntPhD, una planta en Prof y un color en SpinOff, en inglés y asignados sin regla (ADR 0002). En el desplegable van agrupados por convocatoria y, dentro de cada grupo, en orden alfabético. **[Decidido]**

### 3.4 Estructura de las notas

Cada nota mezcla oraciones de evidencia y oraciones afines, en orden desordenado.

| | Fácil | Difícil |
|---|---|---|
| Tríadas con evidencia en la nota | 1 | 2 |
| Oraciones por nota | 5–6 | 7–10 |
| Oraciones afines | 2 | 2 |
| Palabras por nota (español) | 67–102 | 103–160 |

- **Oración de evidencia**: sirve para juzgar una regla activa. Una conjunción ocupa una o dos oraciones; una regla que se incumple por omisión no tiene ninguna. **[Hecho]**
- **Oración afín**: se parece a la evidencia de una regla activa sin serlo, así que no sirve para juzgar ninguna regla. **Dos por nota en todas las condiciones**, de modo que lo único que distingue una nota Difícil de una Fácil es la evidencia de la segunda tríada. **[Hecho]**
- **Sentido: una oración afín de cada sentido por nota.** Una afín nunca cambia el veredicto. Una sugiere que su regla se incumple, y provoca una falsa alarma si el participante la toma por la evidencia; la otra sugiere que se cumple, y la provoca solo si el participante la toma por la evidencia, la descarta y deja de buscar. Apuntan a reglas distintas. Ejemplos de IntPhD: «Mi director de tesis aún no ha confirmado las fechas de su propia estancia en el extranjero» (sugiere que R1 se incumple) y «Nunca he coincidido en un congreso con los miembros del grupo de destino» (sugiere que R6 se cumple). Antes, una de las dos oraciones hablaba del entorno (la cafetería, el edificio) y no se parecía a la evidencia de ninguna regla (#60). **[Hecho]**
- **Reparto de las afines**: en cada convocatoria, regla y dificultad, exactamente una afín de cada sentido, así que cada forma lógica tiene 24 afines, 12 de cada sentido, y cada expediente tres de cada sentido. Cada afín apunta a una regla que se cumple con su propia evidencia, salvo en los 6 casos Fácil en los que solo se cumple una regla: allí la que sugiere incumplimiento apunta a la regla que la nota contradice, una negación en los seis. **[Hecho]**
- **R6 de IntPhD**: los nueve casos tienen evidencia, también los dos que no decían nada (1.1 y 1.3 del expediente Difícil del set 1). Cuando se cumple, la evidencia rota entre tres paráfrasis, dos veces cada una, y ninguna oración de evidencia aparece idéntica en más de dos notas (#47, #60). **[Hecho]**
- **Fechas**: las estancias de IntPhD son de 2028, después del final previsto de la recogida de datos, y la financiación que hace cumplir R4 de Prof es de 2024 o 2025 (#60). **[Hecho]**
- **Idioma**: la versión española es la vigente y la única que se revisa por ahora. Los otros cuatro idiomas (inglés, alemán, italiano, francés) se actualizarán después. **[Decidido]**
- Se asume reescribir las 36 notas para dejarlas conformes con todo lo anterior. **[Decidido]**

**[Decidido]** Al reescribir las notas se corrigen las ambigüedades detectadas («transparencias proyectadas», «doctor en Ciencia de Datos», «800 unidades anuales como clientes potenciales», «un equipo de investigadores español» sin «exclusivamente», «congresos internacionales» frente a «indexados») y la errata «se basa en la los libros de texto». El tipo de incumplimiento no se reequilibra (hoy las conjunciones fallan casi siempre por omisión, 13 de 15, y las negaciones siempre por contradicción, 18 de 18): se exporta como propiedad de cada regla para usarlo en el análisis.

## 4. Procedimiento

### 4.1 Sesión

1. Información y consentimiento informado.
2. Colocación y comprobación de los sensores; calibración del seguimiento ocular; inicio de las grabaciones.
3. Cuestionario inicial: datos demográficos y factores que afectan a las señales fisiológicas (somnolencia, hambre, tiempo desde el último cigarrillo, cafeína, alcohol, actividad física y evento estresante).
4. Tutorial interactivo de diez pasos y calentamiento: dos expedientes de práctica, uno con una sola regla y otro con ocho. Sus datos se excluyen del análisis.
5. Línea base en reposo: vídeo de un acuario a pantalla completa durante 120 s, en cuanto se envía el NASA-TLX del segundo expediente de práctica. Después, el jefe asigna por Teams el primer expediente experimental.
6. Los cuatro bloques experimentales.
7. Resultados y clasificación: el participante ve cuántas reglas acertó y cuánto tardó, en cada expediente y en los 36 casos experimentales. La clasificación pone primero a quien más reglas acierta; a igualdad, a quien menos tiempo pasó en los casos, y después a quien terminó antes (ADR 0005).
8. Entrevista final.

Todo **[Hecho]**, salvo el formato y los temas de la entrevista final **[Pendiente]**.

### 4.2 Mensajes del jefe e interrupciones

- El participante no elige expediente. El **jefe** se lo asigna con un mensaje por el Microsoft Teams real, no por una ventana simulada, para que el UI log registre también la interacción con Teams (ADR 0001). **[Hecho]**
- **Bloque sin interrupciones**: tres encargos sin urgencia; el siguiente se envía cuando termina el expediente anterior. **[Hecho]**
- **Bloque con interrupciones**: cinco mensajes en orden anidado. Empieza IntPhD; urgente, deja IntPhD y pasa a Prof; urgente, deja Prof y pasa a SpinOff; al terminar SpinOff, vuelve a Prof; al terminarlo, vuelve a IntPhD. Son dos interrupciones por bloque, resueltas en orden inverso. **[Hecho]**
- **Momento de cada interrupción**: durante el caso 2 del expediente en curso, justo después de la primera marca de regla. **[Decidido]**
- **Quién envía**: si el Microsoft 365 de la universidad lo permite, la plataforma envía toda la secuencia desde la cuenta del jefe mediante Microsoft Graph y guarda la hora de cada envío. Si no, los envía el experimentador a mano. **[Pendiente de comprobar la viabilidad; incidencia #29]**

### 4.3 Suspensión y reanudación

- Confirmar otro expediente **suspende** el actual: se guardan el caso en curso, las marcas hechas y el tiempo. Al volver, el caso se reanuda donde se dejó. **[Hecho]**
- Cada periodo continuo de trabajo en un caso es un **tramo**. Una suspensión cierra el tramo y la vuelta abre otro. **[Hecho]**
- Elegir otro expediente y cancelar la confirmación es un **cambio cancelado**: no es una suspensión y el tramo continúa. **[Decidido; hoy deja el expediente congelado]**

### 4.4 Relojes

Hay tres relojes: el del experimento, el del expediente (cuenta atrás de 180 s) y el del caso. Los tres medirán hora real, para que no se retrasen cuando el navegador queda en segundo plano mientras el participante usa Teams. **[Decidido; hoy solo el del caso y el del experimento miden hora real]**

| Momento | Experimento | Expediente | Caso |
|---|---|---|---|
| Trabajando en un caso | corre | corre | corre |
| Leyendo al jefe en Teams | corre | corre | corre |
| Valoración del esfuerzo mental abierta | pausa | pausa | pausa |
| Expediente elegido, confirmación abierta | corre | pausa | pausa |
| Confirma el cambio | corre | se suspende el anterior y arranca el nuevo | ídem |
| Cancela el cambio | corre | se reanuda | se reanuda el mismo tramo |
| NASA-TLX | pausa | parado | parado |
| Sin expediente abierto | corre | — | — |
| Llega a 0 s | corre | se queda en 0 y suena el aviso | corre |

## 5. Medidas

| Medida | Definición | Nivel | Estado |
|---|---|---|---|
| Precisión por regla | Reglas juzgadas correctamente entre reglas del caso. Medida principal de precisión | Caso | Hecho |
| Veredicto correcto, caso totalmente correcto | Indicadores binarios | Caso | Hecho |
| Sensibilidad d′ y criterio C | Teoría de detección de señales: una regla incumplida es la señal. Con corrección log-lineal | Participante × condición | Hecho |
| Tiempo en el caso | Suma de la duración de sus tramos; no incluye el tiempo suspendido | Caso | Hecho |
| IES y RCS | Tiempo medio entre precisión media; reglas correctas por segundo | Participante × condición | Hecho |
| Tiempo de reanudación | Desde que se vuelve a un caso suspendido hasta la primera acción | Tramo | Hecho |
| Latencia de la primera acción | Desde el inicio de un caso no interrumpido hasta su primera marca; referencia para el anterior | Caso | Hecho |
| Revisiones de marca | Marcas que cambian el valor dado antes a una regla | Caso | Hecho |
| Valoración del esfuerzo mental | Esfuerzo mental declarado tras cada caso («¿Cuánto esfuerzo mental le ha exigido el caso N de [expediente]?»), en la escala de nueve puntos de Paas (1992): un número tecleado de 1 a 9, con las nueve etiquetas a la vista (#63) | Caso | Hecho |
| NASA-TLX | Seis subescalas y 15 comparaciones por pares; se informa también del Raw TLX | Expediente | Hecho |
| Calibración metacognitiva | Correlación entre la valoración del esfuerzo mental y la precisión | Participante × condición | Hecho |
| Tiempo agotado | El expediente superó los 180 s | Expediente | Hecho |
| Registro de eventos | Todo lo que ocurre, con su hora UTC: elección, confirmación y cancelación de expediente, suspensión, reanudación, veredicto, valoración, NASA-TLX, tiempo agotado, recarga | Evento | Decidido |
| Señales fisiológicas | ECG con Polar H10 y reloj; mirada con seguimiento ocular y cámara | Época | Pendiente: modelos, frecuencias y procesado |
| UI log | Registro externo de la interacción con las aplicaciones del puesto, incluido Teams | Evento | Pendiente: herramienta y formato |

Las covariables registradas son el orden de los bloques, la posición de cada expediente y de cada caso en la sesión y, con el contrabalanceo, la versión. **[Hecho, salvo la versión: Decidido]**

**[Hecho]** Se exportan como propiedades de cada ítem la forma lógica de la regla, el tipo de incumplimiento (omisión o contradicción) y las dos oraciones afines de la nota, con la regla a la que apunta cada una y su sentido, para poder usarlos en el análisis (`cases.csv` y `Akin_Lure` de `case_rules.csv`).

## 6. Datos y calidad

- La plataforma exporta al terminar un conjunto de CSV en formato largo (expedientes, casos, juicios de regla, tramos, eventos de marca, NASA-TLX, condiciones, resumen global), un diccionario de datos y un PDF. Todas las horas van en UTC. **[Hecho]**
- Un NASA-TLX o una valoración ausentes se exportan vacíos y marcados, nunca como cero. **[Hecho; sin verificar todavía con una ejecución completa]**
- **Panel del experimentador**, protegido con contraseña: estado y completitud de cada participante (12 NASA-TLX, 36 valoraciones, 36 veredictos), descarga de sus ficheros regenerados desde la base de datos y tabla de nombres en clave. **[Decidido]**
- PDF con una línea de tiempo por expediente y una sección «Cómo leer este informe». **[Decidido]**
- Cada exportación registra la versión de la aplicación y una huella del material. **[Hecho]**

## 7. Amenazas a la validez y cómo se tratan

| Amenaza | Tratamiento | Estado |
|---|---|---|
| Tríada confundida con la condición de interrupción en Fácil | Contrabalanceo por versión | Decidido |
| El participante anticipa las interrupciones por el nombre del expediente | Nombres en clave sin regla y orden alfabético dentro de cada convocatoria | Decidido |
| El momento de la interrupción depende del experimentador | Criterio fijo (caso 2, primera marca) y, si es viable, envío automático | Decidido / Pendiente |
| El caso interrumpido no tiene nada que detectar al volver | El caso interrumpido es siempre un rechazo | Decidido |
| La cuenta atrás se retrasa con el navegador en segundo plano | Los tres relojes miden hora real | Decidido |
| Un cambio de expediente cancelado cuenta como suspensión | El cambio cancelado no suspende | Decidido |
| Lo que no es evidencia se descarta sin esfuerzo | Las dos oraciones que no son evidencia son afines, una de cada sentido | Hecho |
| Difícil no es solo más reglas: notas más largas, más incumplimientos por caso, menos tiempo por regla | Se asume como parte de la manipulación; las oraciones afines se mantienen fijas en 2 para no añadir más diferencias | Decidido en parte |
| Las tríadas no están emparejadas en carga de negación | El contrabalanceo evita que sesgue el efecto de la interrupción; la redacción de las negaciones se mantiene | Decidido |
| Tipo de incumplimiento ligado a la forma lógica | No se reequilibra; se exporta como propiedad de cada regla y entra en el análisis | Decidido |
| Aprendizaje y fatiga | Orden de bloques aleatorio; orden y posición como covariables | Hecho |

## 8. Lo que falta por decidir o por rellenar

1. Redacción y dirección de las hipótesis.
2. Participantes: número, población, reclutamiento, criterios de inclusión y exclusión, compensación y aprobación ética.
3. Dispositivos: modelos, frecuencias de muestreo, criterios de calibración y sincronización de relojes.
4. Procesado de las señales fisiológicas y épocas de cada medida.
5. Herramienta y formato del UI log.
6. Tratamiento de los expedientes con el tiempo agotado: excluir o modelar.
7. Formato de la entrevista final.
8. Plan de análisis estadístico, incluida la versión como factor de contrabalanceo.
9. Piloto: si se calibra la dificultad por regla antes de la recogida.
10. Si las sesiones se hacen solo en español hasta que se actualicen los otros cuatro idiomas.
11. Viabilidad del envío automático de mensajes por Microsoft Graph.

## 9. Glosario

| Término | Definición | Equivalente en inglés |
|---|---|---|
| Convocatoria | Cada una de las tres del experimento (IntPhD, Prof, SpinOff), con sus reglas | Call |
| Condición | Combinación de dificultad e interrupción: E_NI, E_I, D_NI, D_I | Condition |
| Expediente | Tres casos de una convocatoria, con 180 s compartidos | Dossier |
| Nombre en clave | Código con el que el participante ve un expediente; indica la convocatoria, nunca la condición | Code name |
| Caso | Solicitud que se aprueba o se rechaza tras juzgar cada regla | Case |
| Bloque | Los tres expedientes de una condición, uno por convocatoria | Block |
| Tríada | Tres reglas de una convocatoria: una conjunción, una disyunción y una negación | Triad |
| Oración de evidencia | Oración de la nota que sirve para juzgar una regla activa | Evidence sentence |
| Oración afín | Oración de la nota que se parece a la evidencia de una regla activa sin serlo, con un sentido: sugiere que la regla se incumple o que se cumple | Akin sentence |
| Sentido de una oración afín | Lo que la oración afín sugiere de su regla: incumplimiento o cumplimiento | Breach-suggesting / compliance-suggesting (akin sentence) |
| Versión | Grupo de contrabalanceo (A o B) que determina en qué set de expedientes se interrumpe al participante | Counterbalancing version |
| Set | Cada uno de los dos conjuntos de expedientes de una convocatoria y dificultad (set 1 y set 2; `NI` e `I` en los nombres internos) | Case set |
| Jefe | Papel que asigna cada expediente y envía las interrupciones por Teams | Supervisor |
| Interrupción | Mensaje urgente del jefe que ordena dejar el caso en curso y pasar a otro expediente | Interruption |
| Suspensión | Dejar un expediente sin terminar al confirmar otro | Suspension |
| Cambio cancelado | Elegir otro expediente y cancelar la confirmación; no es una suspensión | Cancelled switch |
| Tramo | Periodo continuo de trabajo sobre un caso | Lap |
| Valoración del esfuerzo mental | Esfuerzo mental declarado tras cada caso, de 1 a 9 (Paas, 1992) | Per-case mental-effort rating |
| Precisión | Proporción de reglas, o de casos, juzgados correctamente | Accuracy |
| Tiempo de reanudación | Tiempo desde el inicio de un tramo posterior a una suspensión hasta la primera acción | Resumption lag |

## 10. Bibliografía

### 10.1 Qué respalda cada pieza del diseño

Convención: [V] el resumen oficial o el texto se ha leído y respalda lo que se le atribuye; [B] solo se han comprobado los datos bibliográficos y el contenido procede de descripciones de segunda mano. **Las fuentes [B] hay que leerlas antes de citarlas en el artículo.**

| Pieza del diseño | Qué dice la literatura | Fuentes |
|---|---|---|
| La interrupción modera el efecto de la dificultad | Las interrupciones mejoran el rendimiento en tareas simples y lo empeoran en las complejas | Speier, Valacich & Vessey (1999) [V]; Speier, Vessey & Valacich (2003) [V] |
| Interrupciones en trabajo de oficina realista | Tareas de oficina simuladas con interrupciones manipuladas; con trabajo interrumpido hay más estrés, frustración, presión temporal y esfuerzo | Zijlstra et al. (1999) [V, resumen parcial]; Mark, Gudith & Klocke (2008) [V] |
| Tiempo fijo y presión temporal | La interrupción quita tiempo y genera presión temporal; bajo presión se usan estrategias más rápidas | Speier et al. (1999) [V]; Payne, Bettman & Johnson (1988) [B] |
| Dificultad como número de reglas | La carga intrínseca depende del número de elementos procesados a la vez; el foco de atención sostiene 3–5 | Sweller, van Merriënboer & Paas (2019) [V]; Cowan (2001, 2010) [V]; Halford, Wilson & Phillips (1998) [V] |
| Una regla de cada forma lógica por tríada | La negación alarga la verificación; la disyunción exige más modelos mentales que la conjunción | Wason (1959, 1961) [V]; Johnson-Laird, Byrne & Schaeken (1992) [V]; Johnson-Laird (2001, 2010) [V] |
| Lectura exclusiva de «o» | Los adultos leen «or» y «either… or» como exclusivo con facilidad | Newstead, Griggs & Chrostowski (1984) [V]; Chevallier et al. (2008) [V]; Tieu et al. (2017) [V]; Spector (2014) [V] |
| Negaciones y cuantificadores | Los cuantificadores decrecientes («menos de») cuestan más que los crecientes | Geurts & van der Slik (2005) [V]; Deschamps et al. (2015) [V]; Geurts et al. (2010) [V] |
| Omisión frente a contradicción | La ausencia de información es más difícil de usar que su presencia | Newman, Wolff & Hearst (1980) [V]; Cherubini et al. (2013) [V]; Sanbonmatsu et al. (2003) [V]; Treisman & Souther (1985) [V] |
| Oraciones afines | El lector busca los fragmentos relevantes para su objetivo; la información irrelevante perjudica el rendimiento | McCrudden & Schraw (2007) [V]; Sundararajan & Adesope (2020) [B]; Rey (2012) [B] |
| Contrabalanceo de materiales | Confundir conjunto de ítems con condición sesga los resultados; el factor de contrabalanceo debe entrar en el análisis | Judd, Westfall & Kenny (2012) [V]; Westfall, Kenny & Judd (2014) [V]; Pollatsek & Well (1995) [V] |
| Coste de reanudar tras una interrupción | Memoria para metas y *problem state*; las interrupciones breves multiplican los errores de secuencia | Altmann & Trafton (2002) [V]; Borst, Taatgen & van Rijn (2010, 2015) [V]; Monk, Trafton & Boehm-Davis (2008) [V]; Altmann, Trafton & Hambrick (2014) [V] |
| Medidas de carga | Escala de esfuerzo mental de nueve puntos; NASA-TLX | Paas (1992) [V]; Hart & Staveland (1988) |

### 10.2 Lo que la literatura no cubre

Es aportación propia del diseño, no algo ya validado:

- La combinación de tríadas de formas lógicas con oraciones afines en una tarea de verificación de reglas contra texto libre.
- Cuántas oraciones afines convienen, y el efecto de que se parezcan a la evidencia. No se han buscado fuentes específicas sobre esto último.
- El efecto de una interrupción según la forma lógica de la regla en curso.
- Magnitudes de dificultad por forma lógica transferibles a esta tarea.

### 10.3 Fuentes que no se pudieron leer

Clark & Chase (1972) y Carpenter & Just (1975), sobre el modelo de verificación de frases; Sherman (1976), sobre negaciones múltiples; Kaup, Lüdtke & Zwaan (2006); Sweller (1994) y Sweller, van Merriënboer & Paas (1998); Wood (1986); Payne, Bettman & Johnson (1993). La lista completa está en la sección 11 del informe de investigación.

### 10.4 Lista de referencias

El apéndice BibTeX con las 88 entradas, listo para `research_method.bib`, está en la sección 13 de `docs/research/2026-11-12-forma-logica-de-las-reglas-y-dificultad.md`. A continuación, la lista completa.


Estado: [V] resumen o texto verificado; [B] solo datos bibliográficos verificados.

- Adamczyk, P. D., & Bailey, B. P. (2004). If not now, when? The effects of interruption at different moments within task execution. *Proceedings of CHI 2004*, 271–278. https://doi.org/10.1145/985692.985727 [V]
- Altmann, E. M., & Trafton, J. G. (2002). Memory for goals: An activation-based model. *Cognitive Science, 26*(1), 39–83. https://doi.org/10.1207/s15516709cog2601_2 [V] (ya en el `.bib` como `altmann2002memory`)
- Altmann, E. M., & Trafton, J. G. (2007). Timecourse of recovery from task interruption: Data and a model. *Psychonomic Bulletin & Review, 14*(6), 1079–1084. https://doi.org/10.3758/BF03193094 [V]
- Altmann, E. M., Trafton, J. G., & Hambrick, D. Z. (2014). Momentary interruptions can derail the train of thought. *Journal of Experimental Psychology: General, 143*(1), 215–226. https://doi.org/10.1037/a0030986 [V]
- Baayen, R. H., Davidson, D. J., & Bates, D. M. (2008). Mixed-effects modeling with crossed random effects for subjects and items. *Journal of Memory and Language, 59*(4), 390–412. https://doi.org/10.1016/j.jml.2007.12.005 [B]
- Borst, J. P., Taatgen, N. A., & van Rijn, H. (2010). The problem state: A cognitive bottleneck in multitasking. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 36*(2), 363–382. https://doi.org/10.1037/a0018106 [V]
- Borst, J. P., Taatgen, N. A., & van Rijn, H. (2015). What makes interruptions disruptive? A process-model account of the effects of the problem state bottleneck on task interruption and resumption. *Proceedings of CHI 2015*, 2971–2980. https://doi.org/10.1145/2702123.2702156 [V]
- Bott, L., & Noveck, I. A. (2004). Some utterances are underinformative: The onset and time course of scalar inferences. *Journal of Memory and Language, 51*(3), 437–457. https://doi.org/10.1016/j.jml.2004.05.006 [B]
- Bourne, L. E. (1970). Knowing and using concepts. *Psychological Review, 77*(6), 546–556. https://doi.org/10.1037/h0030000 [B]
- Braine, M. D. S., & Rumain, B. (1981). Development of comprehension of "or": Evidence for a sequence of competencies. *Journal of Experimental Child Psychology, 31*(1), 46–70. https://doi.org/10.1016/0022-0965(81)90003-5 [B]
- Brooks, J. L. (2012). Counterbalancing for serial order carryover effects in experimental condition orders. *Psychological Methods, 17*(4), 600–614. https://doi.org/10.1037/a0029310 [V]
- Cades, D. M., Boehm-Davis, D. A., Trafton, J. G., & Monk, C. A. (2007). Does the difficulty of an interruption affect our ability to resume? *Proceedings of the Human Factors and Ergonomics Society Annual Meeting, 51*(4), 234–238. https://doi.org/10.1177/154193120705100419 [V]
- Cades, D. M., Boehm-Davis, D. A., Trafton, J. G., & Monk, C. A. (2011). Mitigating disruptive effects of interruptions through training: What needs to be practiced? *Journal of Experimental Psychology: Applied, 17*(2), 97–109. https://doi.org/10.1037/a0023497 [V]
- Campbell, D. J. (1988). Task complexity: A review and analysis. *Academy of Management Review, 13*(1), 40–52. https://doi.org/10.5465/amr.1988.4306775 [V]
- Carpenter, P. A., & Just, M. A. (1975). Sentence comprehension: A psycholinguistic processing model of verification. *Psychological Review, 82*(1), 45–73. https://doi.org/10.1037/h0076248 [B]
- Cherubini, P., Rusconi, P., Russo, S., & Crippa, F. (2013). Missing the dog that failed to bark in the nighttime: On the overestimation of occurrences over non-occurrences in hypothesis testing. *Psychological Research, 77*(3), 348–370. https://doi.org/10.1007/s00426-012-0430-3 [V]
- Chevallier, C., Noveck, I. A., Nazir, T., Bott, L., Lanzetti, V., & Sperber, D. (2008). Making disjunctions exclusive. *Quarterly Journal of Experimental Psychology, 61*(11), 1741–1760. https://doi.org/10.1080/17470210701712960 [V]
- Clark, H. H. (1973). The language-as-fixed-effect fallacy: A critique of language statistics in psychological research. *Journal of Verbal Learning and Verbal Behavior, 12*(4), 335–359. https://doi.org/10.1016/S0022-5371(73)80014-3 [B]
- Clark, H. H., & Chase, W. G. (1972). On the process of comparing sentences against pictures. *Cognitive Psychology, 3*(3), 472–517. https://doi.org/10.1016/0010-0285(72)90019-9 [B]
- Cowan, N. (2001). The magical number 4 in short-term memory: A reconsideration of mental storage capacity. *Behavioral and Brain Sciences, 24*(1), 87–114. https://doi.org/10.1017/S0140525X01003922 [V]
- Cowan, N. (2010). The magical mystery four: How is working memory capacity limited, and why? *Current Directions in Psychological Science, 19*(1), 51–57. https://doi.org/10.1177/0963721409359277 [V]
- Cummins, C., & Katsos, N. (2010). Comparative and superlative quantifiers: Pragmatic effects of comparison type. *Journal of Semantics, 27*(3), 271–305. https://doi.org/10.1093/jos/ffq006 [V]
- Dale, R., & Duran, N. D. (2011). The cognitive dynamics of negated sentence verification. *Cognitive Science, 35*(5), 983–996. https://doi.org/10.1111/j.1551-6709.2010.01164.x [V]
- Deschamps, I., Agmon, G., Loewenstein, Y., & Grodzinsky, Y. (2015). The processing of polar quantifiers, and numerosity perception. *Cognition, 143*, 115–128. https://doi.org/10.1016/j.cognition.2015.06.006 [V]
- Evans, J. St. B. T., & Newstead, S. E. (1980). A study of disjunctive reasoning. *Psychological Research, 41*(4), 373–388. https://doi.org/10.1007/BF00308881 [B]
- Fazio, R. H., Sherman, S. J., & Herr, P. M. (1982). The feature-positive effect in the self-perception process: Does not doing matter as much as doing? *Journal of Personality and Social Psychology, 42*(3), 404–411. https://doi.org/10.1037/0022-3514.42.3.404 [B]
- Feldman, J. (2000). Minimization of Boolean complexity in human concept learning. *Nature, 407*(6804), 630–633. https://doi.org/10.1038/35036586 [V]
- Geurts, B., & van der Slik, F. (2005). Monotonicity and processing load. *Journal of Semantics, 22*(1), 97–117. https://doi.org/10.1093/jos/ffh018 [V]
- Geurts, B., Katsos, N., Cummins, C., Moons, J., & Noordman, L. (2010). Scalar quantifiers: Logic, acquisition, and processing. *Language and Cognitive Processes, 25*(1), 130–148. https://doi.org/10.1080/01690960902955010 [V]
- Gillie, T., & Broadbent, D. (1989). What makes interruptions disruptive? A study of length, similarity, and complexity. *Psychological Research, 50*(4), 243–250. https://doi.org/10.1007/BF00309260 [B]
- Halford, G. S., Wilson, W. H., & Phillips, S. (1998). Processing capacity defined by relational complexity: Implications for comparative, developmental, and cognitive psychology. *Behavioral and Brain Sciences, 21*(6), 803–831. https://doi.org/10.1017/S0140525X98001769 [V]
- Hart, S. G., & Staveland, L. E. (1988). Development of NASA-TLX (Task Load Index): Results of empirical and theoretical research. In P. A. Hancock & N. Meshkati (Eds.), *Human Mental Workload* (pp. 139–183). North-Holland. https://doi.org/10.1016/S0166-4115(08)62386-9 [B] (ya en el `.bib` como `hart1988nasa`)
- Hauser, D. J., Ellsworth, P. C., & Gonzalez, R. (2018). Are manipulation checks necessary? *Frontiers in Psychology, 9*, 998. https://doi.org/10.3389/fpsyg.2018.00998 [V]
- Haygood, R. C., & Bourne, L. E. (1965). Attribute- and rule-learning aspects of conceptual behavior. *Psychological Review, 72*(3), 175–195. https://doi.org/10.1037/h0021802 [B]
- Hearst, E. (1991). Psychology and nothing. *American Scientist, 79*(5), 432–443. [B]
- Hodgetts, H. M., & Jones, D. M. (2006). Interruption of the Tower of London task: Support for a goal-activation approach. *Journal of Experimental Psychology: General, 135*(1), 103–115. https://doi.org/10.1037/0096-3445.135.1.103 [V]
- Iqbal, S. T., & Bailey, B. P. (2005). Investigating the effectiveness of mental workload as a predictor of opportune moments for interruption. *CHI '05 Extended Abstracts*, 1489–1492. https://doi.org/10.1145/1056808.1056948 [V]
- Jenkins, H. M., & Sainsbury, R. S. (1969). The development of stimulus control through differential reinforcement. In N. J. Mackintosh & W. K. Honig (Eds.), *Fundamental Issues in Associative Learning* (pp. 123–161). Dalhousie University Press. [B]
- Jenkins, H. M., & Sainsbury, R. S. (1970). Discrimination learning with the distinctive feature on positive or negative trials. In D. Mostofsky (Ed.), *Attention: Contemporary Theory and Analysis* (pp. 239–273). Appleton-Century-Crofts. [B]
- Johnson-Laird, P. N. (2001). Mental models and deduction. *Trends in Cognitive Sciences, 5*(10), 434–442. https://doi.org/10.1016/S1364-6613(00)01751-4 [V]
- Johnson-Laird, P. N. (2006). *How We Reason*. Oxford University Press. [B]
- Johnson-Laird, P. N. (2010). Mental models and human reasoning. *Proceedings of the National Academy of Sciences, 107*(43), 18243–18250. https://doi.org/10.1073/pnas.1012933107 [V]
- Johnson-Laird, P. N., Byrne, R. M. J., & Schaeken, W. (1992). Propositional reasoning by model. *Psychological Review, 99*(3), 418–439. https://doi.org/10.1037/0033-295X.99.3.418 [V]
- Judd, C. M., Westfall, J., & Kenny, D. A. (2012). Treating stimuli as a random factor in social psychology: A new and comprehensive solution to a pervasive but largely ignored problem. *Journal of Personality and Social Psychology, 103*(1), 54–69. https://doi.org/10.1037/a0028347 [V]
- Just, M. A., & Carpenter, P. A. (1971). Comprehension of negation with quantification. *Journal of Verbal Learning and Verbal Behavior, 10*(3), 244–253. https://doi.org/10.1016/S0022-5371(71)80051-8 [B]
- Kardes, F. R., Posavac, S. S., Silvera, D., Cronley, M. L., Sanbonmatsu, D. M., Schertzer, S., Miller, F., Herr, P., & Chandrashekaran, M. (2006). Debiasing omission neglect. *Journal of Business Research, 59*(6), 786–792. https://doi.org/10.1016/j.jbusres.2006.01.016 [B]
- Kaup, B., Lüdtke, J., & Zwaan, R. A. (2006). Processing negated sentences with contradictory predicates: Is a door that is not open mentally closed? *Journal of Pragmatics, 38*(7), 1033–1050. https://doi.org/10.1016/j.pragma.2005.09.012 [B]
- Li, S. Y. W., Blandford, A., Cairns, P., & Young, R. M. (2008). The effect of interruptions on postcompletion and other procedural errors: An account based on the activation-based goal memory model. *Journal of Experimental Psychology: Applied, 14*(4), 314–328. https://doi.org/10.1037/a0014397 [V]
- Liu, P., & Li, Z. (2012). Task complexity: A review and conceptualization framework. *International Journal of Industrial Ergonomics, 42*(6), 553–568. https://doi.org/10.1016/j.ergon.2012.09.001 [B]
- Miller, G. A. (1956). The magical number seven, plus or minus two: Some limits on our capacity for processing information. *Psychological Review, 63*(2), 81–97. https://doi.org/10.1037/h0043158 [V]
- Monk, C. A., Boehm-Davis, D. A., & Trafton, J. G. (2004). Recovering from interruptions: Implications for driver distraction research. *Human Factors, 46*(4), 650–663. https://doi.org/10.1518/hfes.46.4.650.56816 [V]
- Monk, C. A., Trafton, J. G., & Boehm-Davis, D. A. (2008). The effect of interruption duration and demand on resuming suspended goals. *Journal of Experimental Psychology: Applied, 14*(4), 299–313. https://doi.org/10.1037/a0014402 [V]
- Neisser, U., & Weene, P. (1962). Hierarchies in concept attainment. *Journal of Experimental Psychology, 64*(6), 640–645. https://doi.org/10.1037/h0042549 [B]
- Newman, J. P., Wolff, W. T., & Hearst, E. (1980). The feature-positive effect in adult human subjects. *Journal of Experimental Psychology: Human Learning and Memory, 6*(5), 630–650. https://doi.org/10.1037/0278-7393.6.5.630 [V]
- Newstead, S. E., Griggs, R. A., & Chrostowski, J. J. (1984). Reasoning with realistic disjunctives. *Quarterly Journal of Experimental Psychology, 36A*(4), 611–627. https://doi.org/10.1080/14640748408402182 [V]
- Nieuwland, M. S., & Kuperberg, G. R. (2008). When the truth is not too hard to handle: An event-related potential study on the pragmatics of negation. *Psychological Science, 19*(12), 1213–1218. https://doi.org/10.1111/j.1467-9280.2008.02226.x [V]
- Nosofsky, R. M., Gluck, M. A., Palmeri, T. J., McKinley, S. C., & Glauthier, P. (1994). Comparing models of rule-based classification learning: A replication and extension of Shepard, Hovland, and Jenkins (1961). *Memory & Cognition, 22*(3), 352–369. https://doi.org/10.3758/BF03200862 [V]
- Noveck, I. A. (2001). When children are more logical than adults: Experimental investigations of scalar implicature. *Cognition, 78*(2), 165–188. https://doi.org/10.1016/S0010-0277(00)00114-1 [V]
- Paas, F. G. W. C. (1992). Training strategies for attaining transfer of problem-solving skill in statistics: A cognitive-load approach. *Journal of Educational Psychology, 84*(4), 429–434. https://doi.org/10.1037/0022-0663.84.4.429 [V] (ya en el `.bib` como `paas1992training`)
- Paas, F., Tuovinen, J. E., Tabbers, H., & Van Gerven, P. W. M. (2003). Cognitive load measurement as a means to advance cognitive load theory. *Educational Psychologist, 38*(1), 63–71. https://doi.org/10.1207/S15326985EP3801_8 [V]
- Panko, R. R. (1999). Applying code inspection to spreadsheet testing. *Journal of Management Information Systems, 16*(2), 159–176. https://doi.org/10.1080/07421222.1999.11518250 [V]
- Panko, R. R. (2016). What we don't know about spreadsheet errors today: The facts, why we don't believe them, and what we need to do. *Proceedings of the EuSpRIG 2015 Conference*; arXiv:1602.02601. https://doi.org/10.48550/arXiv.1602.02601 [V, texto]
- Paris, S. G. (1973). Comprehension of language connectives and propositional logical relationships. *Journal of Experimental Child Psychology, 16*(2), 278–291. https://doi.org/10.1016/0022-0965(73)90167-7 [B]
- Payne, J. W. (1976). Task complexity and contingent processing in decision making: An information search and protocol analysis. *Organizational Behavior and Human Performance, 16*(2), 366–387. https://doi.org/10.1016/0030-5073(76)90022-2 [B]
- Payne, J. W., Bettman, J. R., & Johnson, E. J. (1993). *The Adaptive Decision Maker*. Cambridge University Press. [B]
- Pollatsek, A., & Well, A. D. (1995). On the use of counterbalanced designs in cognitive research: A suggestion for a better and more powerful analysis. *Journal of Experimental Psychology: Learning, Memory, and Cognition, 21*(3), 785–794. https://doi.org/10.1037/0278-7393.21.3.785 [V]
- Raaijmakers, J. G. W., Schrijnemakers, J. M. C., & Gremmen, F. (1999). How to deal with "the language-as-fixed-effect fallacy": Common misconceptions and alternative solutions. *Journal of Memory and Language, 41*(3), 416–426. https://doi.org/10.1006/jmla.1999.2650 [B]
- Rassin, E. (2014). Reducing the feature positive effect by alerting people to its existence. *Learning & Behavior, 42*(4), 313–317. https://doi.org/10.3758/s13420-014-0148-8 [V]
- Roberge, J. J. (1976). Reasoning with exclusive disjunction arguments. *Quarterly Journal of Experimental Psychology, 28*(3), 419–427. https://doi.org/10.1080/14640747608400569 [V]
- Sanbonmatsu, D. M., Kardes, F. R., & Herr, P. M. (1992). The role of prior knowledge and missing information in multiattribute evaluation. *Organizational Behavior and Human Decision Processes, 51*(1), 76–91. https://doi.org/10.1016/0749-5978(92)90005-R [B]
- Sanbonmatsu, D. M., Kardes, F. R., Houghton, D. C., Ho, E. A., & Posavac, S. S. (2003). Overestimating the importance of the given information in multiattribute consumer judgment. *Journal of Consumer Psychology, 13*(3), 289–300. https://doi.org/10.1207/S15327663JCP1303_10 [V]
- Schroyens, W., Schaeken, W., & d'Ydewalle, G. (2001). The processing of negations in conditional reasoning: A meta-analytic case study in mental model and/or mental logic theory. *Thinking & Reasoning, 7*(2), 121–172. https://doi.org/10.1080/13546780042000091 [V]
- Shepard, R. N., Hovland, C. I., & Jenkins, H. M. (1961). Learning and memorization of classifications. *Psychological Monographs, 75*(13), 1–42. https://doi.org/10.1037/h0093825 [V, parcial]
- Sherman, M. A. (1976). Adjectival negation and the comprehension of multiply negated sentences. *Journal of Verbal Learning and Verbal Behavior, 15*(2), 143–157. https://doi.org/10.1016/0022-5371(76)90015-3 [B]
- Spector, B. (2014). Global positive polarity items and obligatory exhaustivity. *Semantics and Pragmatics, 7*, article 11. https://doi.org/10.3765/sp.7.11 [V]
- Speier, C., Valacich, J. S., & Vessey, I. (1999). The influence of task interruption on individual decision making: An information overload perspective. *Decision Sciences, 30*(2), 337–360. https://doi.org/10.1111/j.1540-5915.1999.tb01613.x [V]
- Speier, C., Vessey, I., & Valacich, J. S. (2003). The effects of interruptions, task complexity, and information presentation on computer-supported decision-making performance. *Decision Sciences, 34*(4), 771–797. https://doi.org/10.1111/j.1540-5414.2003.02292.x [V]
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science, 12*(2), 257–285. https://doi.org/10.1207/s15516709cog1202_4 [V]
- Sweller, J. (1994). Cognitive load theory, learning difficulty, and instructional design. *Learning and Instruction, 4*(4), 295–312. https://doi.org/10.1016/0959-4752(94)90003-5 [B]
- Sweller, J. (2010). Element interactivity and intrinsic, extraneous, and germane cognitive load. *Educational Psychology Review, 22*(2), 123–138. https://doi.org/10.1007/s10648-010-9128-5 [V, resumen parcial vía ERIC EJ883815]
- Sweller, J., van Merriënboer, J. J. G., & Paas, F. G. W. C. (1998). Cognitive architecture and instructional design. *Educational Psychology Review, 10*(3), 251–296. https://doi.org/10.1023/A:1022193728205 [B]
- Sweller, J., van Merriënboer, J. J. G., & Paas, F. (2019). Cognitive architecture and instructional design: 20 years later. *Educational Psychology Review, 31*(2), 261–292. https://doi.org/10.1007/s10648-019-09465-5 [V]
- Tian, Y., Breheny, R., & Ferguson, H. J. (2010). Why we simulate negated information: A dynamic pragmatic account. *Quarterly Journal of Experimental Psychology, 63*(12), 2305–2312. https://doi.org/10.1080/17470218.2010.525712 [V]
- Tieu, L., Yatsushiro, K., Cremers, A., Romoli, J., Sauerland, U., & Chemla, E. (2017). On the role of alternatives in the acquisition of simple and complex disjunctions in French and Japanese. *Journal of Semantics, 34*(1), 127–152. https://doi.org/10.1093/jos/ffw010 [V]
- Trafton, J. G., Altmann, E. M., Brock, D. P., & Mintz, F. E. (2003). Preparing to resume an interrupted task: Effects of prospective goal encoding and retrospective rehearsal. *International Journal of Human-Computer Studies, 58*(5), 583–603. https://doi.org/10.1016/S1071-5819(03)00023-5 [B]
- Treisman, A., & Souther, J. (1985). Search asymmetry: A diagnostic for preattentive processing of separable features. *Journal of Experimental Psychology: General, 114*(3), 285–310. https://doi.org/10.1037/0096-3445.114.3.285 [V]
- Wason, P. C. (1959). The processing of positive and negative information. *Quarterly Journal of Experimental Psychology, 11*(2), 92–107. https://doi.org/10.1080/17470215908416296 [V]
- Wason, P. C. (1961). Response to affirmative and negative binary statements. *British Journal of Psychology, 52*(2), 133–142. https://doi.org/10.1111/j.2044-8295.1961.tb00775.x [V]
- Wason, P. C. (1965). The contexts of plausible denial. *Journal of Verbal Learning and Verbal Behavior, 4*(1), 7–11. https://doi.org/10.1016/S0022-5371(65)80060-3 [B]
- Westfall, J., Kenny, D. A., & Judd, C. M. (2014). Statistical power and optimal design in experiments in which samples of participants respond to samples of stimuli. *Journal of Experimental Psychology: General, 143*(5), 2020–2045. https://doi.org/10.1037/xge0000014 [V]
- Wood, R. E. (1986). Task complexity: Definition of the construct. *Organizational Behavior and Human Decision Processes, 37*(1), 60–82. https://doi.org/10.1016/0749-5978(86)90044-0 [B]


- Mark, G., Gudith, D., & Klocke, U. (2008). The cost of interrupted work: more speed and stress. *Proceedings of CHI 2008*, 107–110. https://doi.org/10.1145/1357054.1357072
- McCrudden, M. T., & Schraw, G. (2007). Relevance and goal-focusing in text processing. *Educational Psychology Review*, 19(2), 113–139. https://doi.org/10.1007/s10648-006-9010-7
- Payne, J. W., Bettman, J. R., & Johnson, E. J. (1988). Adaptive strategy selection in decision making. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 14(3), 534–552. https://doi.org/10.1037/0278-7393.14.3.534
- Rey, G. D. (2012). A review of research and a meta-analysis of the seductive detail effect. *Educational Research Review*, 7(3), 216–237. https://doi.org/10.1016/j.edurev.2012.05.003
- Sundararajan, N., & Adesope, O. (2020). Keep it coherent: A meta-analysis of the seductive details effect. *Educational Psychology Review*, 32(3), 707–734. https://doi.org/10.1007/s10648-020-09522-4
- Zijlstra, F. R. H., Roe, R. A., Leonova, A. B., & Krediet, I. (1999). Temporal factors in mental work: Effects of interrupted activities. *Journal of Occupational and Organizational Psychology*, 72(2), 163–185. https://doi.org/10.1348/096317999166581
