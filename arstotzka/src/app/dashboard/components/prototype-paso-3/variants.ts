/**
 * PROTOTIPO (#108), desechable: tres versiones cortas del paso 3 del tutorial en español,
 * en el modal del tutorial, en /dashboard?tutorial=1&variant=A|B|C|actual. Vive en la rama
 * prototype/paso-3-tutorial y no se fusiona: la versión que gane se escribe de nuevo en
 * i18n.ts, con sus pruebas.
 *
 * Los textos usan el formato de tutorialStepBlocks («- » abre un punto de lista), salvo los
 * desplegables de B, que el modal de hoy no sabe pintar.
 */
import { TRANSLATIONS } from '../../../../lib/i18n'

export type Step3Page = string

export type Step3Variant = {
  key: string
  name: string
  /** Qué se quita y qué se cuenta de otra forma, para el panel del prototipo. */
  summary: string
  /** Las páginas del modal que ocupa el paso 3: una en A, B y la actual, tres en C. */
  pages: Step3Page[]
  /** Solo B: secciones plegadas bajo el texto visible. */
  folds?: { title: string; text: string }[]
}

// Las convenciones que deciden algún caso, fundidas: las 16 de hoy, sin las que solo
// definen un término (la acreditación, la incubadora, las personas promotoras).
const CONVENTIONS = `- Con «o», basta con que se cumpla una de las dos partes.
- Dos nombres distintos son dos personas, entidades o áreas distintas, y ninguna área incluye a otra.
- Si una regla dice quién firma una carta, un permiso o un informe, o quién presenta una solicitud, quien lo hace en el texto es esa persona, aunque el texto no lo diga.
- Una lista que da el texto está completa y cada elemento cuenta una vez. Lo que la biblioteca registra no cuenta como declarado.
- Los plazos se cuentan de fecha a fecha, también si cruzan el año: del 9 de abril al 20 de julio hay 3 meses completos (el cuarto se cumpliría el 9 de agosto), y dos años van del 5 de julio de 2028 al 5 de julio de 2030.
- «No después», «al menos» y «no más» incluyen el propio día o la igualdad.
- «Cubre» es «dura al menos tanto como», y el permiso y la licencia cubren por separado: no se suman.
- El solicitante tiene una sola acreditación, y la regla de su caducidad se juzga con ella, sea del área que sea.`

const A: Step3Variant = {
  key: 'A',
  name: 'Una página, 8 convenciones',
  summary:
    'Todo en una página. Un solo ejemplo del dato que se deduce (una cantidad) en lugar de cuatro. Las 16 convenciones, fundidas en 8 sin agrupar por convocatoria; se quitan las que solo definen un término.',
  pages: [`3- Verás las reglas a la izquierda y un texto arriba en el centro. Tu misión es decidir, a partir del texto, qué reglas pasan y cuáles fallan.

Todas las reglas están a la vista, pero se marcan en orden: la siguiente se desbloquea cuando marcas la anterior. Una marca ya puesta se puede revisar.

En IntPhD, Prof y SpinOff, las reglas forman una cadena: cada regla necesita un dato que obtienes al juzgar la anterior, pase o falle, y a veces también el de una regla anterior a esa. Ese dato no está escrito: tienes que deducirlo. Por ejemplo, si un taller tiene tres ponentes de Oporto y dos de Gante, tiene cinco ponentes.

Una regla FALLA si el texto la contradice o si no aporta el dato que exige. No falta un dato que se deduce del texto, de una regla anterior o de estas convenciones:
${CONVENTIONS}`]
}

