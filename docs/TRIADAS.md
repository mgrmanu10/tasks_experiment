# Tríadas y notas experimentales

Cada convocatoria tiene dos tríadas en el orden conjunción, disyunción y negación.
Fácil usa R1–R3. Difícil añade R4–R6. Cada regla se juzga por separado. El dato
que se obtiene al resolver una regla sigue disponible aunque esa regla falle.
R5 necesita tanto el dato de R1 como el de R4.

## Qué hay que comprobar

| Regla | IntPhD | Prof | SpinOff |
|---|---|---|---|
| R1 · Y | Oferta de alojamiento por la duración exacta de la estancia y visto bueno de la comisión correspondiente. | Certificado de docencia y guía docente del área con más créditos. | Horas semanales y función de quien tiene más participaciones. |
| R2 · O | El permiso de ausencia o la licencia de la escuela cubre por sí solo toda la estancia. | En el área con más créditos, doctorado o acreditación vigente al inicio del contrato. | Certificado de invención o de autoría de software a nombre de quien tiene más participaciones, expedido por la entidad titular. |
| R3 · NO | Quien dirige la tesis no dirige el grupo de destino. | El contrato no termina después de que venza la acreditación presentada, sea del área que sea. | La entidad titular no figura entre los socios externos. |
| R4 · Y | Reserva y curso de seguridad superado para el equipo autorizado por quien dirige el grupo de destino. | Carta firmada por quien dirige el proyecto y financiación hasta el último día del contrato incluido. | Firma de quien dirige las pruebas y ficha de un lote con tantas unidades como socios externos. |
| R5 · O | Se pide la diferencia entre meses de estancia y de acceso o esa diferencia más una mensualidad de instalación, sin justificante adicional. | Quien dirige el proyecto es coautor de un artículo del área con más créditos o avala uno de esa área. | Quien tiene más participaciones y quien dirige las pruebas firman juntos el plan de contratación o juntos el anexo. |
| R6 · NO | Las mensualidades solicitadas no superan las avaladas. | El total de artículos enumerados de todas las áreas no supera el registro de la biblioteca. | Las contrataciones previstas no superan las mesas disponibles. |

En IntPhD se cuentan los cambios de mes y se ignoran los días. Por ejemplo,
del 25 de septiembre al 2 de noviembre transcurren dos meses según la regla.
En Prof se conservan el día y el mes al sumar años y se admite la igualdad
de fechas. En SpinOff las firmas de documentos distintos no se combinan.

## Dos oraciones afines por nota

Las 36 notas muestran **exactamente dos** oraciones afines cada una, también
en las traducciones. Una sugiere incumplimiento y la otra cumplimiento de
otra regla activa. Hay 72 por idioma. En cada convocatoria, cada regla recibe
dos de cada sentido en Fácil y una de cada sentido en Difícil. El participante
lee las dos dentro de la nota, sin etiquetas.

Las pruebas resuelven primero la nota española completa. Después repiten el
cálculo con copias en memoria que omiten una afín, la otra o ambas. Las
condiciones, los valores heredados y los incumplimientos deben ser idénticos.
Ocho afines apuntan a reglas incumplidas por omisión. En el piloto interesa
comprobar si los lectores las confunden con la evidencia que falta.

## Cobertura y límites

- En cada convocatoria hay ejemplos en que se cumplen las dos condiciones
  de cada conjunción y ejemplos en que falla cada una por separado.
- Para cada disyunción activa, los tres casos de cada expediente cubren solo
  la primera vía, solo la segunda y ninguna. La regla admite cualquiera de
  las dos. Los casos no permiten distinguir una lectura inclusiva de una
  exclusiva cuando ambas vías son compatibles.
- R3 tiene los dos resultados en cada convocatoria. R6 incluye cantidades
  por debajo, iguales y por encima del límite. En los 18 casos difíciles
  se comprueba que cambiar por separado cada entrada de R5 puede invertir
  su marca.
- Respecto a la [revisión auditada en #120](https://github.com/mgrmanu10/tasks_experiment/issues/120#issuecomment-7884864082)
  cambian 28 marcas en 14 casos. Se conserva el número de incumplimientos de
  cada caso y el total por regla y tipo de cada expediente. De las 162 marcas,
  111 son aptas, 16 son omisiones y 35 son contradicciones. Se mantienen los
  36 veredictos, con 12 aprobaciones y 24 rechazos.

En los cuatro casos candidatos a interrupción de cada versión, R1 y R2
presentan una vez cada combinación de marcas. Invertir R1 para acertar R2
funciona en 4 de 8 candidatos entre ambas versiones, frente a los 8 anteriores.
En los difíciles de IntPhD y Prof, copiar R4 para responder R5 acierta en 8
de 12 casos, frente a 12 antes. En SpinOff difícil se pasa de 2 a 4 de 6.

Quedan coincidencias exactas al agrupar los seis casos de cada convocatoria
y nivel. La tabla enumera las parejas que siempre tienen la misma marca.

| Convocatoria | Fácil | Difícil |
|---|---|---|
| IntPhD | R1 = R2 | R2 = R6 y R3 = R5. R1 siempre se cumple. |
| Prof | R1 = R3 | R3 = R6 |
| SpinOff | Ninguna | R1 = R3 y R4 = R6 |

Los ocho candidatos a interrupción siguen siendo rechazos. R1 falla en los
cuatro fáciles y se cumple en los cuatro difíciles. En SpinOff difícil solo
se aprueba el segundo caso de cada expediente. Estos patrones permiten
anticipar algunas respuestas. Su efecto en participantes queda por medir.

## Reproducir los controles

Ejecuta `npm test` desde `arstotzka`. Los lectores de `src/chain-*.test.js`
deducen las soluciones del texto español antes de compararlas con la clave.
Las pruebas de localización comprueban que se muestran las notas completas
en los cinco idiomas y cotejan nombres, tratamientos, fechas y cantidades.
También comprueban que un umbral de longitud en palabras no separa las
aprobaciones de los rechazos dentro de una convocatoria y nivel. Quedan
pendientes la revisión lingüística por hablantes nativos y el piloto.
