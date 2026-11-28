# Reglas encadenadas, panel en el orden guardado y marcado en orden

Las seis reglas de cada convocatoria forman una cadena: al juzgar una regla se obtiene un **valor heredado**, un dato que la nota no dice y que la regla siguiente necesita. El panel de reglas deja de barajarse por participante y caso: muestra las reglas en el orden en que están guardadas en el material, igual para todos. Y se marca en orden: una regla solo se puede marcar cuando todas las anteriores tienen marca. Una marca ya puesta se puede revisar en cualquier momento, y revisarla no vuelve a bloquear las reglas posteriores.

- **Por qué se encadenan las reglas.** Con seis reglas independientes, cada una se juzga con una oración de la nota y se olvida en cuanto se marca. Un expediente Difícil tiene el doble de reglas que uno Fácil, pero lo que el participante sostiene en la cabeza en cada momento es lo mismo: una regla y una oración. Lo que cambia entre niveles es el volumen de trabajo y la prisa, no la carga de memoria, y un revisor puede objetar que el experimento manipula la presión temporal y no la carga cognitiva. Con la cadena, Fácil (R1–R3) tiene un valor heredado pendiente en cada momento, y Difícil (R1–R6), en el que R5 vuelve a necesitar el valor de R1, tiene dos desde R2. El diseño completo está en [#92](https://github.com/mgrmanu10/tasks_experiment/issues/92).
- **Por qué el panel deja de barajarse.** La cadena se recorre hacia delante: R2 usa el valor de R1, R3 el de R2, etc. Un panel barajado pondría la cadena en otro orden en cada caso, y el participante tendría que reordenarla antes de empezar, una carga que no es la que se quiere medir y que variaría de un participante a otro. El barajado existía para que no se aprendiera una correspondencia fija entre la posición en el panel y el lugar de la evidencia en la nota; esa correspondencia sigue sin poder aprenderse, porque las oraciones de evidencia de cada nota siguen en un orden distinto en cada caso.
- **Por qué se marca en orden.** La primera marca de un caso es siempre la de R1. La interrupción del jefe salta tras la primera marca del caso 2 (ADR 0001), así que encuentra a todos los participantes en el mismo punto: con V1 en la cabeza y 2 juicios pendientes en Fácil o 5 en Difícil. Con el marcado libre, cada participante podría estar en un punto distinto de la cadena al ser interrumpido.

Todas las reglas están a la vista desde el principio: las bloqueadas se leen igual, con los controles desactivados, y se distingue la que toca. No se oculta nada. El participante puede volver a la nota y deducir de nuevo un valor heredado en lugar de recordarlo; no se impide ni se mide.

El marcado en orden no supone 3 o 6 reglas: el calentamiento se marca igual, con su 1 regla en el expediente Fácil y sus 8 en el Difícil, sin cadena ni tríadas.

## Opciones descartadas

- **Mostrar solo la regla que toca y ocultar las demás.** Forzaría el orden igual que el bloqueo, pero el participante no vería qué le espera ni podría releer una regla ya marcada, y las marcas dejarían de estar a la vista.
- **Panel en orden, pero marcado libre.** No garantiza que la primera marca sea la de R1, y la interrupción dejaría de encontrar a todos en el mismo punto.
- **Bloquear las reglas posteriores al revisar una marca anterior.** Obligaría a volver a marcar reglas ya juzgadas que no han cambiado, y perdería marcas que el participante puso con su criterio.

## Consecuencias

- `Panel_Position` de `case_rules.csv` es el orden guardado en el material, empezando en 1. La exportación ya no recalcula el barajado, y `src/lib/shuffle.ts` desaparece.
- En las sesiones recogidas con el material anterior, el panel sí estaba barajado por (participante, caso) y se marcaba en cualquier orden. Sus exportaciones de entonces dan el hueco barajado; una exportación nueva de una de esas sesiones daría el orden guardado, que no es el que vio el participante. No hay que mezclarlas en un análisis de posición.
- En el material actual, el orden guardado es el que escribió `generate_dossiers.js`, barajado por expediente. El material de las reglas encadenadas las guardará en el orden de la cadena.
- No cambian el registro de eventos de marca, la puntuación ni el veredicto. Una marca cambiada sigue registrándose como revisión de marca (`Mark_Revisions`).
- El paso 3 del tutorial en español deja de decir que las reglas se muestran en un orden distinto en cada caso. Los demás idiomas siguen diciéndolo hasta la traducción.