const B: Step3Variant = {
  key: 'B',
  name: 'Lo esencial y desplegables',
  summary:
    'Se ve un párrafo corto, del largo de los otros pasos. Los ejemplos, el dato que se deduce frente al que falta y las 8 convenciones fundidas quedan plegados debajo: el participante los abre si quiere. Pide que el modal sepa pintar desplegables.',
  pages: [`3- Verás las reglas a la izquierda y un texto arriba en el centro. Decide, a partir del texto, qué reglas pasan y cuáles fallan.

Las reglas se marcan en orden, y una marca ya puesta se puede revisar. En IntPhD, Prof y SpinOff, cada regla necesita un dato que deduces al juzgar la anterior, pase o falle. Una regla FALLA si el texto la contradice o si falta el dato que exige.`],
  folds: [
    {
      title: 'Cómo se deduce el dato de la regla anterior',
      text: `El dato no está escrito en el texto, a veces hace falta también el de una regla anterior a esa, y no siempre es un número. Puede ser:
- Una cantidad: si un taller tiene tres ponentes de Oporto y dos de Gante, tiene cinco ponentes.
- Una categoría: si alguien ha dado doce horas de Cerámica y veinte de Grabado, la materia en la que más horas ha dado es Grabado.
- Una identidad: si la doctora Ibarra firma el acta, y quien firma el acta es quien preside el jurado, quien preside el jurado es la doctora Ibarra.
- Una fecha: si una beca empieza el 12 de octubre de 2035 y dura un año, termina el 12 de octubre de 2036.`
    },
    {
      title: 'Cuándo falta un dato',
      text: 'Un dato que no está escrito, pero que se deduce del texto al juzgar una regla anterior, por lo que dice la propia regla o por una de las convenciones, no falta. Falta el que ni está escrito ni se puede deducir así, y entonces la regla falla.'
    },
    { title: 'Convenciones de las reglas', text: CONVENTIONS }
  ]
}

const C: Step3Variant = {
  key: 'C',
  name: 'Tres pasos cortos',
  summary:
    'El paso 3 se parte en 3a, 3b y 3c, cada uno del largo de los otros pasos: el tutorial pasa a 12 páginas. Un ejemplo del dato que se deduce. Las 8 convenciones, en su forma más corta.',
  pages: [
    `3a- Verás las reglas a la izquierda y un texto arriba en el centro. Decide, a partir del texto, qué reglas pasan y cuáles fallan.

Todas las reglas están a la vista, pero se marcan en orden: la siguiente se desbloquea cuando marcas la anterior. Una marca ya puesta se puede revisar.`,
    `3b- En IntPhD, Prof y SpinOff, cada regla necesita un dato que obtienes al juzgar la anterior, pase o falle, y a veces también el de una anterior a esa. El texto no lo escribe: tienes que deducirlo. Por ejemplo, si un taller tiene tres ponentes de Oporto y dos de Gante, tiene cinco ponentes.

Una regla FALLA si el texto la contradice o si falta el dato que exige. Un dato que se puede deducir no falta.`,
    `3c- Las reglas siguen estas convenciones:
- Con «o», basta con una de las dos partes.
- Nombres distintos son personas, entidades o áreas distintas. Ninguna área incluye a otra.
- Quien firma una carta, un permiso o un informe, o presenta una solicitud, es quien la regla dice.
- Las listas del texto están completas y cada elemento cuenta una vez. Lo que registra la biblioteca no cuenta como declarado.
- Los plazos van de fecha a fecha, también si cruzan el año: del 9 de abril al 20 de julio hay 3 meses completos.
- «No después», «al menos» y «no más» incluyen la igualdad.
- El permiso y la licencia cubren por separado: no se suman.
- La regla de la caducidad se juzga con la única acreditación, sea del área que sea.`
  ]
}

const CURRENT: Step3Variant = {
  key: 'actual',
  name: 'El paso 3 de hoy',
  summary: 'El texto de i18n.ts, para comparar.',
  pages: [TRANSLATIONS.es.tutorialStep3 as string]
}

export const STEP3_VARIANTS: Step3Variant[] = [A, B, C, CURRENT]

export function step3Variant(key: string | null): Step3Variant | null {
  return STEP3_VARIANTS.find(v => v.key === key) ?? null
}

/** Palabras de un texto del tutorial, sin las marcas de lista. */
export function wordCount(text: string): number {
  return text.replace(/^- /gm, '').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
}

export function variantWords(v: Step3Variant): { visible: number[]; folded: number } {
  return {
    visible: v.pages.map(wordCount),
    folded: (v.folds ?? []).reduce((n, f) => n + wordCount(f.title) + wordCount(f.text), 0)
  }
}
