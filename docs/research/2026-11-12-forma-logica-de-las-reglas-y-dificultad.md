# Forma lógica de las reglas y dificultad: estado de la literatura y auditoría del material

Nota de investigación. Fuentes primarias locales: `arstotzka/prisma/seed/seed_data/dossiers.json` (12 expedientes experimentales, 36 casos), `docs/paper/research_method.tex` (apartados *Case Selection* y *Design*), `docs/adr/0001` y `0002`. `arstotzka/Experiment_Tasks_Design.md` se consultó solo como historia: describe un conjunto de reglas anterior, hoy sustituido. Las dos decisiones de los ADR (mensajes por el Teams real; nombres en clave sin regla) se dan por tomadas.

Convención de verificación de fuentes, usada en todo el texto y en la lista de referencias: **[V]** = el resumen oficial (editor, PubMed, OpenAlex/Crossref) o el texto del artículo se ha leído y respalda lo que se le atribuye; **[B]** = solo se han verificado los datos bibliográficos (DOI, revista, año); lo que se le atribuye procede de descripciones de segunda mano y debe tratarse como no verificado. Las afirmaciones que dependen de una fuente [B] se señalan en el texto y se recogen en la sección 11.

> **Estado a 19 de noviembre de 2026.** Las secciones 1 a 10 auditan el material en inglés del 12 de noviembre y la 14.1, el español del 15. El material vigente está en la sección 14.3 (#60), con el vocabulario de `GLOSSARY.md` (#62): «set» y «oración afín».

## 1. Resumen ejecutivo

1. **Las dos tríadas no están emparejadas en dificultad, y la literatura permite decir por qué.** La negación añade un coste constante a la verificación de frases: en los experimentos de Wason las afirmativas verdaderas se resolvían en ~9 s y las negativas falsas en ~15 s, con la forma (afirmativa/negativa) significativa al 0,001 en todas las tareas (Wason 1959, 1961 [V]). Las disyunciones exigen más modelos mentales que las conjunciones (tres frente a uno para la inclusiva) y «cuantos más modelos, más difícil» (Johnson-Laird 2001, 2010 [V]; Johnson-Laird, Byrne & Schaeken 1992 [V]). Con ese patrón, una tríada con una negación de exclusividad que además contiene un cuantificador decreciente («not … fewer than two») o un morfema negativo («non-digital») no equivale a una tríada cuya negación es una exclusividad simple (SpinOff R6, atómica hasta #59) o una prohibición simple (IntPhD R6).
2. **Los adultos leen «or» como exclusivo con facilidad.** Prefieren la interpretación exclusiva cuando el contexto lo permite (Newstead, Griggs & Chrostowski 1984 [V]), acceden a lecturas exclusivas tanto de «or» como de «either … or» (Tieu et al. 2017 [V]), y cuanto más esfuerzo dedican al enunciado, más exclusiva es la lectura (Chevallier et al. 2008 [V]). «Either … or» (*soit … soit*) dispara inferencias de exhaustividad obligatorias (Spector 2014 [V]). En el material actual, una lectura exclusiva de Prof R5 cambiaría el veredicto del caso APPROVE de 2_D_NI (sección 2.4).
3. **Cuantificadores decrecientes y negaciones múltiples cuestan más.** Los cuantificadores descendentes («fewer than», «at most»), y en particular los construidos sobre cardinales, son más difíciles que los ascendentes (Geurts & van der Slik 2005 [V]); la polaridad («less than half» frente a «more than half») alarga los tiempos y aumenta los errores con significado idéntico (Deschamps et al. 2015 [V]); los superlativos («at least n») son más difíciles de procesar que los comparativos («more than n–1») (Geurts et al. 2010 [V]; Cummins & Katsos 2010 [V]). No se ha encontrado ningún estudio que compare directamente «not fewer than two», «at least two» y «more than one».
4. **La ausencia de información es más difícil de usar que su presencia.** El *feature-positive effect* se reproduce en adultos: las discriminaciones basadas en la presencia de un rasgo se aprenden más fácilmente que las basadas en su ausencia, y a los organismos les cuesta usar la «no ocurrencia» como señal (Newman, Wolff & Hearst 1980 [V]); al evaluar hipótesis se sobreponderan los indicios presentes (Cherubini et al. 2013 [V]); buscar la ausencia de un rasgo es una búsqueda serial, y buscar su presencia, paralela (Treisman & Souther 1985 [V]); los juicios con información incompleta sobrevaloran lo dado (Sanbonmatsu et al. 2003 [V]). **En `dossiers.json` el tipo de incumplimiento está confundido con la forma lógica (las conjunciones fallan por omisión, las negaciones siempre por contradicción) y con la convocatoria (SpinOff concentra 11 de las 18 omisiones).**
5. **Manipular la dificultad con el número de reglas tiene respaldo, pero no es una manipulación pura.** La teoría de la carga cognitiva define la carga intrínseca por la interactividad de elementos, el número de elementos que hay que procesar a la vez (Sweller 2010 [V]; Sweller, van Merriënboer & Paas 2019 [V]; Sweller 1994 [B]); el foco atencional sostiene 3–5 elementos (Cowan 2001, 2010 [V]) y la complejidad relacional tiene un límite blando en una relación cuaternaria (Halford, Wilson & Phillips 1998 [V]); los experimentos de interrupción en toma de decisiones manipularon la complejidad por el número de indicios y encontraron que las interrupciones ayudan en tareas simples y perjudican en las complejas (Speier, Valacich & Vessey 1999 [V]; Speier, Vessey & Valacich 2003 [V]). Pero en este material Difícil también significa notas un 48 % más largas, 2–3 incumplimientos por caso en vez de 1–2, menor proporción de oraciones que no son evidencia y, con el presupuesto fijo de 180 s por expediente, la mitad de tiempo por regla.
6. **Tríada fija por condición = ítems confundidos con la condición.** Es la «language-as-fixed-effect fallacy» (Clark 1973 [B]; Judd, Westfall & Kenny 2012 [V]); la potencia de un diseño cruzado está acotada por la muestra de estímulos (Westfall, Kenny & Judd 2014 [V]); los diseños contrabalanceados deben incluir el factor de contrabalanceo en el análisis (Pollatsek & Well 1995 [V]). Hoy R1–R3 va siempre con E-NI y R4–R6 con E-I: cualquier diferencia de dificultad entre tríadas se suma al efecto simple de Interrupción en Fácil.
7. **Lo que más importa en el momento de la interrupción es el estado del problema**: la disrupción depende de la duración, de la complejidad de la tarea interruptora y del momento, y se explica por los requisitos de *problem state* de ambas tareas (Borst, Taatgen & van Rijn 2010, 2015 [V]; Monk, Trafton & Boehm-Davis 2008 [V]; Hodgetts & Jones 2006 [V]); interrupciones de 2,8–4,4 s duplican o triplican los errores de secuencia (Altmann, Trafton & Hambrick 2014 [V]); interrumpir justo antes de un paso hace que ese paso se omita (Li et al. 2008 [V]). En el material, 3 de los 4 casos interrumpidos son el caso APPROVE del expediente, y la regla pendiente en el momento de la interrupción es aleatoria (panel barajado).
8. **Dos casos de 1_D_NI no aplican la convención de mundo cerrado a R6** (sección 2.2): el caso APPROVE de ese expediente depende de leer una prohibición en mundo abierto.

## 2. Estado actual del material

### 2.1 Forma lógica real de cada regla

Leída la redacción inglesa (`text`) de `dossiers.json`. La columna «Forma declarada» es la de la tabla de reglas del artículo; «Forma real» es la que se desprende de la redacción. La fila de SpinOff R6 recoge la redacción española vigente desde #59. La redacción española vigente de las 18 reglas, reescrita en #60, está en la sección 14.3.

| Convocatoria | Regla | Forma declarada | Forma real | Redacción (EN) y observaciones |
|---|---|---|---|---|
| IntPhD | R1 | ∧ | Conjunción de dos requisitos de presencia («both a start date and an end date»). | Sin ambigüedad. La nota separa las dos fechas en frases distintas y no adyacentes. |
| IntPhD | R2 | ∨ | Disyunción inclusiva de pertenencia a categoría («Computer Science or Engineering»). | Las categorías se solapan (p. ej. *Computer Engineering*), lo que hace casi imposible una lectura XOR en la práctica; el riesgo real es la vaguedad del límite de la categoría, no la exclusividad. |
| IntPhD | R3 | ¬ | Negación de una exclusividad («must not be composed exclusively of … a single country»), equivalente a «al menos dos países». | La nota que la incumple no dice «exclusively»: dice «composed of a team of Spanish researchers». El incumplimiento se infiere por exhaustividad pragmática de la descripción. |
| IntPhD | R4 | ∧ | Conjunción con **negación incrustada** en el segundo miembro («is available at the host … and is not available at the applicant's home university»). | Es la única regla de la tríada R4–R6 de IntPhD declarada sin negación que sí contiene una. En las notas, los dos miembros aparecen a veces en frases separadas («This simulator is not available at my home university»). |
| IntPhD | R5 | ∨ | Disyunción inclusiva con aposición («a publication or a dataset»). | Ningún caso promete las dos cosas a la vez. Dos casos dicen que «a dataset … will be published», lo que roza las dos alternativas, pero describe un solo entregable. |
| IntPhD | R6 | ¬ | Negación simple de un hecho pasado («must not have already co-published»). | Para que la regla se cumpla bajo mundo cerrado, la nota debe negar explícitamente el hecho («I have not previously collaborated on any publication…»): regla negada verificada contra frase negada. |
| Prof | R1 | ∧ | Conjunción de un requisito cualitativo y un umbral numérico («teaching experience and it totals at least 120 hours»). | El umbral exige comparar una cifra. Incumple siempre por omisión de la cifra (la nota da años, no horas). |
| Prof | R2 | ∨ | Disyunción inclusiva de pertenencia a categoría («a PhD in Computer Science or a technical Engineering»). | Mismo comentario que IntPhD R2. Un caso APPROVE declara «PhD in Data Science», que no pertenece literalmente a ninguna de las dos categorías (vaguedad). |
| Prof | R3 | ¬ | Negación de una exclusividad **con segunda negación morfológica** («must not rely exclusively on traditional, non-digital teaching methods»). | Doble negación de facto («not exclusively non-digital» = «al menos algún método digital»). El incumplimiento se infiere de una lista exhaustiva de métodos tradicionales; en un caso la lista incluye «projected slides», que podría leerse como método digital. |
| Prof | R4 | ∧ | Conjunción con restricción temporal («has participated in a research project and that project received external funding within the last 5 years»). | Exige saber el año actual y restar. Dos de los tres incumplimientos son frases negadas explícitas («did not receive external funding», «received no external funding»). |
| Prof | R5 | ∨ | Disyunción inclusiva sobre el tipo de sede con umbral numérico («at least two outputs in an indexed journal or at an indexed conference»). | Ámbito ambiguo: ¿«al menos dos (en revista o en congreso)» o «al menos dos en revista, o al menos dos en congreso»? Tres casos tienen las dos clases de publicaciones (véase 2.4). Las notas hablan de «international conferences», no de «indexed conferences». |
| Prof | R6 | ¬ | Negación de una exclusividad («must not be limited exclusively to the academic environment»). | Incumple por afirmación explícita del estado prohibido («My entire professional career has taken place within the university environment»). |
| SpinOff | R1 | ∧ | Conjunción de dos requisitos de presencia («both a description of the minimum viable product and a business plan»). | Incumple siempre por omisión del plan de negocio. |
| SpinOff | R2 | ∨ | Disyunción **inclusiva explícita** («at least one form of … : a patent or a software registration»). | «At least one» fuerza la lectura inclusiva. Las notas no usan la expresión «software registration»: dicen «registered with the Intellectual Property Registry», lo que exige una correspondencia. |
| SpinOff | R3 | ¬ | Negación de un cuantificador decreciente («must not submit … with fewer than two»), equivalente a «al menos dos». | Doble elemento negativo (negación + «fewer than»). Incumple siempre por una cifra explícita («one external partner»). |
| SpinOff | R4 | ∧ | Conjunción de dos requisitos de presencia («identifies at least one competitor and describes a differentiating advantage»). | Incumple siempre por omisión de la ventaja diferencial. |
| SpinOff | R5 | ∨ | Disyunción con «either … or» («either in terms of annual revenue or number of potential clients»). | Es la redacción más propensa a la lectura exclusiva; hoy es inocua porque ningún caso cuantifica las dos magnitudes. Un caso la incumple con una frase negada explícita («No quantitative estimate … has been carried out»). |
| SpinOff | R6 | ¬ | Negación de una exclusividad, limitada al personal investigador («El personal investigador del plan de contratación no debe estar compuesto exclusivamente por perfiles sénior (nivel postdoctoral o superior)»). Hasta #59 era un requisito atómico («at least one junior profile (predoctoral level or below)»), la única regla del material sin forma de tríada. | Exige saber que un doctorando no es sénior y que un investigador postdoctoral, un catedrático o un director científico sí. Los puestos que no son de investigación (gestor de proyectos, de transferencia, comercial, técnico, desarrollador) no cuentan, así que ninguno cambia el veredicto. Incumple por lista exhaustiva de personal investigador sénior, como antes; los veredictos de los 9 casos no cambian. |

### 2.2 Los 36 casos: incumplimiento por contradicción o por omisión

Estado del material el 12 de noviembre de 2026, leído en inglés. Los cinco casos de Prof que #60 cambia para emparejar el caso interrumpido están en la sección 14.3.

Criterio aplicado al leer la nota inglesa (`value`):

- **CONTRADICCIÓN**: la nota trata el asunto que regula la regla y su contenido es incompatible con ella. Subtipos: *explícita* (la nota afirma el estado prohibido o niega el exigido: «I do not commit to any concrete deliverable»), *numérica* (una cifra por debajo del umbral: «one external partner»), *categorial* (la nota da el dato y no pertenece a la categoría exigida: tesis sobre poesía trovadoresca frente a «Computer Science or Engineering») y *pragmática* (la nota describe el asunto con una lista que se lee como exhaustiva y no contiene lo exigido: «a team of Spanish researchers», «methodology based on textbooks, … blackboard …», «hiring plan envisages three postdoctoral researchers and one scientific director»).
- **OMISIÓN**: la nota no da la información que la regla exige; la regla falla solo por la convención de mundo cerrado. Subtipos: *total* (la nota no toca el asunto: ninguna mención a propiedad industrial) y *parcial* (la nota toca el asunto pero omite uno de los componentes que la regla exige: menciona el recurso del centro de destino pero no dice si existe en la universidad de origen; da años de docencia pero no horas).

| Expediente | Caso | Veredicto | Reglas incumplidas → tipo | Observaciones |
|---|---|---|---|---|
| 1_E_NI | 1.1 | REJECT | R2 (∨) → CONTR. categorial (tesis de historia medieval) | — |
| 1_E_NI | 1.2 | REJECT | R1 (∧) → OMISIÓN parcial (falta la fecha de fin); R3 (¬) → CONTR. pragmática («a team of Spanish researchers») | La nota incluye un distractor numérico («budget 5,400 EUR») heredado del diseño anterior. |
| 1_E_NI | 1.3 | APPROVE | — | — |
| 1_D_NI | 1.1 | REJECT | R2 (∨) → CONTR. categorial; R3 (¬) → CONTR. pragmática («a team of Italian researchers») | **Inconsistencia con el mundo cerrado**: R6 está activa y la nota no dice nada sobre publicaciones previas con el grupo; bajo la convención debería fallar y no figura en `failedRules`. |
| 1_D_NI | 1.2 | REJECT | R4 (∧¬) → OMISIÓN parcial (no dice si el clúster existe en origen); R5 (∨) → CONTR. explícita («I do not commit to any concrete deliverable»); R6 (¬) → CONTR. explícita (coautoría en NeurIPS 2025) | — |
| 1_D_NI | 1.3 | APPROVE | — | **Inconsistencia con el mundo cerrado**: R6 activa y sin frase de «no he publicado con el grupo». El APPROVE de este expediente depende de leer R6 en mundo abierto. |
| 1_E_I | 1.1 | REJECT | R4 (∧¬) → OMISIÓN parcial; R6 (¬) → CONTR. explícita (artículo en *Bioinformatics* con el IP del grupo) | — |
| 1_E_I | 1.2 | APPROVE | — | Caso interrumpido en los bloques I (caso 2 de IntPhD). R6 se cumple con frase negada («I have not previously collaborated…»). |
| 1_E_I | 1.3 | REJECT | R5 (∨) → CONTR. explícita («I do not commit to producing any concrete deliverable») | — |
| 1_D_I | 1.1 | APPROVE | — | Los dos miembros de R4 van en frases separadas y no adyacentes. |
| 1_D_I | 1.2 | REJECT | R4 (∧¬) → OMISIÓN parcial; R5 (∨) → CONTR. explícita; R6 (¬) → CONTR. explícita (ICRA 2025) | Caso interrumpido en los bloques I. |
| 1_D_I | 1.3 | REJECT | R2 (∨) → CONTR. categorial (poesía trovadoresca); R3 (¬) → CONTR. pragmática («a team of French researchers») | — |
| 2_E_NI | 2.1 | REJECT | R2 (∨) → CONTR. categorial («doctorate focused on … amphibian biodiversity») | La nota no dice «PhD in»; dice «my doctorate focused on». |
| 2_E_NI | 2.2 | REJECT | R1 (∧) → OMISIÓN parcial (tres cursos, sin horas); R3 (¬) → CONTR. pragmática (libros de texto, pizarra, lecturas) | — |
| 2_E_NI | 2.3 | APPROVE | — | «PhD in Computer Engineering» pertenece a las dos categorías de R2. |
| 2_D_NI | 2.1 | REJECT | R4 (∧) → OMISIÓN parcial («European project SmartDev», sin financiación ni fecha); R5 (∨) → CONTR. numérica («one publication»); R6 (¬) → CONTR. explícita («entire professional career … within the university») | «European project» puede sugerir pragmáticamente financiación externa; bajo mundo cerrado falla igualmente por falta de fecha. |
| 2_D_NI | 2.2 | REJECT | R2 (∨) → CONTR. categorial (discurso político en la prensa del XIX); R3 (¬) → CONTR. pragmática (pizarra, apuntes, comentario de texto) | R5 se cumple con publicaciones de los dos tipos (3 revistas + 2 congresos): véase 2.4. |
| 2_D_NI | 2.3 | APPROVE | — | R5 con los dos tipos (4 revistas + 3 congresos): **riesgo XOR sobre el veredicto** (2.4). |
| 2_E_I | 2.1 | REJECT | R4 (∧) → CONTR. explícita («did not receive external funding»); R5 (∨) → CONTR. numérica («one publication») | — |
| 2_E_I | 2.2 | APPROVE | — | Caso interrumpido en los bloques I (caso 2 de Prof). R4 exige calcular que 2022 está dentro de los últimos 5 años. |
| 2_E_I | 2.3 | REJECT | R6 (¬) → CONTR. explícita («developed entirely within the university environment») | R5 con los dos tipos (5 revistas + 3 congresos): riesgo XOR a nivel de regla. |
| 2_D_I | 2.1 | REJECT | R2 (∨) → CONTR. categorial (morfosintaxis del español medieval); R4 (∧) → CONTR. explícita («received no external funding»); R5 (∨) → CONTR. numérica | La mención a «digitised corpora» y a cursos de «computational linguistics» puede tentar una lectura informática de R2. |
| 2_D_I | 2.2 | APPROVE | — | Caso interrumpido en los bloques I. «PhD in Data Science»: no es literalmente ni *Computer Science* ni *technical Engineering* (vaguedad de R2). |
| 2_D_I | 2.3 | REJECT | R1 (∧) → OMISIÓN parcial («several years», sin horas); R3 (¬) → CONTR. pragmática **ambigua** (manuales, ejercicios en papel, «supported by projected slides»); R6 (¬) → CONTR. explícita | Las diapositivas proyectadas pueden contar como método digital; un participante que lo lea así marcaría R3 como cumplida. |
| 3_E_NI | 3.1 | REJECT | R1 (∧) → OMISIÓN parcial (MVP sí, plan de negocio no) | — |
| 3_E_NI | 3.2 | REJECT | R2 (∨) → OMISIÓN total (ninguna mención a propiedad industrial); R3 (¬<) → CONTR. numérica («one external partner») | — |
| 3_E_NI | 3.3 | APPROVE | — | R2 se cumple con «firmware source code … registered with the Intellectual Property Registry», que hay que mapear a «software registration». |
| 3_D_NI | 3.1 | REJECT | R1 (∧) → OMISIÓN parcial (sin plan de negocio); R3 (¬<) → CONTR. numérica; R4 (∧) → OMISIÓN parcial (competidor sí, ventaja no) | — |
| 3_D_NI | 3.2 | APPROVE | — | — |
| 3_D_NI | 3.3 | REJECT | R2 (∨) → OMISIÓN total; R5 (∨) → OMISIÓN total; R6 (¬; atómica hasta #59) → CONTR. pragmática (dos postdoctorales y un gestor) | Único caso con dos omisiones totales. |
| 3_E_I | 3.1 | REJECT | R4 (∧) → OMISIÓN parcial (competidor sin ventaja); R6 (¬; atómica hasta #59) → CONTR. pragmática (tres postdoctorales y un catedrático) | Distractor numérico («approved initial budget … 180,000 EUR»). |
| 3_E_I | 3.2 | APPROVE | — | — |
| 3_E_I | 3.3 | REJECT | R5 (∨) → CONTR. explícita («No quantitative estimate of the target market has been carried out») | — |
| 3_D_I | 3.1 | REJECT | R2 (∨) → OMISIÓN total; R4 (∧) → OMISIÓN parcial; R6 (¬; atómica hasta #59) → CONTR. pragmática | «800 units per year as potential clients» cumple R5 con una magnitud híbrida. |
| 3_D_I | 3.2 | APPROVE | — | — |
| 3_D_I | 3.3 | REJECT | R1 (∧) → OMISIÓN parcial; R3 (¬<) → CONTR. numérica; R5 (∨) → OMISIÓN total | — |

Comprobaciones mecánicas (script sobre `dossiers.json`): 51 incumplimientos en 24 casos REJECT; cada expediente tiene un APPROVE; cada regla de cada convocatoria se incumple tres veces, salvo IntPhD R1 (una vez) y Prof R1 (dos veces); posición del APPROVE: 1.ª ×1, 2.ª ×6, 3.ª ×5. Todas las notas contienen exactamente dos frases que no son evidencia (cantina, biblioteca, edificio…), de modo que su proporción es mayor en Fácil (2 de 5–6 frases) que en Difícil (2 de 8–10). La razón entre reglas incumplidas y reglas juzgadas es parecida en todas las condiciones (E_NI 9/27, E_I 9/27, D_NI 16/54, D_I 17/54), así que la tasa base de «señales» en términos de la teoría de detección de señales del artículo no cambia con la dificultad.

### 2.3 Resumen por condición y por tríada

Número de incumplimientos por forma lógica y por tipo (OMIS = omisión, CONTR = contradicción). Los recuentos por set tras #60 están en la sección 14.3.

| Condición | Reglas | Casos | Palabras/nota (media, mín–máx) | Frases/nota | ∧ | ∨ | ¬ | Total | OMIS | CONTR |
|---|---|---|---|---|---|---|---|---|---|---|
| E_NI | R1–R3 | 9 | 74,2 (56–88) | 5,6 | 3 | 3 | 3 | 9 | 4 | 5 |
| E_I | R4–R6 | 9 | 84,9 (69–105) | 6,1 | 3 | 3 | 3 | 9 | 2 | 7 |
| D_NI | R1–R6 | 9 | 117,4 (92–140) | 8,3 | 4 | 6 | 6 | 16 | 6 | 10 |
| D_I | R1–R6 | 9 | 117,8 (95–136) | 8,7 | 5 | 6 | 6 | 17 | 6 | 11 |

Fácil: media 79,6 palabras; Difícil: 117,6 (coincide con el artículo: 80 y 118). Dentro de Fácil, las notas de E_I son unas 11 palabras más largas que las de E_NI.

Cruce forma lógica × tipo de incumplimiento, sumando las cuatro condiciones (51 incumplimientos):

| Forma | OMIS | CONTR | Lectura |
|---|---|---|---|
| Conjunción (∧, incluida ∧¬) | 13 | 2 | Las conjunciones fallan casi siempre por **omisión parcial** de un miembro. Las dos contradicciones son las frases negadas de Prof R4. |
| Disyunción (∨) | 5 | 13 | Las disyunciones fallan de las dos maneras: contradicción categorial o numérica, frase negada explícita, u omisión total (solo en SpinOff R2 y R5). |
| Negación (¬ simple, ¬ exclusividad, ¬ comparativo) | 0 | 18 | Las negaciones **nunca** fallan por omisión: siempre hay una frase que afirma el estado prohibido o una lista exhaustiva. Incluye los 3 incumplimientos de SpinOff R6, que era atómica hasta #59 (lista exhaustiva de personal investigador sénior). |

Por tríada (sumando las condiciones en que se usa cada una):

| Tríada | ∧ OMIS | ∧ CONTR | ∨ OMIS | ∨ CONTR | ¬ OMIS | ¬ CONTR | Total OMIS | Total CONTR |
|---|---|---|---|---|---|---|---|---|
| R1–R3 (E_NI, D_NI, D_I) | 6 | 0 | 3 | 6 | 0 | 9 | 9 | 15 |
| R4–R6 (E_I, D_NI, D_I) | 7 | 2 | 2 | 7 | 0 | 9 | 9 | 18 |

Por convocatoria: IntPhD 4 omisiones / 12 contradicciones; Prof 3 / 14; SpinOff 11 / 7. Las omisiones se concentran en SpinOff (plan de negocio, propiedad industrial, ventaja diferencial, cuantificación de mercado).

Desequilibrios que se desprenden de las tablas:

1. **El tipo de incumplimiento está confundido con la forma lógica**: ∧ ≈ omisión, ¬ ≈ contradicción. Cualquier efecto de la forma lógica sobre la precisión será inseparable del efecto omisión/contradicción.
2. **El tipo de incumplimiento está confundido con la convocatoria**: SpinOff concentra 11 de las 18 omisiones.
3. **Las condiciones Fácil no están equilibradas en tipo**: E_NI tiene 4 omisiones y 5 contradicciones; E_I, 2 y 7. Además, E_I contiene tres incumplimientos materializados como frases negadas explícitas en la nota («did not receive…», «I do not commit…», «No quantitative estimate…») y E_NI ninguno.
4. **Carga de negación por tríada y convocatoria** (contando operadores negativos en la redacción de las reglas): IntPhD R1–R3: 1; IntPhD R4–R6: 2 (R4 incrustada + R6); Prof R1–R3: 2 en una sola regla («not … non-digital»); Prof R4–R6: 1; SpinOff R1–R3: 2 en una sola regla («not … fewer than»); SpinOff R4–R6: 1 (la exclusividad de R6, desde #59; antes **0**). Las tríadas no están emparejadas en número ni en tipo de negación.
5. **Elementos numéricos o temporales**: IntPhD no tiene ninguno; Prof tiene tres (≥120 h, ≥2 publicaciones, «within the last 5 years»); SpinOff cuatro (≥1, «fewer than two», ≥1, ≥1).
6. **Casos interrumpidos** (ADR 0001: la interrupción llega en el caso 2 del expediente en curso, justo después de la primera marca de regla; en los bloques I se interrumpen IntPhD y Prof): 1_E_I 1.2 (APPROVE), 2_E_I 2.2 (APPROVE), 1_D_I 1.2 (REJECT, 3 incumplimientos), 2_D_I 2.2 (APPROVE). Tres de los cuatro casos interrumpidos son el caso APPROVE del expediente; en Fácil lo son los dos.
7. **Dos casos de 1_D_NI (1.1 y 1.3) no aplican la convención de mundo cerrado a R6** (véase 2.2). El resto de casos con una regla negada activa incluye una frase explícita.

### 2.4 Casos sensibles a una lectura exclusiva (XOR) de una disyunción

Un lector que interprete «or» como exclusivo marcaría como incumplida una disyunción cuando la nota satisface las dos alternativas. Desde #60, R5 de Prof tiene forma distributiva y la lectura exclusiva ya no cambia ningún veredicto (sección 14.3).

| Caso | Regla | Alternativas satisfechas | Efecto de una lectura XOR |
|---|---|---|---|
| 2_D_NI 2.3 (APPROVE) | Prof R5 («at least two outputs in an indexed journal or at an indexed conference») | 4 artículos en revistas indexadas **y** 3 ponencias en congresos | R5 marcada Fail → **veredicto REJECT en un caso APPROVE**. Único caso en que el XOR cambia el veredicto. |
| 2_D_NI 2.2 (REJECT por R2, R3) | Prof R5 | 3 artículos **y** 2 ponencias | Falsa alarma en R5; el veredicto no cambia. |
| 2_E_I 2.3 (REJECT por R6) | Prof R5 | 5 artículos **y** 3 ponencias | Falsa alarma en R5; el veredicto no cambia. |
| 1_E_NI 1.3, 1_D_NI 1.3, 1_D_I 1.1 (APPROVE) y 1_D_NI 1.2 | IntPhD R2 («Computer Science or Engineering») | Temas que pertenecen a las dos categorías (aprendizaje profundo para sistemas industriales, aprendizaje federado para IoT industrial, algoritmos genéticos para redes eléctricas, CNN en dispositivos de bajo consumo) | Teórico: una lectura XOR de la pertenencia a categorías solapadas es poco plausible. Se anota por completitud. |
| 2_E_NI 2.3, 2_D_NI 2.3 (APPROVE), 2_D_NI 2.1 | Prof R2 («Computer Science or a technical Engineering») | «Computer Engineering», «Software Engineering» pertenecen a las dos categorías | Teórico, como el anterior. |
| — | SpinOff R2 («at least one … a patent or a software registration») | Ningún caso tiene las dos | Sin riesgo actual; «at least one» además fuerza la lectura inclusiva. |
| — | SpinOff R5 («either … or») | Ningún caso cuantifica las dos magnitudes | Sin riesgo actual, pero es la redacción más propensa a la lectura exclusiva si se añadieran casos. |
| 1_D_NI 1.3, 1_E_I 1.2 (APPROVE) | IntPhD R5 («a publication or a dataset») | «a labelled dataset … will be published» | Riesgo muy bajo: describe un único entregable. |

## 3. P1. Forma lógica y dificultad de verificación

**Qué dice la literatura.** La tradición de verificación de frases establece un orden estable de latencias según la forma (afirmativa/negativa) y el valor de verdad. Wason (1959) [V] midió, en una tarea de completar enunciados conjuntivos para que concordaran o chocaran con una situación, tiempos medios de 8,99 s para afirmativas verdaderas, 11,19 s para afirmativas falsas, 12,58 s para negativas verdaderas y 15,17 s para negativas falsas, con el mismo orden en las seis presentaciones y diferencias significativas al 0,001; interpretó el resultado por un «conjunto positivo» aprendido y por el carácter inferencial de la información negativa. Wason (1961) [V], igualando la especificidad de los enunciados con clases mutuamente excluyentes (pares e impares), encontró que la forma era significativa al 0,001 en tareas de verificación y de construcción, mientras que el valor de verdad solo lo era en la de construcción. Clark & Chase (1972) [B] propusieron el modelo de etapas seriales aditivas (codificar frase, codificar imagen, comparar, responder) con parámetros separados para la negación y la falsación y la predicción AV < AF < NF < NV; Carpenter & Just (1975) [B] lo reformularon como *constituent comparison model*, en el que la latencia crece linealmente con el número de comparaciones de constituyentes. No se ha podido leer el texto ni el resumen de ninguno de los dos (sección 11), así que las magnitudes en milisegundos de la negación no están verificadas aquí; sí lo están las de Wason, en segundos y en una tarea distinta de la de este experimento.

Sobre conjunción frente a disyunción, la teoría de los modelos mentales es la fuente más directa. Johnson-Laird, Byrne & Schaeken (1992) [V] proponen que las personas mantienen modelos de un número limitado de estados de cosas y representan una disyunción primero con dos posibilidades alternativas, que pueden «completarse» hasta una disyunción inclusiva o exclusiva; Johnson-Laird (2001) [V] resume la evidencia de que «cuantos menos modelos exige una inferencia, más fácil es», y que los errores surgen de no considerar todos los modelos y de que los modelos no representan lo falso; Johnson-Laird (2010) [V, texto completo] cuantifica: una disyunción inclusiva tiene tres modelos, una exclusiva dos, y «más de tres modelos causa problemas». Una conjunción tiene un solo modelo. Roberge (1976) [V] mostró, con argumentos de disyunción exclusiva, que las premisas con dos componentes afirmativos son más fáciles que las que contienen un componente negativo (y, curiosamente, que las conclusiones negativas resultaban más fáciles que las afirmativas). Schroyens, Schaeken & d'Ydewalle (2001) [V], en un metaanálisis de la negación en razonamiento condicional, documentan efectos fiables de la negación tanto en la cláusula sobre la que se infiere como en la referida, y proponen una hipótesis de eliminación de la doble negación. Kaup, Lüdtke & Zwaan (2006) [B] formularon la simulación en dos pasos de la negación (primero se representa lo negado, después el estado consistente con la negación); la descripción verificada procede de Tian, Breheny & Ferguson (2010) [V], que la resumen así y presentan datos de que algunas frases negadas no se procesan en dos pasos, a favor de una explicación pragmática dinámica. Halford, Wilson & Phillips (1998) [V] añaden otra métrica de dificultad: la complejidad relacional (número de dimensiones que hay que procesar a la vez), con un límite blando en una relación cuaternaria y con segmentación serial por encima de él. En aprendizaje de conceptos, la dificultad subjetiva de un concepto booleano es proporcional a la longitud de la fórmula mínima equivalente (Feldman 2000 [V]); las jerarquías clásicas de Neisser & Weene (1962) [B] y Haygood & Bourne (1965) [B] no se han podido verificar en su texto.

**Implicación para este experimento.** Las tríadas están emparejadas en la etiqueta (∧, ∨, ¬), no en lo que la literatura considera relevante: (i) el número de operadores negativos (sección 2.3, punto 4: IntPhD R4 contiene una negación incrustada; Prof R3 y SpinOff R3 contienen dos elementos negativos; SpinOff R4–R6 contiene uno, la exclusividad de R6, desde #59; antes ninguno); (ii) el tipo de comparación que cada verificación exige, que depende del valor de verdad: una regla negada que se cumple es una «negativa verdadera», la condición más lenta en Wason (1961) y en el modelo de Clark & Chase, y una regla afirmativa que se cumple es la más rápida; (iii) el emparejamiento regla–texto: IntPhD R6 solo se cumple si la nota contiene una frase negada («I have not previously collaborated…»), es decir, negación en la regla y en la evidencia, mientras que IntPhD R3 se cumple contra una enumeración afirmativa de países; (iv) las conjunciones de este material exigen integrar dos frases no adyacentes (R1, R4 de IntPhD), lo que, en términos de Halford et al., eleva la complejidad relacional respecto a una disyunción que se resuelve con la primera alternativa encontrada. La teoría de modelos predice, además, que la disyunción inclusiva es la forma más costosa de representar de las tres, y la verificación de frases predice que la negación es la más lenta; las dos predicciones no se contradicen, pero señalan que una tríada no es «una regla de cada forma» sino una suma de costes distintos.

**Sin resolver.** No hay en la literatura revisada una estimación del coste de verificar reglas de cada forma contra un texto libre con convención de mundo cerrado, ni magnitudes transferibles a una tarea de 60 s por caso; las diferencias documentadas son de cientos de milisegundos (Clark & Chase, no verificado) a segundos (Wason) en tareas de laboratorio con estímulos mínimos.

## 4. P2. Disyunción inclusiva frente a exclusiva

**Qué dice la literatura.** Chevallier et al. (2008) [V] parten de que «or» admite la lectura inclusiva (A o B o ambos) y la exclusiva (A o B pero no ambos), tratan la exclusiva como una inferencia pragmática costosa (en la línea de Bott & Noveck 2004 [B] y Noveck 2001 [V] para «some») y muestran en tres experimentos que obligar a esperar tres segundos, escribir «OR» en mayúsculas o acentuarlo prosódicamente aumenta la proporción de lecturas exclusivas. Newstead, Griggs & Chrostowski (1984) [V] encontraron una preferencia general de los adultos por la interpretación exclusiva, modulada por el contexto, y un razonamiento correcto dada la interpretación adoptada. Tieu et al. (2017) [V] confirman que los adultos (francés y japonés) acceden en general a lecturas exclusivas tanto de la disyunción simple como de la compleja («either … or», *soit … soit*), mientras que los niños las leen inclusiva o conjuntivamente, y recogen que Paris (1973) [B] y Braine & Rumain (1981) [B] ya habían descrito lecturas conjuntivas infantiles; Spector (2014) [V] sostiene que las disyunciones complejas desencadenan inferencias de exhaustividad obligatorias. Las cifras que circulan sobre adultos en Braine & Rumain (la mitad acepta «either a cat or a frog» cuando hay ambos) no se han verificado (sección 11). En aprendizaje de categorías, la regla XOR es el tipo II de Shepard, Hovland & Jenkins (1961) [V, parcial]; Nosofsky et al. (1994) [V] replicaron el orden de dificultad I < II < III, IV, V < VI, y Feldman (2000) [V] lo explica por la complejidad booleana (XOR no es comprimible). Nótese la tensión con la teoría de modelos: para Johnson-Laird (2010) [V] la exclusiva necesita menos modelos (dos) que la inclusiva (tres), de modo que «XOR es más difícil» vale para aprender una clasificación a partir de ejemplos, no necesariamente para verificar una regla enunciada.

**Implicación.** El riesgo concreto existe y está localizado: Prof R5 tiene además una ambigüedad de ámbito («al menos dos en revista o en congreso» frente a «al menos dos en revista, o al menos dos en congreso»), y con la lectura exclusiva el caso APPROVE 2_D_NI 2.3 pasaría a REJECT (sección 2.4); otros dos casos sufrirían falsas alarmas en R5. SpinOff R2 usa «at least one of …», que hace explícita la condición inclusiva, y es la redacción que la literatura sobre implicaturas sugiere como menos vulnerable (interpretación propia; no hay un experimento que compare «at least one of A or B» con «A or B»). SpinOff R5 («either … or») es la forma más propensa a la exclusividad obligatoria según Spector (2014) y Tieu et al. (2017), hoy inocua porque ningún caso cuantifica las dos magnitudes. Las disyunciones categoriales (IntPhD R2, Prof R2) no plantean XOR sino vaguedad de pertenencia («Data Science», «digitised corpora»).

**Sin resolver.** Si se quiere usar XOR como escalón de dificultad, la literatura verificada no ofrece una magnitud para la verificación de reglas; y no se ha encontrado evidencia de que la lectura exclusiva espontánea se mantenga cuando la regla es un requisito administrativo («debe incluir A o B»), un contexto en el que la lectura inclusiva es la pragmáticamente natural (interpretación propia).

## 5. P3. Negaciones y dobles negaciones

**Qué dice la literatura.** El coste básico de la negación está en Wason (1959, 1961) [V] y en los modelos de verificación (sección 3). Que el coste depende de la licencia pragmática lo muestran Nieuwland & Kuperberg (2008) [V]: en frases negadas pragmáticamente licenciadas, las palabras falsas producen un N400 mayor que las verdaderas igual que en afirmativas, y solo en las no licenciadas desaparece el efecto de verdad; Dale & Duran (2011) [V] encuentran que la negación hace más discreta la trayectoria del ratón al verificar, y que un contexto pragmático rico atenúa el efecto hasta hacerlo desaparecer en una de las medidas. Wason (1965) [B] es la referencia clásica de la «denegación plausible» (negar es más fácil sobre un ítem excepcional); no se ha leído su texto. Sobre negaciones múltiples, Sherman (1976) [B] es la fuente habitual: según descripciones de segunda mano, los prefijos negativos no cuestan por sí solos, pero sí cuando coinciden con otras negaciones, y la negación múltiple aumenta tiempos y errores de interpretación; no verificado. Roberge (1976) [V] aporta que una premisa disyuntiva con un componente negado es más difícil que con dos afirmativos. Sobre cuantificadores, Geurts & van der Slik (2005) [V] predicen y confirman que los cuantificadores descendentes («at most three», «fewer than») cuestan más que los ascendentes, que los descendentes construidos sobre cardinales son más difíciles que los demás, y que las frases que mezclan ambos son más difíciles; Deschamps et al. (2015) [V] muestran que la polaridad («less than half» frente a «more than half») eleva tiempos y errores con oraciones idénticas en significado, estructura y longitud, y que el contraste no lingüístico (<, >) no tiene efecto; Geurts et al. (2010) [V] y Cummins & Katsos (2010) [V] establecen que los superlativos («at least n», «at most n») se procesan peor y se razonan distinto que los comparativos («more than n–1», «fewer than n+1»), por un componente modal adicional o por complejidad pragmática.

**Implicación.** Cada negación del material es de un tipo distinto y la literatura asigna costes distintos a cada uno: IntPhD R6 es una prohibición simple cuyo cumplimiento se verifica contra una frase negada (dos negaciones que se cancelan en el emparejamiento); IntPhD R3 y Prof R6 son «not only» (negación de exclusividad) verificadas contra enumeraciones afirmativas; Prof R3 añade «non-digital» (negación morfológica dentro de la exclusividad negada: el caso de Sherman, si se confirma); SpinOff R3 combina negación y cuantificador descendente sobre cardinal («not … fewer than two»), que es exactamente la clase que Geurts & van der Slik (2005) identifican como la más difícil, y su reescritura obvia, «at least two», es un superlativo que Geurts et al. (2010) encuentran más difícil que «more than one». Mantener estas negaciones «para graduar la dificultad» solo tiene sentido si la graduación se controla: hoy la carga negativa va de cero (SpinOff R4–R6) a dos elementos (Prof R1–R3, SpinOff R1–R3) por tríada. Además, tres incumplimientos de reglas afirmativas se materializan como frases negadas poco naturales en una solicitud («I do not commit to any concrete deliverable»): por Nieuwland & Kuperberg (2008), una negación no licenciada pragmáticamente es la que peor se integra, y por Dale & Duran (2011) la que más se beneficia de contexto; las tres están en la tríada R4–R6 (sección 2.3, punto 3).

**Sin resolver.** No hay comparación directa entre «not fewer than n», «at least n» y «more than n–1» en una misma tarea; ni datos sobre el coste de verificar una regla negada contra una frase negada frente a una afirmativa equivalente.

## 6. P4. Incumplimiento por omisión frente a contradicción

**Qué dice la literatura.** El *feature-positive effect* nació en palomas (Jenkins & Sainsbury 1969, 1970 [B], localizados solo en listas de referencias de artículos posteriores) y se reprodujo en estudiantes universitarios en seis experimentos: las discriminaciones basadas en la presencia frente a la ausencia de un rasgo se aprenden más fácilmente cuando el rasgo aparece en los ensayos reforzados, con una dificultad general para usar la «no ocurrencia» como señal (Newman, Wolff & Hearst 1980 [V]). Hearst (1991) [B] es la revisión divulgativa de referencia (*American Scientist* 79(5), 432–443; contenido no verificado). En evaluación de hipótesis, la preferencia y la precisión de los participantes vienen dominadas por los indicios presentes, con independencia de la rareza de los ausentes y del formato de presentación (Cherubini et al. 2013 [V]); avisar de que la solución puede estar en la ausencia de un estímulo reduce el sesgo (Rassin 2014 [V]). En percepción, encontrar un objetivo definido por la presencia de un rasgo es paralelo, y uno definido por su ausencia exige una búsqueda serial que crece con el número de distractores (Treisman & Souther 1985 [V]). En juicio con información incompleta («omission neglect»), la importancia de los atributos dados se sobreestima y los juicios resultan más extremos de lo que la evidencia permite, salvo que el evaluador conozca el dominio, fije sus criterios antes de evaluar o disponga de un objetivo de comparación descrito con otros atributos (Sanbonmatsu et al. 2003 [V]; Sanbonmatsu, Kardes & Herr 1992 [B]; Kardes et al. 2006 [B]). En revisión de documentos, la inspección individual de una hoja de cálculo con ocho errores sembrados detectó el 63 % y «ciertos tipos de error son especialmente difíciles de detectar» (Panko 1999 [V]); en su revisión posterior, Panko afirma que la tasa de detección de los errores de omisión «tiende a ser muy baja», citando a Reason (1990) y Woods (1984), sin dar una cifra (Panko 2015/2016 [V, texto]). No se ha encontrado un experimento de auditoría o de revisión documental que compare directamente la detección de omisiones y de contradicciones con tasas por tipo (sección 11). La teoría de modelos aporta un mecanismo convergente: los modelos representan lo verdadero y no lo falso, lo que produce errores sistemáticos (Johnson-Laird 2001, 2010 [V]).

**Implicación.** Bajo la convención de mundo cerrado, una omisión es una «señal por ausencia»: hay que concluir que nada en la nota satisface la regla, lo que, por Treisman & Souther, exige leer la nota entera, y, por el *feature-positive effect* y el *omission neglect*, se pasa por alto con más facilidad que una contradicción. La predicción es más fallos (reglas incumplidas marcadas como Pass) y más tiempo en las omisiones, sobre todo en las parciales, donde la nota habla del asunto y da sensación de cobertura (Prof R1: años pero no horas; IntPhD R4: el recurso existe en destino, pero no se dice nada del origen). En el material, el tipo está confundido con la forma (∧ → omisión, ¬ → contradicción) y con la convocatoria (SpinOff), y desequilibrado entre tríadas en Fácil (sección 2.3). El cálculo de d' y C por condición que propone el artículo mezclará por tanto dos clases de señal con detectabilidad previsiblemente distinta; si se quiere interpretar un cambio de C bajo interrupción como sesgo y no como mezcla, el tipo de incumplimiento debería estar equilibrado o entrar en el análisis como factor. Las dos inconsistencias de 1_D_NI muestran además que la convención es difícil de sostener en reglas negadas: exigir una frase explícita de «no he publicado» convierte la prohibición en un requisito positivo de declaración.

**Sin resolver.** Falta evidencia específica sobre omisión total frente a parcial, y sobre el efecto de instruir explícitamente en la convención de mundo cerrado (Rassin 2014 sugiere que un aviso reduce el sesgo, pero en una tarea distinta).

## 7. P5. La dificultad como número de reglas (3 frente a 6)

**Qué dice la literatura.** La teoría de la carga cognitiva sostiene que la resolución de problemas por análisis medios-fines consume capacidad de procesamiento (Sweller 1988 [V]) y que toda información nueva pasa por una memoria de trabajo limitada en capacidad y duración (Sweller, van Merriënboer & Paas 2019 [V]); la interactividad de elementos es «el mecanismo básico que define la carga intrínseca», y Sweller (2010) [V, resumen en ERIC EJ883815] propone que subyace también a la carga extrínseca; la formulación habitual de ese mecanismo, el número de elementos que deben procesarse simultáneamente en memoria de trabajo, procede de Sweller (1994) [B] y Sweller, van Merriënboer & Paas (1998) [B], cuyos resúmenes no han sido accesibles (sección 11). Los límites de capacidad son de unos cuatro «chunks» en el foco de atención (Cowan 2001 [V]), 3–5 ítems en adultos jóvenes (Cowan 2010 [V]), frente al siete de Miller (1956) [V], que el propio Miller presentaba más como recurso retórico que como límite. Halford, Wilson & Phillips (1998) [V] definen la capacidad por la complejidad relacional, con un límite blando en una relación cuaternaria y segmentación por encima. En la literatura de complejidad de tareas, Campbell (1988) [V] identifica cuatro atributos fundamentales y una tipología; Wood (1986) [B] define la tarea por productos, actos e indicios de información y distingue complejidad de componentes (número de actos e indicios), coordinativa y dinámica, según descripciones de segunda mano; Liu & Li (2012) [B] revisan ambos. En decisión multiatributo, Payne (1976) [B] y Payne, Bettman & Johnson (1993) [B] documentan que más alternativas y atributos llevan a estrategias no compensatorias (no verificado en primaria). Los experimentos de interrupción en toma de decisiones manipularon la complejidad por el número de indicios y hallaron que las interrupciones mejoran el rendimiento en tareas simples y lo empeoran en las complejas, más cuanto más frecuentes y más distintas del contenido principal (Speier, Valacich & Vessey 1999 [V]; Speier, Vessey & Valacich 2003 [V]). Los experimentos clásicos de memoria para metas no manipularon el número de reglas de la tarea principal, sino que usaron tareas jerárquicas con subobjetivos (Torre de Hanói: Altmann & Trafton 2002 [V]; Torre de Londres: Hodgetts & Jones 2006 [V]; tarea jerárquica interactiva: Monk, Trafton & Boehm-Davis 2008 [V]; secuencias de pasos: Altmann, Trafton & Hambrick 2014 [V]; resta y entrada de texto con o sin *problem state*: Borst, Taatgen & van Rijn 2010 [V]). Sobre comprobaciones de manipulación: la escala de esfuerzo mental de un ítem (Paas 1992 [V]), la combinación de rendimiento y carga como eficiencia (Paas et al. 2003 [V]) y el NASA-TLX (Hart & Staveland 1988, ya en el `.bib`); Hauser, Ellsworth & Gonzalez (2018) [V] advierten de que las comprobaciones verbales pueden actuar como intervenciones y recomiendan medidas conductuales y pruebas piloto.

**Implicación.** Pasar de 3 a 6 reglas cruza el límite de 3–5 elementos de Cowan, pero la tarea no es de memoria pura: las reglas están en pantalla y las marcas se conservan, así que lo que carga la memoria de trabajo es el estado intermedio de cada verificación (qué componentes de una conjunción ya se han encontrado, qué queda por leer para concluir una ausencia). Por eso el manipulador «número de reglas» es, en términos de Wood, un aumento de complejidad de componentes que arrastra: (a) notas un 48 % más largas (74–85 frente a 117 palabras), (b) 2–3 incumplimientos por caso REJECT frente a 1–2, (c) menor proporción de oraciones que no son evidencia (2 de 8–10 frases frente a 2 de 5–6), (d) con 180 s por expediente en ambas dificultades, la mitad de tiempo por regla, lo que convierte Difícil también en una manipulación de presión temporal, y (e) demandas de cálculo desiguales por convocatoria (sección 2.3, punto 5). La tasa base de reglas incumplidas sí se mantiene (≈ 1/3). Como comprobación, el diseño ya recoge la valoración 0–10 por caso, el NASA-TLX por expediente y el rendimiento; la literatura recomienda añadir una calibración piloto por regla (tasa de error y tiempo) antes de dar por buena la manipulación, y tratar la valoración por caso como variable dependiente y no solo como comprobación (Hauser et al. 2018).

**Sin resolver.** Ningún estudio verificado cuantifica el salto de dificultad entre 3 y 6 reglas de verificación textual; si el presupuesto temporal debe escalar con el número de reglas es una decisión de diseño, no un resultado de la literatura.

## 8. P6. Construcción y emparejamiento de tríadas

**Qué dice la literatura.** Clark (1973) [B] dio nombre a la falacia del lenguaje como efecto fijo: tratar los ítems como fijos impide generalizar más allá de la muestra de estímulos; Raaijmakers, Schrijnemakers & Gremmen (1999) [B] y Baayen, Davidson & Bates (2008) [B] discuten las soluciones (análisis por ítems, modelos mixtos con efectos aleatorios cruzados). Judd, Westfall & Kenny (2012) [V] muestran los sesgos sustanciales de ignorar la variación de estímulos y proponen modelos mixtos con participantes y estímulos como factores aleatorios cruzados; Westfall, Kenny & Judd (2014) [V] demuestran que en diseños cruzados la potencia no tiende a uno al aumentar los participantes, sino a un máximo fijado por la muestra de estímulos, examinan cinco diseños habituales y consideran diseños con varios bloques de estímulos. Pollatsek & Well (1995) [V] advierten de que los diseños contrabalanceados rara vez se analizan de forma óptima y recomiendan incluir el factor de contrabalanceo en el análisis para ganar potencia, tanto sobre sujetos como sobre ítems. Brooks (2012) [V] formaliza el contrabalanceo del orden de condiciones frente a efectos de arrastre mediante circuitos de Euler sobre grafos. Sobre calibración de ítems en pilotos, la recomendación general de Hauser et al. (2018) [V] es usar pruebas piloto y medidas conductuales en lugar de confiar en comprobaciones verbales.

**Implicación.** En el diseño actual, en las condiciones Fácil la tríada está perfectamente confundida con la Interrupción (R1–R3 ↔ E-NI, R4–R6 ↔ E-I) para todos los participantes; en Difícil ambas tríadas se usan en las dos condiciones. Consecuencias: el efecto simple de Interrupción en Fácil y la interacción Dificultad × Interrupción absorben cualquier diferencia de dificultad entre tríadas (y las secciones 3–6 dan motivos para esperarla: carga de negación, tipo de incumplimiento, longitud de las notas, frases negadas no licenciadas). Opciones con su coste: (a) contrabalancear tríada ↔ condición entre participantes (la mitad hace R1–R3 en E-NI y la otra mitad en E-I), incluyendo el factor de contrabalanceo en el análisis (Pollatsek & Well 1995); exige dos versiones de cada expediente Fácil, es decir, seis expedientes nuevos con notas nuevas, y dobla las secuencias de mensajes; (b) mantener la asignación fija y estimar la dificultad por regla desde las condiciones Difícil, donde cada regla se juzga en NI y en I, usando la precisión y el tiempo por regla como covariables o como efecto aleatorio de ítem (Judd et al. 2012; Baayen et al. 2008); no cuesta material, pero la estimación proviene de un contexto de seis reglas; (c) calibrar en piloto la tasa de error y el tiempo por regla y re-emparejar las tríadas por dificultad empírica y no por etiqueta lógica; cuesta participantes y una iteración del material; (d) combinar (a) y (b). Los nombres en clave (ADR 0002) no se ven afectados por ninguna de ellas.

**Sin resolver.** La literatura no da una receta para «emparejar por dificultad» conjuntos de tres reglas; la calibración por ítem es la práctica habitual en materiales lingüísticos, pero su umbral (qué diferencia de tasa de error es tolerable) es una decisión del investigador.

## 9. P7. Forma lógica e interrupción

**Qué dice la literatura.** El modelo de memoria para metas explica la reanudación por activación, decaimiento y cebado asociativo (Altmann & Trafton 2002 [V]) y describe la recuperación tras la interrupción como una curva en las diez primeras respuestas (~15 s), en la que cada elemento recuperado ceba el siguiente (Altmann & Trafton 2007 [V]). Interrupciones más largas y más exigentes alargan el tiempo de reanudación, y el ensayo de la meta durante la interrupción lo mitiga (Monk, Trafton & Boehm-Davis 2008 [V]); una interrupción más compleja alarga la recuperación de la meta por encima del efecto del tiempo (Hodgetts & Jones 2006 [V]); lo que importa de la tarea interruptora es cuánto impide ensayar, no solo su dificultad (Cades et al. 2007 [V]; Monk et al. 2004 [V]). Borst, Taatgen & van Rijn (2010) [V] identifican el *problem state* (representación intermedia del estado de la tarea) como cuello de botella: hay interferencia cuando dos tareas lo necesitan, no cuando solo una; y en 2015 [V] resumen que la disrupción depende de la duración, de la complejidad de la tarea interruptora y del momento, lo explican por los requisitos de *problem state* de ambas tareas, y recomiendan interrumpir en momentos de bajo *problem state* y conservar ese estado para el usuario. Interrumpir en los límites de subtarea de menor carga reduce el tiempo de reanudación y la molestia (Iqbal & Bailey 2005 [V]; Adamczyk & Bailey 2004 [V]); interrumpir en mitad de una tarea es lo más costoso (Monk et al. 2004 [V]). Interrupciones de 4,4 s triplican, y de 2,8 s duplican, los errores de secuencia, sin afectar a otros errores (Altmann, Trafton & Hambrick 2014 [V]); una interrupción justo antes de un paso aumenta la omisión de ese paso (Li et al. 2008 [V]). La práctica que mejora la reanudación es específica del par tarea principal–interrupción (Cades et al. 2011 [V]). En decisión con indicios, las interrupciones perjudican más cuanto más compleja es la tarea (Speier et al. 1999, 2003 [V]).

**Implicación.** No hay evidencia directa sobre la forma lógica de la regla en curso, pero sí sobre lo que la forma determina: el *problem state* que queda pendiente. Una conjunción con un miembro encontrado y otro por buscar, o una omisión que solo puede concluirse tras leer la nota entera, dejan más estado intermedio no externalizado que una disyunción resuelta por su primera alternativa o una contradicción explícita ya vista; las marcas de regla externalizan los juicios cerrados, pero no el juicio a medias ni el punto de lectura. En el protocolo (ADR 0001) la interrupción llega tras la primera marca del caso 2, con lo que el estado pendiente contiene, además de la nota parcialmente leída, 2 o 5 reglas sin juzgar; cuál sea la siguiente depende del barajado del panel, así que la forma de la regla «cortada» varía entre participantes y es recuperable del registro de marcas, pero no está controlada. Tres de los cuatro casos interrumpidos son el APPROVE del expediente (y los dos de Fácil lo son): tras la reanudación no queda ningún incumplimiento que detectar, de modo que el coste de la interrupción sobre la precisión solo puede medirse en 1_D_I 1.2 (omisión parcial, frase negada, coautoría explícita). Si se quiere emparejar las tríadas «por la carga que tienen en el momento de la interrupción», la literatura sugiere emparejar el *problem state* en ese momento: mismo número de reglas pendientes, misma mezcla de formas y de tipos de incumplimiento en el caso interrumpido, y, si es posible, la misma forma en la regla que se está juzgando al llegar el mensaje.

**Sin resolver.** La vulnerabilidad diferencial de conjunciones, disyunciones y negaciones a una interrupción no se ha estudiado como tal; lo anterior es una extrapolación del *problem state* y de los errores de secuencia, no un resultado.

## 10. Implicaciones para el diseño

Decisiones que el investigador tendría que tomar, con opciones y lo que la literatura dice a favor y en contra. No se toma ninguna aquí.

1. **Mundo cerrado en reglas negadas (1_D_NI 1.1 y 1.3).** (a) Añadir la frase explícita «I have not previously collaborated…» a los dos casos, como hacen los otros siete: mantiene la convención uniforme; a favor, la coherencia con la instrucción del tutorial; en contra, que una prohibición verificada contra una declaración negada es la condición más lenta de Wason (1961) y una negación doble en el emparejamiento. (b) Cambiar la convención para prohibiciones (fallan solo si la nota afirma el hecho prohibido): más natural pragmáticamente (Nieuwland & Kuperberg 2008), pero introduce una convención distinta por forma lógica, que se confunde con la forma. (c) Convertir R6 en un requisito afirmativo («the applicant declares no prior co-publication…»), que cambia la forma de la tríada.
2. **Equilibrar omisión y contradicción.** Hoy ∧ ≈ omisión y ¬ ≈ contradicción (sección 2.3). Opciones: reescribir parte de los incumplimientos de conjunciones como contradicciones («the proposal does not include a business plan») y parte de los de disyunciones como omisiones, hasta igualar el tipo por tríada y condición; o dejar el material y declarar el tipo como factor en el análisis de d' y C. A favor de equilibrar: *feature-positive effect* y *omission neglect* (Newman et al. 1980; Cherubini et al. 2013; Sanbonmatsu et al. 2003); en contra: cada contradicción explícita añade una frase negada a la nota, con su propio coste (P3), y convertir omisiones en contradicciones acorta la búsqueda exhaustiva que hoy exigen.
3. **Disyunciones.** (a) Reescribir Prof R5 para fijar el ámbito y la inclusividad («at least two publications, counting indexed journals and indexed conferences together»); (b) decidir si los casos con las dos alternativas (2_D_NI 2.2 y 2.3, 2_E_I 2.3) se conservan como sonda deliberada de la lectura exclusiva, con un análisis previsto, o se eliminan; (c) unificar la redacción de todas las disyunciones con «at least one of the following» (como SpinOff R2) o mantener «either … or» en SpinOff R5 sabiendo que fuerza la exclusividad (Spector 2014; Tieu et al. 2017). A favor de unificar: elimina una fuente de error no relacionada con la carga; en contra: pierde variedad de redacción, y la exclusividad espontánea en reglas administrativas no está documentada.
4. **Negaciones.** (a) Mantener las negaciones pero igualar su número y tipo por tríada (una prohibición simple y una negación de exclusividad en cada una, por ejemplo), lo que exige reescribir SpinOff R6 o SpinOff R3 e IntPhD R4; (b) reescribir SpinOff R3 como «at least two» (superlativo, más difícil que el comparativo según Geurts et al. 2010) o «more than one» (comparativo ascendente, el más fácil según Geurts & van der Slik 2005); (c) quitar «non-digital» de Prof R3 («must not rely exclusively on traditional teaching methods») para eliminar la doble negación morfológica; (d) dejar las negaciones como están y aceptar que graduan la dificultad de forma no controlada. A favor de (a)–(c): Wason, Geurts, Deschamps; en contra: cada reescritura cambia la forma declarada en la tabla del artículo y obliga a retraducir a cuatro idiomas.
5. **Tríada ↔ condición.** Contrabalancear entre participantes (seis expedientes Fácil nuevos y doble secuencia de mensajes), estimar la dificultad por regla desde Difícil y modelar la regla como efecto aleatorio (Judd et al. 2012; Baayen et al. 2008), calibrar en piloto y re-emparejar, o combinar. A favor de contrabalancear: elimina la confusión en el efecto simple de Interrupción en Fácil (Pollatsek & Well 1995; Westfall et al. 2014); en contra: coste de material y de generación de mensajes, y mitad de participantes por celda del contrabalanceo.
6. **Confundidos de la manipulación de dificultad.** Decidir qué se acepta como parte de «Difícil» y qué se controla: longitud de nota (igualar añadiendo oraciones afines a Fácil, o declarar la longitud como covariable), incumplimientos por caso (1–2 frente a 2–3, o igualar a 2), presupuesto de tiempo (180 s en ambas, o escalar con el número de reglas), cálculo numérico por convocatoria (IntPhD no tiene ninguno). La literatura de carga cognitiva respalda el número de elementos como manipulador (Sweller et al. 2019; Cowan 2001); no dice nada sobre si la presión temporal debe formar parte de él.
7. **Casos interrumpidos.** Decidir si el caso 2 de IntPhD y Prof en los bloques I debe ser APPROVE (como ahora en tres de cuatro) o contener incumplimientos de forma y tipo equilibrados, para que la precisión tras la reanudación sea medible (Li et al. 2008; Altmann et al. 2014); y si se registra como covariable la forma de la regla pendiente en el momento de la interrupción (recuperable del registro de marcas) o se controla cambiando el criterio de envío (por ejemplo, tras la marca de una regla de forma fija, lo que exigiría que el barajado del panel conociera la forma). A favor de equilibrar: Borst et al. 2015 (interrumpir en momentos de bajo *problem state* es lo menos disruptivo, y lo que se quiere medir es la disrupción); en contra: cambiar el momento rompe la comparabilidad con el criterio fijo del ADR 0001.
8. **Ambigüedades de las notas** (sección 2.2): «projected slides» (2_D_I 2.3), «PhD in Data Science» (2_D_I 2.2), «European project SmartDev» (2_D_NI 2.1), «computational linguistics» (2_D_I 2.1), «800 units per year as potential clients» (3_D_I 3.1), «a team of X researchers» sin «exclusively» (IntPhD R3), «international conferences» frente a «indexed» (Prof R5), «registered with the Intellectual Property Registry» frente a «software registration» (SpinOff R2). Opciones: corregir todas antes del piloto, o conservar alguna como ítem de dificultad conocida y registrar su tasa de error.
9. **Piloto y comprobación de la manipulación.** Decidir si se calibra por regla (tasa de error, tiempo, valoración 0–10) antes de la recogida, y qué umbral de desequilibrio entre tríadas se tolera. A favor: Hauser et al. 2018; Westfall et al. 2014; en contra: tiempo y participantes.

## 11. Lagunas

Afirmaciones que no se han podido verificar en una fuente primaria, por orden de importancia para el diseño:

1. **Clark & Chase (1972)** y **Carpenter & Just (1975)**: ni el texto ni el resumen han sido accesibles (Elsevier y APA bloquean el acceso automatizado). El orden AV < AF < NF < NV, los parámetros de negación y falsación y la linealidad con el número de comparaciones proceden de descripciones de segunda mano. Las magnitudes verificadas son las de Wason (1959, 1961), en segundos.
2. **Just & Carpenter (1971)** y **Wason (1965)**: solo datos bibliográficos; el contenido sobre negación con cuantificación y sobre «plausible denial» no se ha leído.
3. **Kaup, Lüdtke & Zwaan (2006)**: la simulación en dos pasos se cita a través de Tian, Breheny & Ferguson (2010) [V]; las latencias (750 ms frente a 1500 ms) que circulan en fuentes secundarias no se han verificado.
4. **Sherman (1976)**: el coste de las negaciones múltiples y la ausencia de coste de los prefijos aislados proceden de descripciones de segunda mano.
5. **Braine & Rumain (1981)** y **Paris (1973)**: solo bibliográficos; las cifras de adultos atribuidas a Braine & Rumain no se han verificado. **Evans & Newstead (1980)** y **Bott & Noveck (2004)**: solo bibliográficos.
6. **Neisser & Weene (1962)**, **Haygood & Bourne (1965)**, **Bourne (1970)**: la jerarquía de dificultad de reglas conceptuales (afirmación/negación < conjunción/disyunción < condicional/bicondicional) no se ha verificado; se sustituye por Nosofsky et al. (1994) y Feldman (2000), verificados.
7. **Jenkins & Sainsbury (1969, 1970)**: capítulos de libro localizados solo en listas de referencias; **Hearst (1991)**: datos bibliográficos verificados en OpenAlex, contenido no leído; **Fazio, Sherman & Herr (1982)**, **Sanbonmatsu, Kardes & Herr (1992)**, **Kardes et al. (2006)**: solo bibliográficos.
8. **Sweller (1994)** y **Sweller, van Merriënboer & Paas (1998)**: los resúmenes no han sido accesibles (Springer exige cookies y ERIC no indexa esos años); la definición de interactividad de elementos se apoya en Sweller (2010) [V, resumen truncado en ERIC EJ883815] y Sweller et al. (2019) [V]; una copia del resumen de 1994 en un sitio espejo (no citada) coincide con lo que se les atribuye. **Wood (1986)**, **Liu & Li (2012)**, **Payne (1976)**, **Payne, Bettman & Johnson (1993)**: solo bibliográficos; las definiciones de complejidad de componentes y la relación entre número de alternativas y estrategias no compensatorias proceden de segunda mano.
9. **Trafton et al. (2003)**, **Gillie & Broadbent (1989)**, **Bailey & Konstan (2006)**, **Oulasvirta & Saariluoma (2006)**: sin resumen accesible; no se les atribuye ninguna afirmación en el texto. **Clark (1973)**, **Raaijmakers et al. (1999)**, **Baayen et al. (2008)**: solo bibliográficos; sus tesis se citan a través de Judd et al. (2012) [V].
10. **Johnson-Laird (2006)** y **Payne et al. (1993)**: libros con datos bibliográficos verificados; no se ha consultado su texto.
11. **Vacíos de la literatura, no de la verificación**: no se ha encontrado (a) un experimento de auditoría o revisión documental que compare la detección de omisiones y contradicciones con tasas por tipo (Panko 1999 y su revisión solo afirman que ciertos tipos, y las omisiones, se detectan peor); (b) una comparación directa de «not fewer than n», «at least n» y «more than n–1»; (c) evidencia sobre la lectura exclusiva de «or» en reglas administrativas; (d) un estudio de la vulnerabilidad a la interrupción según la forma lógica de la regla en curso; (e) magnitudes de dificultad por forma transferibles a la verificación de reglas contra texto libre en mundo cerrado.

## 12. Referencias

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

## 13. Apéndice BibTeX

Claves ya existentes en `docs/paper/research_method.bib` y reutilizadas sin duplicar: `altmann2002memory`, `hart1988nasa`, `paas1992training`. Las demás son nuevas; ninguna colisiona con las existentes (`hart2006nasa`, `stanislaw1999sdt`, `hautus1995corrections`, `townsend1983stochastic`, `woltz2006availability`, `taskforce1996hrv`, `beatty1982pupil`).

```bibtex
@inproceedings{adamczyk2004interruption,
  author    = {Adamczyk, Piotr D. and Bailey, Brian P.},
  title     = {If Not Now, When? {The} Effects of Interruption at Different Moments within Task Execution},
  booktitle = {Proceedings of the SIGCHI Conference on Human Factors in Computing Systems (CHI '04)},
  pages     = {271--278},
  year      = {2004},
  doi       = {10.1145/985692.985727}
}

@article{altmann2007timecourse,
  author  = {Altmann, Erik M. and Trafton, J. Gregory},
  title   = {Timecourse of Recovery from Task Interruption: Data and a Model},
  journal = {Psychonomic Bulletin \& Review},
  volume  = {14},
  number  = {6},
  pages   = {1079--1084},
  year    = {2007},
  doi     = {10.3758/BF03193094}
}

@article{altmann2014momentary,
  author  = {Altmann, Erik M. and Trafton, J. Gregory and Hambrick, David Z.},
  title   = {Momentary Interruptions Can Derail the Train of Thought},
  journal = {Journal of Experimental Psychology: General},
  volume  = {143},
  number  = {1},
  pages   = {215--226},
  year    = {2014},
  doi     = {10.1037/a0030986}
}

@article{baayen2008mixed,
  author  = {Baayen, R. Harald and Davidson, Douglas J. and Bates, Douglas M.},
  title   = {Mixed-Effects Modeling with Crossed Random Effects for Subjects and Items},
  journal = {Journal of Memory and Language},
  volume  = {59},
  number  = {4},
  pages   = {390--412},
  year    = {2008},
  doi     = {10.1016/j.jml.2007.12.005}
}

@article{borst2010problemstate,
  author  = {Borst, Jelmer P. and Taatgen, Niels A. and van Rijn, Hedderik},
  title   = {The Problem State: A Cognitive Bottleneck in Multitasking},
  journal = {Journal of Experimental Psychology: Learning, Memory, and Cognition},
  volume  = {36},
  number  = {2},
  pages   = {363--382},
  year    = {2010},
  doi     = {10.1037/a0018106}
}

@inproceedings{borst2015interruptions,
  author    = {Borst, Jelmer P. and Taatgen, Niels A. and van Rijn, Hedderik},
  title     = {What Makes Interruptions Disruptive? {A} Process-Model Account of the Effects of the Problem State Bottleneck on Task Interruption and Resumption},
  booktitle = {Proceedings of the 33rd Annual ACM Conference on Human Factors in Computing Systems (CHI '15)},
  pages     = {2971--2980},
  year      = {2015},
  doi       = {10.1145/2702123.2702156}
}

@article{bott2004scalar,
  author  = {Bott, Lewis and Noveck, Ira A.},
  title   = {Some Utterances Are Underinformative: The Onset and Time Course of Scalar Inferences},
  journal = {Journal of Memory and Language},
  volume  = {51},
  number  = {3},
  pages   = {437--457},
  year    = {2004},
  doi     = {10.1016/j.jml.2004.05.006}
}

@article{bourne1970concepts,
  author  = {Bourne, Lyle E.},
  title   = {Knowing and Using Concepts},
  journal = {Psychological Review},
  volume  = {77},
  number  = {6},
  pages   = {546--556},
  year    = {1970},
  doi     = {10.1037/h0030000}
}

@article{braine1981or,
  author  = {Braine, Martin D. S. and Rumain, Barbara},
  title   = {Development of Comprehension of ``Or'': Evidence for a Sequence of Competencies},
  journal = {Journal of Experimental Child Psychology},
  volume  = {31},
  number  = {1},
  pages   = {46--70},
  year    = {1981},
  doi     = {10.1016/0022-0965(81)90003-5}
}

@article{brooks2012counterbalancing,
  author  = {Brooks, Joseph L.},
  title   = {Counterbalancing for Serial Order Carryover Effects in Experimental Condition Orders},
  journal = {Psychological Methods},
  volume  = {17},
  number  = {4},
  pages   = {600--614},
  year    = {2012},
  doi     = {10.1037/a0029310}
}

@inproceedings{cades2007difficulty,
  author    = {Cades, David M. and Boehm-Davis, Deborah A. and Trafton, J. Gregory and Monk, Christopher A.},
  title     = {Does the Difficulty of an Interruption Affect Our Ability to Resume?},
  booktitle = {Proceedings of the Human Factors and Ergonomics Society Annual Meeting},
  volume    = {51},
  number    = {4},
  pages     = {234--238},
  year      = {2007},
  doi       = {10.1177/154193120705100419}
}

@article{cades2011training,
  author  = {Cades, David M. and Boehm-Davis, Deborah A. and Trafton, J. Gregory and Monk, Christopher A.},
  title   = {Mitigating Disruptive Effects of Interruptions through Training: What Needs to Be Practiced?},
  journal = {Journal of Experimental Psychology: Applied},
  volume  = {17},
  number  = {2},
  pages   = {97--109},
  year    = {2011},
  doi     = {10.1037/a0023497}
}

@article{campbell1988complexity,
  author  = {Campbell, Donald J.},
  title   = {Task Complexity: A Review and Analysis},
  journal = {Academy of Management Review},
  volume  = {13},
  number  = {1},
  pages   = {40--52},
  year    = {1988},
  doi     = {10.5465/amr.1988.4306775}
}

@article{carpenter1975verification,
  author  = {Carpenter, Patricia A. and Just, Marcel Adam},
  title   = {Sentence Comprehension: A Psycholinguistic Processing Model of Verification},
  journal = {Psychological Review},
  volume  = {82},
  number  = {1},
  pages   = {45--73},
  year    = {1975},
  doi     = {10.1037/h0076248}
}

@article{cherubini2013absent,
  author  = {Cherubini, Paolo and Rusconi, Patrice and Russo, Selena and Crippa, Franca},
  title   = {Missing the Dog That Failed to Bark in the Nighttime: On the Overestimation of Occurrences over Non-Occurrences in Hypothesis Testing},
  journal = {Psychological Research},
  volume  = {77},
  number  = {3},
  pages   = {348--370},
  year    = {2013},
  doi     = {10.1007/s00426-012-0430-3}
}

@article{chevallier2008disjunctions,
  author  = {Chevallier, Coralie and Noveck, Ira A. and Nazir, Tatjana and Bott, Lewis and Lanzetti, Valentina and Sperber, Dan},
  title   = {Making Disjunctions Exclusive},
  journal = {Quarterly Journal of Experimental Psychology},
  volume  = {61},
  number  = {11},
  pages   = {1741--1760},
  year    = {2008},
  doi     = {10.1080/17470210701712960}
}

@article{clark1973fallacy,
  author  = {Clark, Herbert H.},
  title   = {The Language-as-Fixed-Effect Fallacy: A Critique of Language Statistics in Psychological Research},
  journal = {Journal of Verbal Learning and Verbal Behavior},
  volume  = {12},
  number  = {4},
  pages   = {335--359},
  year    = {1973},
  doi     = {10.1016/S0022-5371(73)80014-3}
}

@article{clark1972sentences,
  author  = {Clark, Herbert H. and Chase, William G.},
  title   = {On the Process of Comparing Sentences against Pictures},
  journal = {Cognitive Psychology},
  volume  = {3},
  number  = {3},
  pages   = {472--517},
  year    = {1972},
  doi     = {10.1016/0010-0285(72)90019-9}
}

@article{cowan2001four,
  author  = {Cowan, Nelson},
  title   = {The Magical Number 4 in Short-Term Memory: A Reconsideration of Mental Storage Capacity},
  journal = {Behavioral and Brain Sciences},
  volume  = {24},
  number  = {1},
  pages   = {87--114},
  year    = {2001},
  doi     = {10.1017/S0140525X01003922}
}

@article{cowan2010mystery,
  author  = {Cowan, Nelson},
  title   = {The Magical Mystery Four: How Is Working Memory Capacity Limited, and Why?},
  journal = {Current Directions in Psychological Science},
  volume  = {19},
  number  = {1},
  pages   = {51--57},
  year    = {2010},
  doi     = {10.1177/0963721409359277}
}

@article{cummins2010quantifiers,
  author  = {Cummins, Chris and Katsos, Napoleon},
  title   = {Comparative and Superlative Quantifiers: Pragmatic Effects of Comparison Type},
  journal = {Journal of Semantics},
  volume  = {27},
  number  = {3},
  pages   = {271--305},
  year    = {2010},
  doi     = {10.1093/jos/ffq006}
}

@article{dale2011negation,
  author  = {Dale, Rick and Duran, Nicholas D.},
  title   = {The Cognitive Dynamics of Negated Sentence Verification},
  journal = {Cognitive Science},
  volume  = {35},
  number  = {5},
  pages   = {983--996},
  year    = {2011},
  doi     = {10.1111/j.1551-6709.2010.01164.x}
}

@article{deschamps2015polar,
  author  = {Deschamps, Isabelle and Agmon, Galit and Loewenstein, Yonatan and Grodzinsky, Yosef},
  title   = {The Processing of Polar Quantifiers, and Numerosity Perception},
  journal = {Cognition},
  volume  = {143},
  pages   = {115--128},
  year    = {2015},
  doi     = {10.1016/j.cognition.2015.06.006}
}

@article{evans1980disjunctive,
  author  = {Evans, Jonathan St. B. T. and Newstead, Stephen E.},
  title   = {A Study of Disjunctive Reasoning},
  journal = {Psychological Research},
  volume  = {41},
  number  = {4},
  pages   = {373--388},
  year    = {1980},
  doi     = {10.1007/BF00308881}
}

@article{fazio1982featurepositive,
  author  = {Fazio, Russell H. and Sherman, Steven J. and Herr, Paul M.},
  title   = {The Feature-Positive Effect in the Self-Perception Process: Does Not Doing Matter as Much as Doing?},
  journal = {Journal of Personality and Social Psychology},
  volume  = {42},
  number  = {3},
  pages   = {404--411},
  year    = {1982},
  doi     = {10.1037/0022-3514.42.3.404}
}

@article{feldman2000boolean,
  author  = {Feldman, Jacob},
  title   = {Minimization of {Boolean} Complexity in Human Concept Learning},
  journal = {Nature},
  volume  = {407},
  number  = {6804},
  pages   = {630--633},
  year    = {2000},
  doi     = {10.1038/35036586}
}

@article{geurts2005monotonicity,
  author  = {Geurts, Bart and van der Slik, Frans},
  title   = {Monotonicity and Processing Load},
  journal = {Journal of Semantics},
  volume  = {22},
  number  = {1},
  pages   = {97--117},
  year    = {2005},
  doi     = {10.1093/jos/ffh018}
}

@article{geurts2010scalar,
  author  = {Geurts, Bart and Katsos, Napoleon and Cummins, Chris and Moons, Jonas and Noordman, Leo},
  title   = {Scalar Quantifiers: Logic, Acquisition, and Processing},
  journal = {Language and Cognitive Processes},
  volume  = {25},
  number  = {1},
  pages   = {130--148},
  year    = {2010},
  doi     = {10.1080/01690960902955010}
}

@article{gillie1989disruptive,
  author  = {Gillie, Tony and Broadbent, Donald},
  title   = {What Makes Interruptions Disruptive? {A} Study of Length, Similarity, and Complexity},
  journal = {Psychological Research},
  volume  = {50},
  number  = {4},
  pages   = {243--250},
  year    = {1989},
  doi     = {10.1007/BF00309260}
}

@article{halford1998relational,
  author  = {Halford, Graeme S. and Wilson, William H. and Phillips, Steven},
  title   = {Processing Capacity Defined by Relational Complexity: Implications for Comparative, Developmental, and Cognitive Psychology},
  journal = {Behavioral and Brain Sciences},
  volume  = {21},
  number  = {6},
  pages   = {803--831},
  year    = {1998},
  doi     = {10.1017/S0140525X98001769}
}

@article{hauser2018manipulation,
  author  = {Hauser, David J. and Ellsworth, Phoebe C. and Gonzalez, Richard},
  title   = {Are Manipulation Checks Necessary?},
  journal = {Frontiers in Psychology},
  volume  = {9},
  pages   = {998},
  year    = {2018},
  doi     = {10.3389/fpsyg.2018.00998}
}

@article{haygood1965rule,
  author  = {Haygood, Robert C. and Bourne, Lyle E.},
  title   = {Attribute- and Rule-Learning Aspects of Conceptual Behavior},
  journal = {Psychological Review},
  volume  = {72},
  number  = {3},
  pages   = {175--195},
  year    = {1965},
  doi     = {10.1037/h0021802}
}

@article{hearst1991nothing,
  author  = {Hearst, Eliot},
  title   = {Psychology and Nothing},
  journal = {American Scientist},
  volume  = {79},
  number  = {5},
  pages   = {432--443},
  year    = {1991}
}

@article{hodgetts2006tower,
  author  = {Hodgetts, Helen M. and Jones, Dylan M.},
  title   = {Interruption of the {Tower of London} Task: Support for a Goal-Activation Approach},
  journal = {Journal of Experimental Psychology: General},
  volume  = {135},
  number  = {1},
  pages   = {103--115},
  year    = {2006},
  doi     = {10.1037/0096-3445.135.1.103}
}

@inproceedings{iqbal2005workload,
  author    = {Iqbal, Shamsi T. and Bailey, Brian P.},
  title     = {Investigating the Effectiveness of Mental Workload as a Predictor of Opportune Moments for Interruption},
  booktitle = {CHI '05 Extended Abstracts on Human Factors in Computing Systems},
  pages     = {1489--1492},
  year      = {2005},
  doi       = {10.1145/1056808.1056948}
}

@incollection{jenkins1969stimulus,
  author    = {Jenkins, Herbert M. and Sainsbury, Robert S.},
  title     = {The Development of Stimulus Control through Differential Reinforcement},
  booktitle = {Fundamental Issues in Associative Learning},
  editor    = {Mackintosh, Nicholas J. and Honig, Werner K.},
  pages     = {123--161},
  publisher = {Dalhousie University Press},
  address   = {Halifax},
  year      = {1969}
}

@incollection{jenkins1970feature,
  author    = {Jenkins, Herbert M. and Sainsbury, Robert S.},
  title     = {Discrimination Learning with the Distinctive Feature on Positive or Negative Trials},
  booktitle = {Attention: Contemporary Theory and Analysis},
  editor    = {Mostofsky, David I.},
  pages     = {239--273},
  publisher = {Appleton-Century-Crofts},
  address   = {New York},
  year      = {1970}
}

@article{johnsonlaird2001deduction,
  author  = {Johnson-Laird, Philip N.},
  title   = {Mental Models and Deduction},
  journal = {Trends in Cognitive Sciences},
  volume  = {5},
  number  = {10},
  pages   = {434--442},
  year    = {2001},
  doi     = {10.1016/S1364-6613(00)01751-4}
}

@book{johnsonlaird2006reason,
  author    = {Johnson-Laird, Philip N.},
  title     = {How We Reason},
  publisher = {Oxford University Press},
  address   = {Oxford},
  year      = {2006}
}

@article{johnsonlaird2010models,
  author  = {Johnson-Laird, Philip N.},
  title   = {Mental Models and Human Reasoning},
  journal = {Proceedings of the National Academy of Sciences},
  volume  = {107},
  number  = {43},
  pages   = {18243--18250},
  year    = {2010},
  doi     = {10.1073/pnas.1012933107}
}

@article{johnsonlaird1992propositional,
  author  = {Johnson-Laird, Philip N. and Byrne, Ruth M. J. and Schaeken, Walter},
  title   = {Propositional Reasoning by Model},
  journal = {Psychological Review},
  volume  = {99},
  number  = {3},
  pages   = {418--439},
  year    = {1992},
  doi     = {10.1037/0033-295X.99.3.418}
}

@article{judd2012stimuli,
  author  = {Judd, Charles M. and Westfall, Jacob and Kenny, David A.},
  title   = {Treating Stimuli as a Random Factor in Social Psychology: A New and Comprehensive Solution to a Pervasive but Largely Ignored Problem},
  journal = {Journal of Personality and Social Psychology},
  volume  = {103},
  number  = {1},
  pages   = {54--69},
  year    = {2012},
  doi     = {10.1037/a0028347}
}

@article{just1971negation,
  author  = {Just, Marcel Adam and Carpenter, Patricia A.},
  title   = {Comprehension of Negation with Quantification},
  journal = {Journal of Verbal Learning and Verbal Behavior},
  volume  = {10},
  number  = {3},
  pages   = {244--253},
  year    = {1971},
  doi     = {10.1016/S0022-5371(71)80051-8}
}

@article{kardes2006omission,
  author  = {Kardes, Frank R. and Posavac, Steven S. and Silvera, David and Cronley, Maria L. and Sanbonmatsu, David M. and Schertzer, Susan and Miller, Felicia and Herr, Paul and Chandrashekaran, Murali},
  title   = {Debiasing Omission Neglect},
  journal = {Journal of Business Research},
  volume  = {59},
  number  = {6},
  pages   = {786--792},
  year    = {2006},
  doi     = {10.1016/j.jbusres.2006.01.016}
}

@article{kaup2006negated,
  author  = {Kaup, Barbara and L{\"u}dtke, Jana and Zwaan, Rolf A.},
  title   = {Processing Negated Sentences with Contradictory Predicates: Is a Door That Is Not Open Mentally Closed?},
  journal = {Journal of Pragmatics},
  volume  = {38},
  number  = {7},
  pages   = {1033--1050},
  year    = {2006},
  doi     = {10.1016/j.pragma.2005.09.012}
}

@article{li2008postcompletion,
  author  = {Li, Simon Y. W. and Blandford, Ann and Cairns, Paul and Young, Richard M.},
  title   = {The Effect of Interruptions on Postcompletion and Other Procedural Errors: An Account Based on the Activation-Based Goal Memory Model},
  journal = {Journal of Experimental Psychology: Applied},
  volume  = {14},
  number  = {4},
  pages   = {314--328},
  year    = {2008},
  doi     = {10.1037/a0014397}
}

@article{liu2012complexity,
  author  = {Liu, Peng and Li, Zhizhong},
  title   = {Task Complexity: A Review and Conceptualization Framework},
  journal = {International Journal of Industrial Ergonomics},
  volume  = {42},
  number  = {6},
  pages   = {553--568},
  year    = {2012},
  doi     = {10.1016/j.ergon.2012.09.001}
}

@article{miller1956seven,
  author  = {Miller, George A.},
  title   = {The Magical Number Seven, Plus or Minus Two: Some Limits on Our Capacity for Processing Information},
  journal = {Psychological Review},
  volume  = {63},
  number  = {2},
  pages   = {81--97},
  year    = {1956},
  doi     = {10.1037/h0043158}
}

@article{monk2004recovering,
  author  = {Monk, Christopher A. and Boehm-Davis, Deborah A. and Trafton, J. Gregory},
  title   = {Recovering from Interruptions: Implications for Driver Distraction Research},
  journal = {Human Factors},
  volume  = {46},
  number  = {4},
  pages   = {650--663},
  year    = {2004},
  doi     = {10.1518/hfes.46.4.650.56816}
}

@article{monk2008duration,
  author  = {Monk, Christopher A. and Trafton, J. Gregory and Boehm-Davis, Deborah A.},
  title   = {The Effect of Interruption Duration and Demand on Resuming Suspended Goals},
  journal = {Journal of Experimental Psychology: Applied},
  volume  = {14},
  number  = {4},
  pages   = {299--313},
  year    = {2008},
  doi     = {10.1037/a0014402}
}

@article{neisser1962hierarchies,
  author  = {Neisser, Ulric and Weene, Paul},
  title   = {Hierarchies in Concept Attainment},
  journal = {Journal of Experimental Psychology},
  volume  = {64},
  number  = {6},
  pages   = {640--645},
  year    = {1962},
  doi     = {10.1037/h0042549}
}

@article{newman1980featurepositive,
  author  = {Newman, Joseph P. and Wolff, William T. and Hearst, Eliot},
  title   = {The Feature-Positive Effect in Adult Human Subjects},
  journal = {Journal of Experimental Psychology: Human Learning and Memory},
  volume  = {6},
  number  = {5},
  pages   = {630--650},
  year    = {1980},
  doi     = {10.1037/0278-7393.6.5.630}
}

@article{newstead1984disjunctives,
  author  = {Newstead, Stephen E. and Griggs, Richard A. and Chrostowski, Jay J.},
  title   = {Reasoning with Realistic Disjunctives},
  journal = {Quarterly Journal of Experimental Psychology Section A},
  volume  = {36},
  number  = {4},
  pages   = {611--627},
  year    = {1984},
  doi     = {10.1080/14640748408402182}
}

@article{nieuwland2008negation,
  author  = {Nieuwland, Mante S. and Kuperberg, Gina R.},
  title   = {When the Truth Is Not Too Hard to Handle: An Event-Related Potential Study on the Pragmatics of Negation},
  journal = {Psychological Science},
  volume  = {19},
  number  = {12},
  pages   = {1213--1218},
  year    = {2008},
  doi     = {10.1111/j.1467-9280.2008.02226.x}
}

@article{nosofsky1994replication,
  author  = {Nosofsky, Robert M. and Gluck, Mark A. and Palmeri, Thomas J. and McKinley, Stephen C. and Glauthier, Paul},
  title   = {Comparing Models of Rule-Based Classification Learning: A Replication and Extension of {Shepard, Hovland, and Jenkins (1961)}},
  journal = {Memory \& Cognition},
  volume  = {22},
  number  = {3},
  pages   = {352--369},
  year    = {1994},
  doi     = {10.3758/BF03200862}
}

@article{noveck2001scalar,
  author  = {Noveck, Ira A.},
  title   = {When Children Are More Logical than Adults: Experimental Investigations of Scalar Implicature},
  journal = {Cognition},
  volume  = {78},
  number  = {2},
  pages   = {165--188},
  year    = {2001},
  doi     = {10.1016/S0010-0277(00)00114-1}
}

@article{paas2003measurement,
  author  = {Paas, Fred and Tuovinen, Juhani E. and Tabbers, Huib and Van Gerven, Pascal W. M.},
  title   = {Cognitive Load Measurement as a Means to Advance Cognitive Load Theory},
  journal = {Educational Psychologist},
  volume  = {38},
  number  = {1},
  pages   = {63--71},
  year    = {2003},
  doi     = {10.1207/S15326985EP3801_8}
}

@article{panko1999inspection,
  author  = {Panko, Raymond R.},
  title   = {Applying Code Inspection to Spreadsheet Testing},
  journal = {Journal of Management Information Systems},
  volume  = {16},
  number  = {2},
  pages   = {159--176},
  year    = {1999},
  doi     = {10.1080/07421222.1999.11518250}
}

@misc{panko2016errors,
  author        = {Panko, Raymond R.},
  title         = {What We Don't Know about Spreadsheet Errors Today: The Facts, Why We Don't Believe Them, and What We Need to Do},
  howpublished  = {Proceedings of the EuSpRIG 2015 Conference; arXiv:1602.02601},
  year          = {2016},
  doi           = {10.48550/arXiv.1602.02601}
}

@article{paris1973connectives,
  author  = {Paris, Scott G.},
  title   = {Comprehension of Language Connectives and Propositional Logical Relationships},
  journal = {Journal of Experimental Child Psychology},
  volume  = {16},
  number  = {2},
  pages   = {278--291},
  year    = {1973},
  doi     = {10.1016/0022-0965(73)90167-7}
}

@article{payne1976complexity,
  author  = {Payne, John W.},
  title   = {Task Complexity and Contingent Processing in Decision Making: An Information Search and Protocol Analysis},
  journal = {Organizational Behavior and Human Performance},
  volume  = {16},
  number  = {2},
  pages   = {366--387},
  year    = {1976},
  doi     = {10.1016/0030-5073(76)90022-2}
}

@book{payne1993adaptive,
  author    = {Payne, John W. and Bettman, James R. and Johnson, Eric J.},
  title     = {The Adaptive Decision Maker},
  publisher = {Cambridge University Press},
  address   = {Cambridge},
  year      = {1993}
}

@article{pollatsek1995counterbalanced,
  author  = {Pollatsek, Alexander and Well, Arnold D.},
  title   = {On the Use of Counterbalanced Designs in Cognitive Research: A Suggestion for a Better and More Powerful Analysis},
  journal = {Journal of Experimental Psychology: Learning, Memory, and Cognition},
  volume  = {21},
  number  = {3},
  pages   = {785--794},
  year    = {1995},
  doi     = {10.1037/0278-7393.21.3.785}
}

@article{raaijmakers1999fallacy,
  author  = {Raaijmakers, Jeroen G. W. and Schrijnemakers, Joseph M. C. and Gremmen, Frans},
  title   = {How to Deal with ``The Language-as-Fixed-Effect Fallacy'': Common Misconceptions and Alternative Solutions},
  journal = {Journal of Memory and Language},
  volume  = {41},
  number  = {3},
  pages   = {416--426},
  year    = {1999},
  doi     = {10.1006/jmla.1999.2650}
}

@article{rassin2014featurepositive,
  author  = {Rassin, Eric},
  title   = {Reducing the Feature Positive Effect by Alerting People to Its Existence},
  journal = {Learning \& Behavior},
  volume  = {42},
  number  = {4},
  pages   = {313--317},
  year    = {2014},
  doi     = {10.3758/s13420-014-0148-8}
}

@article{roberge1976exclusive,
  author  = {Roberge, James J.},
  title   = {Reasoning with Exclusive Disjunction Arguments},
  journal = {Quarterly Journal of Experimental Psychology},
  volume  = {28},
  number  = {3},
  pages   = {419--427},
  year    = {1976},
  doi     = {10.1080/14640747608400569}
}

@article{sanbonmatsu1992missing,
  author  = {Sanbonmatsu, David M. and Kardes, Frank R. and Herr, Paul M.},
  title   = {The Role of Prior Knowledge and Missing Information in Multiattribute Evaluation},
  journal = {Organizational Behavior and Human Decision Processes},
  volume  = {51},
  number  = {1},
  pages   = {76--91},
  year    = {1992},
  doi     = {10.1016/0749-5978(92)90005-R}
}

@article{sanbonmatsu2003given,
  author  = {Sanbonmatsu, David M. and Kardes, Frank R. and Houghton, David C. and Ho, Edward A. and Posavac, Steven S.},
  title   = {Overestimating the Importance of the Given Information in Multiattribute Consumer Judgment},
  journal = {Journal of Consumer Psychology},
  volume  = {13},
  number  = {3},
  pages   = {289--300},
  year    = {2003},
  doi     = {10.1207/S15327663JCP1303_10}
}

@article{schroyens2001negations,
  author  = {Schroyens, Walter and Schaeken, Walter and d'Ydewalle, G{\'e}ry},
  title   = {The Processing of Negations in Conditional Reasoning: A Meta-Analytic Case Study in Mental Model and/or Mental Logic Theory},
  journal = {Thinking \& Reasoning},
  volume  = {7},
  number  = {2},
  pages   = {121--172},
  year    = {2001},
  doi     = {10.1080/13546780042000091}
}

@article{shepard1961classifications,
  author  = {Shepard, Roger N. and Hovland, Carl I. and Jenkins, Herbert M.},
  title   = {Learning and Memorization of Classifications},
  journal = {Psychological Monographs: General and Applied},
  volume  = {75},
  number  = {13},
  pages   = {1--42},
  year    = {1961},
  doi     = {10.1037/h0093825}
}

@article{sherman1976negation,
  author  = {Sherman, Mark A.},
  title   = {Adjectival Negation and the Comprehension of Multiply Negated Sentences},
  journal = {Journal of Verbal Learning and Verbal Behavior},
  volume  = {15},
  number  = {2},
  pages   = {143--157},
  year    = {1976},
  doi     = {10.1016/0022-5371(76)90015-3}
}

@article{spector2014exhaustivity,
  author  = {Spector, Benjamin},
  title   = {Global Positive Polarity Items and Obligatory Exhaustivity},
  journal = {Semantics and Pragmatics},
  volume  = {7},
  number  = {11},
  pages   = {1--61},
  year    = {2014},
  doi     = {10.3765/sp.7.11}
}

@article{speier1999interruption,
  author  = {Speier, Cheri and Valacich, Joseph S. and Vessey, Iris},
  title   = {The Influence of Task Interruption on Individual Decision Making: An Information Overload Perspective},
  journal = {Decision Sciences},
  volume  = {30},
  number  = {2},
  pages   = {337--360},
  year    = {1999},
  doi     = {10.1111/j.1540-5915.1999.tb01613.x}
}

@article{speier2003interruptions,
  author  = {Speier, Cheri and Vessey, Iris and Valacich, Joseph S.},
  title   = {The Effects of Interruptions, Task Complexity, and Information Presentation on Computer-Supported Decision-Making Performance},
  journal = {Decision Sciences},
  volume  = {34},
  number  = {4},
  pages   = {771--797},
  year    = {2003},
  doi     = {10.1111/j.1540-5414.2003.02292.x}
}

@article{sweller1988load,
  author  = {Sweller, John},
  title   = {Cognitive Load during Problem Solving: Effects on Learning},
  journal = {Cognitive Science},
  volume  = {12},
  number  = {2},
  pages   = {257--285},
  year    = {1988},
  doi     = {10.1207/s15516709cog1202_4}
}

@article{sweller1994difficulty,
  author  = {Sweller, John},
  title   = {Cognitive Load Theory, Learning Difficulty, and Instructional Design},
  journal = {Learning and Instruction},
  volume  = {4},
  number  = {4},
  pages   = {295--312},
  year    = {1994},
  doi     = {10.1016/0959-4752(94)90003-5}
}

@article{sweller2010interactivity,
  author  = {Sweller, John},
  title   = {Element Interactivity and Intrinsic, Extraneous, and Germane Cognitive Load},
  journal = {Educational Psychology Review},
  volume  = {22},
  number  = {2},
  pages   = {123--138},
  year    = {2010},
  doi     = {10.1007/s10648-010-9128-5}
}

@article{sweller1998architecture,
  author  = {Sweller, John and van Merri{\"e}nboer, Jeroen J. G. and Paas, Fred G. W. C.},
  title   = {Cognitive Architecture and Instructional Design},
  journal = {Educational Psychology Review},
  volume  = {10},
  number  = {3},
  pages   = {251--296},
  year    = {1998},
  doi     = {10.1023/A:1022193728205}
}

@article{sweller2019later,
  author  = {Sweller, John and van Merri{\"e}nboer, Jeroen J. G. and Paas, Fred},
  title   = {Cognitive Architecture and Instructional Design: 20 Years Later},
  journal = {Educational Psychology Review},
  volume  = {31},
  number  = {2},
  pages   = {261--292},
  year    = {2019},
  doi     = {10.1007/s10648-019-09465-5}
}

@article{tian2010negation,
  author  = {Tian, Ye and Breheny, Richard and Ferguson, Heather J.},
  title   = {Why We Simulate Negated Information: A Dynamic Pragmatic Account},
  journal = {Quarterly Journal of Experimental Psychology},
  volume  = {63},
  number  = {12},
  pages   = {2305--2312},
  year    = {2010},
  doi     = {10.1080/17470218.2010.525712}
}

@article{tieu2017disjunctions,
  author  = {Tieu, Lyn and Yatsushiro, Kazuko and Cremers, Alexandre and Romoli, Jacopo and Sauerland, Uli and Chemla, Emmanuel},
  title   = {On the Role of Alternatives in the Acquisition of Simple and Complex Disjunctions in {French} and {Japanese}},
  journal = {Journal of Semantics},
  volume  = {34},
  number  = {1},
  pages   = {127--152},
  year    = {2017},
  doi     = {10.1093/jos/ffw010}
}

@article{trafton2003resume,
  author  = {Trafton, J. Gregory and Altmann, Erik M. and Brock, Derek P. and Mintz, Farilee E.},
  title   = {Preparing to Resume an Interrupted Task: Effects of Prospective Goal Encoding and Retrospective Rehearsal},
  journal = {International Journal of Human-Computer Studies},
  volume  = {58},
  number  = {5},
  pages   = {583--603},
  year    = {2003},
  doi     = {10.1016/S1071-5819(03)00023-5}
}

@article{treisman1985asymmetry,
  author  = {Treisman, Anne and Souther, Janet},
  title   = {Search Asymmetry: A Diagnostic for Preattentive Processing of Separable Features},
  journal = {Journal of Experimental Psychology: General},
  volume  = {114},
  number  = {3},
  pages   = {285--310},
  year    = {1985},
  doi     = {10.1037/0096-3445.114.3.285}
}

@article{wason1959negative,
  author  = {Wason, Peter C.},
  title   = {The Processing of Positive and Negative Information},
  journal = {Quarterly Journal of Experimental Psychology},
  volume  = {11},
  number  = {2},
  pages   = {92--107},
  year    = {1959},
  doi     = {10.1080/17470215908416296}
}

@article{wason1961binary,
  author  = {Wason, Peter C.},
  title   = {Response to Affirmative and Negative Binary Statements},
  journal = {British Journal of Psychology},
  volume  = {52},
  number  = {2},
  pages   = {133--142},
  year    = {1961},
  doi     = {10.1111/j.2044-8295.1961.tb00775.x}
}

@article{wason1965denial,
  author  = {Wason, Peter C.},
  title   = {The Contexts of Plausible Denial},
  journal = {Journal of Verbal Learning and Verbal Behavior},
  volume  = {4},
  number  = {1},
  pages   = {7--11},
  year    = {1965},
  doi     = {10.1016/S0022-5371(65)80060-3}
}

@article{westfall2014power,
  author  = {Westfall, Jacob and Kenny, David A. and Judd, Charles M.},
  title   = {Statistical Power and Optimal Design in Experiments in Which Samples of Participants Respond to Samples of Stimuli},
  journal = {Journal of Experimental Psychology: General},
  volume  = {143},
  number  = {5},
  pages   = {2020--2045},
  year    = {2014},
  doi     = {10.1037/xge0000014}
}

@article{wood1986complexity,
  author  = {Wood, Robert E.},
  title   = {Task Complexity: Definition of the Construct},
  journal = {Organizational Behavior and Human Decision Processes},
  volume  = {37},
  number  = {1},
  pages   = {60--82},
  year    = {1986},
  doi     = {10.1016/0749-5978(86)90044-0}
}
```

## 14. Revisión del material en español (15 de noviembre de 2026)

Las secciones 2 a 10 se escribieron leyendo los textos en inglés. El investigador indica que **la versión española (`text_es`, `value_es`) es la vigente** y la única que se va a tocar por ahora; el resto de idiomas se actualizará más adelante. Esta sección repite la revisión sobre el español, oración por oración.

### 14.1 Estructura de las notas: tríadas y oraciones que no son evidencia

El planteamiento del investigador: cada nota contiene las oraciones que dan la evidencia de una tríada (una conjunción, una disyunción y una negación) en Fácil, o de dos tríadas en Difícil, mezcladas con oraciones que no sirven para juzgar ninguna regla (desde #60, oraciones afines).

| Condición | Tríadas | Oraciones por nota | Oraciones que no son evidencia | Palabras por nota (es) |
|---|---|---|---|---|
| E_NI | 1 (R1–R3) | 5–6 | 2 | 64–98 |
| E_I | 1 (R4–R6) | 5–8 | 2 (más 2–3 de la otra tríada en IntPhD) | 68–117 |
| D_NI | 2 (R1–R6) | 7–9 | 2 | 103–149 |
| D_I | 2 (R1–R6) | 7–10 | 2 | 108–154 |

Hallazgos:

1. **Todas las notas tienen exactamente dos oraciones que no son evidencia**, en Fácil y en Difícil. No crecen con el número de tríadas: es alrededor de un tercio de la nota en Fácil y entre un quinto y un cuarto en Difícil.
2. **Una tríada no son tres oraciones.** La evidencia de una conjunción ocupa una o dos oraciones según el caso (IntPhD R1 siempre dos: inicio y fin; IntPhD R4, Prof R1, Prof R4 y SpinOff R4, una o dos), y una regla que se incumple por omisión no tiene ninguna. Por eso una tríada ocupa entre dos y cinco oraciones.
3. **Las tres notas de IntPhD en E_I llevan oraciones de la tríada inactiva** (las fechas de inicio y fin de R1 y, en un caso, el tema de tesis de R2). Funcionan como oraciones de más que no son evidencia: esas notas tienen cuatro o cinco oraciones que no sirven para ninguna regla activa, frente a dos en el resto. No ocurre en Prof ni en SpinOff, ni en E_NI.
4. **Dos oraciones que no son evidencia contienen cifras** que recuerdan a una regla: «El presupuesto solicitado asciende a 5.400 EUR» (1_E_NI 1.2) y «El presupuesto inicial aprobado asciende a 180.000 EUR» (3_E_I 3.1, junto a la cuantificación de mercado de R5). Las demás hablan del entorno (cafetería, edificio, aparcamiento).
5. **Errata**: «Mi metodología docente se basa en la los libros de texto» (2_E_NI 2.2).

### 14.2 Lo que se mantiene de la auditoría en inglés

- **R6 de IntPhD en 1_D_NI**: en español ocurre lo mismo. Los casos 1.1 y 1.3 no dicen nada de publicaciones previas con el grupo; los otros expedientes sí («No he colaborado previamente en ninguna publicación con los investigadores del grupo de destino»).
- **R5 de Prof**: «al menos dos trabajos en una revista indexada o en un congreso indexado». Las notas dicen «congresos internacionales», no «indexados», y tres casos tienen publicaciones de los dos tipos.
- **Negaciones**: «no debe basarse exclusivamente en métodos de enseñanza tradicionales no digitales» (dos elementos negativos) y «no debe presentar la propuesta con menos de dos socios» (negación más cuantificador decreciente) se conservan en español.
- **Ambigüedades**: «transparencias proyectadas» (2_D_I 2.3), «doctor en Ciencia de Datos» (2_D_I 2.2), «800 unidades anuales como clientes potenciales» (3_D_I 3.1), «un equipo de investigadores español» sin «exclusivamente» (R3 de IntPhD).
- Los recuentos de incumplimientos, de omisiones y contradicciones y la posición de los casos que se aprueban no dependen del idioma.

### 14.3 Pulido de reglas y notas (#60, 19 de noviembre de 2026)

Tras #46, #47, #48 y #59, #60 corrige cinco clases de problemas del material español: términos distintos en la regla y en la nota, términos de la evidencia que inducían a error sin estar anotados, redacciones que no coinciden con la forma lógica, pistas y desequilibrios ajenos a la manipulación, y oraciones que no eran evidencia y, en la mitad de los casos, no se parecían a la de ninguna regla. Los demás idiomas siguen con los textos anteriores.

**Reglas.** 13 de las 18 cambian de redacción con tres criterios: indicativo en todas (las seis negaciones decían «no debe»), los mismos términos que las notas y un conectivo visible que coincide con la forma («y» o «tanto… como» en las conjunciones, «o» en las disyunciones y en ninguna otra regla, «no» en las negaciones). Las dobles negaciones de R3 de Prof y de R3 de SpinOff se conservan.

| Convocatoria | Regla | Forma | Redacción española vigente |
|---|---|---|---|
| IntPhD | R1 | ∧ | El plan de trabajo especifica tanto una fecha de inicio como una fecha de finalización de la estancia de investigación. |
| IntPhD | R2 | ∨ | La tesis doctoral del solicitante pertenece al ámbito de la Informática o al de la Ingeniería. |
| IntPhD | R3 | ¬ | El grupo de investigación de destino no está compuesto exclusivamente por investigadores de instituciones de un solo país. |
| IntPhD | R4 | ∧ | El plan de trabajo identifica un recurso de investigación disponible en la institución de destino y no disponible en la universidad de origen del solicitante. |
| IntPhD | R5 | ∨ | Se especifica un entregable concreto esperado de la estancia: una publicación o un conjunto de datos. |
| IntPhD | R6 | ¬ | El solicitante no tiene publicaciones previas en coautoría con miembros del grupo de destino. |
| Prof | R1 | ∧ | El solicitante acredita al menos tres años y al menos 120 horas de docencia universitaria. |
| Prof | R2 | ∨ | El solicitante es doctor en Informática o en alguna rama de la Ingeniería. |
| Prof | R3 | ¬ | La metodología docente del solicitante no se basa exclusivamente en métodos de enseñanza tradicionales no digitales. |
| Prof | R4 | ∧ | El solicitante ha participado en un proyecto de investigación y dicho proyecto recibió financiación externa en los últimos cinco años. |
| Prof | R5 | ∨ | El solicitante ha publicado al menos dos trabajos, cada uno en una revista indexada o en un congreso indexado. |
| Prof | R6 | ¬ | La experiencia profesional del solicitante no se desarrolla exclusivamente en el entorno académico. |
| SpinOff | R1 | ∧ | La propuesta incluye tanto una descripción del producto mínimo viable como un plan de negocio. |
| SpinOff | R2 | ∨ | La propuesta incluye al menos una forma de protección de la tecnología: una solicitud de patente o un registro de software. |
| SpinOff | R3 | ¬ | La propuesta no cuenta con menos de dos socios externos a la universidad. |
| SpinOff | R4 | ∧ | La propuesta identifica al menos un competidor y describe una ventaja diferenciadora. |
| SpinOff | R5 | ∨ | La propuesta cuantifica el mercado objetivo en términos de ingresos anuales o número de clientes potenciales. |
| SpinOff | R6 | ¬ | El personal investigador del plan de contratación no está compuesto exclusivamente por perfiles sénior (de nivel postdoctoral en adelante). |

**R5 de Prof en forma distributiva.** «Sumando revistas indexadas y congresos indexados» admitía la lectura «hacen falta los dos tipos», con la que R5 se incumpliría en 2_E_I 2.1 y 2_D_I 2.1, que se aprueban y citan solo revistas. «Cada uno en una revista indexada o en un congreso indexado» recupera la «o», cuenta juntos los dos tipos y deja R5 con la misma estructura que R5 de IntPhD y R2 de SpinOff: «al menos N» seguido de una disyunción. Una lectura exclusiva de la «o» se aplica ahora a cada trabajo y no al conjunto, así que una nota con artículos y comunicaciones ya no la incumple: el riesgo de la sección 2.4 desaparece.

**Caso interrumpido de Prof emparejado.** Cada set va con una condición de interrupción distinta según la versión (ADR 0003), así que el caso 2 tiene ahora la misma composición en los dos sets, como ya ocurría en IntPhD:

| Caso | Antes | Ahora |
|---|---|---|
| 2_E_I 2.2 (interrumpido) | R4 contradicción, R5 contradicción | R4 omisión, R6 contradicción (como 2_E_NI 2.2: ∧ por omisión, ¬ por contradicción) |
| 2_E_I 2.3 | R6 contradicción | R5 contradicción |
| 2_D_NI 2.2 (interrumpido) | R4 omisión, R5 contradicción, R6 contradicción | R4, R5 y R6 por contradicción |
| 2_D_I 2.2 (interrumpido) | R2, R4 y R5 por contradicción | R4, R5 y R6 por contradicción |
| 2_D_I 2.3 | R1 omisión, R3 contradicción, R6 contradicción | R1 omisión, R2 contradicción, R3 contradicción |

El tipo del incumplimiento de R4 se intercambia entre 2_E_I 2.2 y 2_D_NI 2.2, así que los totales no cambian: 51 incumplimientos, 18 por omisión, y el cruce forma × tipo de la sección 2.3 sigue igual (∧ 13 omisiones y 2 contradicciones, ∨ 5 y 13, ¬ 0 y 18). Por set, las omisiones quedan 9 y 9 (antes, 10 y 8). Por convocatoria: IntPhD 4 omisiones y 12 contradicciones, Prof 3 y 14, SpinOff 11 y 7.

**Notas.**

1. **Dos oraciones afines por nota.** La oración que hablaba del entorno desaparece: cada nota tiene dos oraciones afines, cada una afín a una regla del expediente: una sugiere que su regla se incumple y la otra que se cumple, y apuntan a reglas distintas. En cada convocatoria, regla y dificultad hay exactamente una afín de cada sentido, así que cada forma lógica tiene 24 afines, 12 de cada sentido. Cada afín apunta a una regla que se cumple con su propia evidencia, salvo en los 6 casos Fácil con una sola regla cumplida, donde la afín que sugiere incumplimiento apunta a la regla contradicha (una negación en los seis). El campo `akinLure` de cada oración lo registra.
2. **Fechas.** Las estancias de IntPhD pasan a 2028 y la financiación que hace cumplir R4 de Prof es de 2024 o 2025.
3. **Evidencia negada.** Las contradicciones de reglas afirmativas se expresan con lo que la solicitud hace, no con frases negadas: la evidencia negada queda en R4 y R6 de IntPhD (12 oraciones, antes 18).
4. **Repetición.** Ninguna oración de evidencia aparece idéntica en más de dos notas, ni ninguna afín en más de una. Los casos interrumpidos de IntPhD Difícil ya no son gemelos.
5. **Longitud.** Con las afines en el lugar de las oraciones sobre el entorno, las notas Fácil tienen de 67 a 102 palabras y las Difícil, de 103 a 160.

## 15. Respaldo bibliográfico del planteamiento

Qué fuentes sostienen cada pieza del diseño. Se usa la misma convención: [V] resumen o texto verificado; [B] solo datos bibliográficos o descripción de segunda mano.

| Pieza del diseño | Qué la respalda | Fuentes |
|---|---|---|
| **La interrupción modera el efecto de la dificultad** (hipótesis central) | En dos experimentos de toma de decisiones, las interrupciones mejoraron el rendimiento en tareas simples y lo empeoraron en tareas complejas; los autores lo explican porque la interrupción quita tiempo, genera presión temporal y lleva a la sobrecarga de información. Es el antecedente más directo. | Speier, Valacich & Vessey (1999) [V]; Speier, Vessey & Valacich (2003) [V] |
| **Interrupciones en trabajo de oficina realista** | Tareas realistas de edición de texto en una oficina simulada, manipulando la frecuencia y la complejidad de las interrupciones. Con trabajo interrumpido se registran más estrés, frustración, presión temporal y esfuerzo. | Zijlstra, Roe, Leonova & Krediet (1999) [V, resumen parcial]; Mark, Gudith & Klocke (2008) [V] |
| **Tiempo fijo de 180 s** | Con el tiempo constante, más reglas significa menos tiempo por regla, y la interrupción resta tiempo útil: es el mecanismo de presión temporal que proponen Speier et al. Bajo presión temporal, quienes deciden cambian a estrategias más rápidas y examinan menos información. | Speier et al. (1999) [V]; Payne, Bettman & Johnson (1988) [B: el efecto de la presión temporal procede de descripciones de segunda mano] |
| **Dificultad como número de tríadas (3 frente a 6 reglas)** | La carga intrínseca depende del número de elementos que se procesan a la vez; el foco de atención sostiene 3–5; la complejidad de los experimentos de Speier se manipuló también con la cantidad de información. | Sweller, van Merriënboer & Paas (2019) [V]; Cowan (2001, 2010) [V]; Halford, Wilson & Phillips (1998) [V] |
| **Tríadas con una conjunción, una disyunción y una negación** | Cada forma tiene un coste distinto y documentado: la negación alarga la verificación; la disyunción exige más modelos mentales que la conjunción. Poner una regla de cada forma en cada tríada reparte esos costes por igual, que es la lógica del emparejamiento. | Wason (1959, 1961) [V]; Johnson-Laird, Byrne & Schaeken (1992) [V]; Johnson-Laird (2001, 2010) [V] |
| **Oraciones afines** | Quien lee con un objetivo usa señales de relevancia para localizar los fragmentos que sirven a ese objetivo; la información interesante pero irrelevante perjudica el rendimiento (efecto de los detalles seductores) y cuenta como carga extrínseca. Las oraciones afines obligan a buscar la evidencia en lugar de encontrarla ya aislada. | McCrudden & Schraw (2007) [V]; Sundararajan & Adesope (2020) [B: resultado conocido por la nota de prensa de la universidad]; Rey (2012) [B]; Sweller et al. (2019) [V] |
| **Coste de reanudar tras una interrupción** | Memoria para metas y *problem state*: lo que se pierde es el estado intermedio de la tarea. | Altmann & Trafton (2002) [V]; Borst, Taatgen & van Rijn (2010, 2015) [V]; Monk, Trafton & Boehm-Davis (2008) [V] |

**Lo que la literatura no cubre**, y que por tanto es aportación propia del diseño y no algo validado: (a) la combinación concreta de tríadas de formas lógicas con oraciones afines en una tarea de verificación de reglas contra texto libre; (b) cuántas oraciones afines son adecuadas, o si deben crecer con el número de tríadas; (c) el efecto de la interrupción según la forma lógica de la regla en curso. Los detalles seductores se han estudiado en aprendizaje, no en verificación de reglas, así que ese respaldo es por analogía.

### Referencias añadidas

- Mark, G., Gudith, D., & Klocke, U. (2008). The cost of interrupted work: more speed and stress. *Proceedings of CHI 2008*, 107–110. https://doi.org/10.1145/1357054.1357072
- McCrudden, M. T., & Schraw, G. (2007). Relevance and goal-focusing in text processing. *Educational Psychology Review*, 19(2), 113–139. https://doi.org/10.1007/s10648-006-9010-7
- Payne, J. W., Bettman, J. R., & Johnson, E. J. (1988). Adaptive strategy selection in decision making. *Journal of Experimental Psychology: Learning, Memory, and Cognition*, 14(3), 534–552. https://doi.org/10.1037/0278-7393.14.3.534
- Rey, G. D. (2012). A review of research and a meta-analysis of the seductive detail effect. *Educational Research Review*, 7(3), 216–237. https://doi.org/10.1016/j.edurev.2012.05.003
- Sundararajan, N., & Adesope, O. (2020). Keep it coherent: A meta-analysis of the seductive details effect. *Educational Psychology Review*, 32(3), 707–734. https://doi.org/10.1007/s10648-020-09522-4
- Zijlstra, F. R. H., Roe, R. A., Leonova, A. B., & Krediet, I. (1999). Temporal factors in mental work: Effects of interrupted activities. *Journal of Occupational and Organizational Psychology*, 72(2), 163–185. https://doi.org/10.1348/096317999166581
