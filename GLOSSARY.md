# Experimento de tareas

Plataforma del experimento de laboratorio en el que cada participante, en el papel de personal administrativo, revisa expedientes contra las reglas de una convocatoria bajo distintas condiciones de dificultad e interrupción.

## Lenguaje

### Diseño del experimento

**Convocatoria**:
Cada una de las tres convocatorias del experimento (IntPhD, Prof, SpinOff), con sus propias reglas.
_Evitar_: call, topic, tema

**Condición**:
Combinación de dificultad (Fácil o Difícil) e interrupción (sin interrupciones, NI, o con interrupciones, I): E_NI, E_I, D_NI o D_I.

**Expediente**:
Tres casos de una convocatoria bajo una condición, con un presupuesto de 180 s compartido entre ellos.
_Evitar_: dossier, sesión

**Nombre en clave**:
Código con el que el participante ve un expediente: «Exp», el número de la convocatoria, un nombre en inglés (un mamífero en IntPhD, una planta en Prof, un color en SpinOff) y la convocatoria. Indica la convocatoria, pero nunca la condición: el nombre se asigna sin ninguna regla, y solo el experimentador tiene la tabla que lo traduce.
_Evitar_: nombre visible

**Caso**:
Una solicitud que el participante aprueba o rechaza tras juzgar cada regla.

**Bloque**:
Los tres expedientes de una misma condición, uno por convocatoria.
_Evitar_: sesión

**Tríada**:
Tres reglas de una convocatoria: una conjunción, una disyunción y una negación. Cada convocatoria tiene dos (R1–R3 y R4–R6); un expediente Fácil usa una y uno Difícil, las dos.
_Evitar_: subconjunto de reglas

**Oración de evidencia**:
Oración de la nota de un caso que sirve para juzgar una regla activa en ese expediente.

**Oración de ruido**:
Oración de la nota de un caso que no sirve para juzgar ninguna regla activa en ese expediente. Es siempre afín a una regla: se parece a su evidencia sin serlo y nunca cambia el veredicto. Cada nota tiene dos, una de cada sentido, que apuntan a reglas distintas.
_Evitar_: relleno, humo, basura, señuelo

**Sentido de una oración de ruido**:
Lo que la oración de ruido sugiere de su regla: que se incumple o que se cumple. La que sugiere incumplimiento provoca una falsa alarma si el participante la toma por la evidencia de la regla; la que sugiere cumplimiento, solo si la toma por la evidencia, la descarta y deja de buscar.
_Evitar_: dirección, polaridad

**Versión**:
Grupo de contrabalanceo de un participante (A o B), que determina en qué juego de expedientes de cada dificultad se le interrumpe. La condición de interrupción de un expediente depende de la versión, no del expediente.

**Jefe**:
Papel que asigna cada expediente y envía las interrupciones por Microsoft Teams.
_Evitar_: supervisor

**Interrupción**:
Mensaje urgente del jefe, en un bloque I, que ordena dejar el caso en curso y pasar a otro expediente. Provoca una suspensión.
_Evitar_: interleave (para el mensaje; Interleaving es el nombre de la condición)

### Trabajo sobre los expedientes

**Suspensión**:
Dejar un expediente sin terminar al confirmar otro. El expediente conserva su caso en curso, sus marcas y su tiempo, y se reanuda más tarde en ese mismo punto.
_Evitar_: interrupción, abandono

**Cambio cancelado**:
Elegir otro expediente y cancelar la confirmación. No es una suspensión: el tramo en curso continúa.
_Evitar_: suspensión cancelada

**Tramo**:
Periodo continuo de trabajo sobre un caso. Una suspensión cierra el tramo, y volver al caso abre uno nuevo.
_Evitar_: lap, vuelta

**Sesión del participante**:
Lo que el participante está haciendo en el panel en cada momento (trabajar en un caso, dar la valoración 0–10, elegir otro expediente, responder el NASA-TLX) y los tres relojes que dependen de ello: el del experimento, el del expediente y el del caso. Los relojes miden hora real.
_Evitar_: «sesión» a secas, que no nombra ni un expediente ni un bloque

### Medidas

**Valoración 0–10**:
Carga cognitiva que el participante declara al terminar cada caso, de 0 (ninguna) a 10 (extrema).
_Evitar_: likert, puntuación

**Precisión**:
Proporción de reglas, o de casos, juzgados correctamente.
_Evitar_: puntuación

**Tiempo de reanudación**:
Tiempo desde el inicio de un tramo posterior a una suspensión hasta la primera acción en el caso. Es la medida principal del coste de una interrupción.
_Evitar_: resumption lag (en textos en español)
