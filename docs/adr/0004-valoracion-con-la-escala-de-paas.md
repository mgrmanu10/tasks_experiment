# Valoración del esfuerzo mental con la escala de Paas

Después de cada veredicto, el participante valora el esfuerzo mental que le ha exigido el caso en la escala de nueve puntos de Paas (1992): teclea un número de 1 («esfuerzo mental muy, muy bajo») a 9 («esfuerzo mental muy, muy alto»), con las nueve etiquetas a la vista. Los tres relojes están parados mientras se pregunta. La columna se llama `Mental_Effort`.

Hasta el 21 de noviembre de 2026, la plataforma preguntaba ya por el esfuerzo mental, pero con una escala propia de 0 (ninguno) a 10 (extremo) que solo etiquetaba los extremos. Era un instrumento sin validar, y el artículo solo podía citar a Paas «in the spirit of». La escala de Paas es la medida subjetiva habitual en la investigación sobre carga cognitiva, tiene fiabilidad publicada (alfa de Cronbach de 0,90 y 0,82 en Paas, van Merriënboer y Adam, 1994) y es la que usan otros conjuntos de datos con los que se quiere comparar, como CLARE (Bhatti et al., 2024).

## Opciones descartadas

- **Mantener la escala de 0 a 10**, por coincidir con los deslizadores del NASA-TLX y pensando en los modelos que estimarán la carga. No aporta nada a esos modelos: la conversión entre 1–9 y 0–10 es lineal, la valoración (un ítem, por caso) y el NASA-TLX (seis subescalas, por expediente) no son el mismo objetivo, y el NASA-TLX que se analiza ya está reescalado a 0–100.
- **De 1 a 9 con etiquetas solo en los extremos.** En el instrumento original cada categoría lleva su etiqueta; quitar siete lo convierte otra vez en una escala propia.
- **Nueve botones en lugar de un número tecleado.** El participante ya teclea el número, y en el original da un número. Se mantiene para no cambiar la forma de responder.
- **Usar una traducción española ya publicada.** No hay una adaptación validada. Las dos versiones encontradas (Málaga: Rudolphi Solero, 2022, y Sendra-Portero et al., 2026; México: Camberos-Barraza et al., 2023) no describen cómo se tradujeron y se apartan del original en los puntos 4 a 6. Se usa una traducción literal propia, con el mismo orden de palabras en los nueve puntos.

## Consecuencias

- Las valoraciones de 0 a 10 y las de 1 a 9 no se mezclan. Las exportaciones anteriores llevan `Likert_Case_10` y las nuevas, `Mental_Effort`; la base de datos no guarda con qué escala se dio cada valoración, así que hay que reiniciarla antes de recoger datos.
- La columna de la base de datos sigue llamándose `likert_scale_case_10`. Cambiarle el nombre con `prisma db push` borraría los datos.
- La pregunta sigue siendo por el esfuerzo que el caso «ha exigido», como en el Stage 1 del Registered Report. El ítem de Paas pregunta por el esfuerzo *invertido*: quien lo cambie tiene que cambiarlo también en el registro.
- Las etiquetas en español, alemán, italiano y francés son traducciones propias sin validar. El artículo debe decirlo si las sesiones no se hacen en inglés.
- El NASA-TLX no cambia: sus deslizadores van de 0 a 10 y se reescalan a 0–100.
