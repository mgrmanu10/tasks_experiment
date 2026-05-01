export const EXPERTISE_OPTIONS = ['Never', 'Rarely', 'Occasionally', 'Sometimes', 'Frequently', 'Usually'] as const
export const WILLINGNESS_OPTIONS = [1, 2, 3, 4, 5] as const
export const LEARNING_OPTIONS = ['Not at All', 'Probably Not', "I Don't Know", 'Probably yes', 'Totally Sure'] as const
export const STRESS_OPTIONS = [1, 2, 3, 4, 5] as const
export const TASK_DELEGATED_OPTIONS = ['Support', 'Communication', 'Intellectual'] as const
export const STRESSFUL_FEATURE_OPTIONS = ['Task difficulty per se', 'Interruptions', 'Time Pressure'] as const
export const LOCUS_OPTIONS = ['A', 'B', 'C', 'D', 'E'] as const

export const INTERNAL_CONTROL_ITEMS: { id: number; text: string }[] = [
  { id: 1, text: 'When faced with a problem I ___ try to forget.' },
  { id: 2, text: 'I ___ need frequent encouragement from others for me to keep working at a difficult task.' },
  { id: 3, text: 'I ___ like jobs where I can make decisions and be responsible for my own work.' },
  { id: 4, text: 'I ___ change my opinion when someone I admire disagrees with me.' },
  { id: 5, text: 'If I want something I ___ work hard to get it.' },
  { id: 6, text: 'I ___ prefer to learn the facts about something from someone else rather than having to dig them out for myself.' },
  { id: 7, text: 'I ___ will accept jobs that require me to supervise others.' },
  { id: 8, text: 'I ___ have a hard time saying "no" when someone tries to sell me something.' },
  { id: 9, text: "I ___ like to have a say in any decisions made by any group I'm in." },
  { id: 10, text: 'I ___ consider the different sides of an issue before making any decisions.' },
  { id: 11, text: 'What other people think ___ has a great influence on my behavior.' },
  { id: 12, text: "Whenever something good happens to me I ___ feel it is because I've earned it." },
  { id: 13, text: 'I ___ enjoy being in a position of leadership.' },
  { id: 14, text: "I ___ need someone else to praise my work before I am satisfied with what I've done." },
  { id: 15, text: 'I ___ am sure enough of my opinions to try and influence others.' },
  { id: 16, text: 'When something is going to affect me I ___ learn as much about it as I can.' },
  { id: 17, text: 'I ___ decide to do things on the spur of the moment.' },
  { id: 18, text: "For me, knowing I've done something well is ___ more important than being praised by some else." },
  { id: 19, text: "I ___ let other peoples' demands keep me from doing things I want to do." },
  { id: 20, text: 'I ___ stick to my opinions when someone disagrees with me.' },
  { id: 21, text: 'I ___ do what I feel like doing not what other people think I ought to do.' },
  { id: 22, text: 'I ___ get discouraged when doing something that takes a long time to achieve results.' },
  { id: 23, text: 'When part of a group I ___ prefer to let other people make all the decisions.' },
  { id: 24, text: 'When I have a problem I ___ follow the advice of friends or relatives.' },
  { id: 25, text: 'I ___ enjoy trying to do difficult tasks more than I enjoy trying to do easy tasks.' },
  { id: 26, text: "I ___ prefer situations where I can depend on someone else's ability rather than just my own." },
  { id: 27, text: "Having someone important tell me I did a good job is ___ more important to me than feeling I've done a good job." },
  { id: 28, text: "When I'm involved in something I ___ try to find out all I can about what is going on even when someone else is in charge." }
]

export const LOCUS_OPTION_LABELS: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A: Rarely (less than 10% of the time)',
  B: 'B: Occasionally (about 30% of the time)',
  C: 'C: Sometimes (about half the time)',
  D: 'D: Frequently (about 70% of the time)',
  E: 'E: Usually (more than 90% of the time)'
}

// Items where higher letter = higher internal control (normal scoring).
// Exported for external validation; items not in REVERSED_ITEMS also receive normal scoring.
export const NORMAL_ITEMS = new Set([3, 5, 7, 9, 10, 12, 13, 15, 16, 18, 20, 21, 25, 28])
// Items where higher letter = lower internal control (reversed scoring)
export const REVERSED_ITEMS = new Set([1, 2, 4, 6, 8, 11, 14, 17, 19, 22, 23, 24, 26, 27])

const LETTER_TO_VALUE: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5 }

/**
 * Calculates the Internal Control Index score.
 * @param answers Array of 28 letter answers (A-E), index 0 = item 1.
 * @returns Total score 28–140 (higher = more internal locus).
 */
export function calculateInternalControlScore(answers: string[]): number {
  if (answers.length !== 28) {
    throw new RangeError(`Expected 28 answers, got ${answers.length}`)
  }
  return answers.reduce((sum, letter, index) => {
    const itemId = index + 1
    const baseValue = LETTER_TO_VALUE[letter] ?? 0
    const value = REVERSED_ITEMS.has(itemId) ? 6 - baseValue : baseValue
    return sum + value
  }, 0)
}

export const INTERNAL_CONTROL_ITEMS_ES: { id: number; text: string }[] = [
  { id: 1,  text: 'Cuando me enfrento a un problema, ___ intento olvidarlo.' },
  { id: 2,  text: '___ necesito que otros me animen con frecuencia para seguir trabajando en una tarea difícil.' },
  { id: 3,  text: '___ me gustan los trabajos donde puedo tomar decisiones y ser responsable de mi propio trabajo.' },
  { id: 4,  text: '___ cambio de opinión cuando alguien a quien admiro no está de acuerdo conmigo.' },
  { id: 5,  text: 'Si quiero algo, ___ trabajo duro para conseguirlo.' },
  { id: 6,  text: '___ prefiero aprender los hechos sobre algo de otra persona en lugar de tener que investigarlos yo mismo/a.' },
  { id: 7,  text: '___ acepto trabajos que me requieren supervisar a otros.' },
  { id: 8,  text: '___ me cuesta decir "no" cuando alguien intenta venderme algo.' },
  { id: 9,  text: '___ me gusta tener voz en cualquier decisión tomada por un grupo del que formo parte.' },
  { id: 10, text: '___ considero los diferentes aspectos de un asunto antes de tomar cualquier decisión.' },
  { id: 11, text: 'Lo que piensan los demás ___ tiene una gran influencia en mi comportamiento.' },
  { id: 12, text: 'Cuando me sucede algo bueno, ___ siento que es porque me lo he ganado.' },
  { id: 13, text: '___ disfruto estando en una posición de liderazgo.' },
  { id: 14, text: '___ necesito que alguien más elogie mi trabajo antes de sentirme satisfecho/a con lo que he hecho.' },
  { id: 15, text: '___ estoy suficientemente seguro/a de mis opiniones como para intentar influir en los demás.' },
  { id: 16, text: 'Cuando algo me va a afectar, ___ aprendo todo lo que puedo sobre ello.' },
  { id: 17, text: '___ tomo decisiones de forma impulsiva, sin pensarlo.' },
  { id: 18, text: 'Para mí, saber que he hecho algo bien es ___ más importante que el reconocimiento de otra persona.' },
  { id: 19, text: '___ dejo que las demandas de los demás me impidan hacer las cosas que quiero.' },
  { id: 20, text: '___ mantengo mis opiniones cuando alguien no está de acuerdo conmigo.' },
  { id: 21, text: '___ hago lo que me apetece, no lo que los demás piensan que debería hacer.' },
  { id: 22, text: '___ me desanimo cuando hago algo que tarda mucho en dar resultados.' },
  { id: 23, text: 'Cuando formo parte de un grupo, ___ prefiero que sean los demás quienes tomen todas las decisiones.' },
  { id: 24, text: 'Cuando tengo un problema, ___ sigo el consejo de amigos o familiares.' },
  { id: 25, text: '___ disfruto más intentando hacer tareas difíciles que tareas fáciles.' },
  { id: 26, text: '___ prefiero situaciones donde puedo depender de la habilidad de otro en lugar de solo la mía.' },
  { id: 27, text: 'Que alguien importante me diga que hice un buen trabajo es ___ más importante para mí que sentir que lo he hecho bien.' },
  { id: 28, text: 'Cuando estoy involucrado/a en algo, ___ intento averiguar todo lo que puedo sobre lo que está pasando, incluso cuando otra persona está a cargo.' }
]

export const LOCUS_OPTION_LABELS_ES: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A: Rara vez (menos del 10% del tiempo)',
  B: 'B: Ocasionalmente (alrededor del 30% del tiempo)',
  C: 'C: A veces (alrededor de la mitad del tiempo)',
  D: 'D: Frecuentemente (alrededor del 70% del tiempo)',
  E: 'E: Habitualmente (más del 90% del tiempo)'
}

export const EXPERTISE_OPTIONS_ES = ['Nunca', 'Raramente', 'Ocasionalmente', 'A veces', 'Frecuentemente', 'Casi siempre'] as const
export const LEARNING_OPTIONS_ES = ['En absoluto', 'Probablemente no', 'No lo sé', 'Probablemente sí', 'Totalmente seguro/a'] as const
export const TASK_DELEGATED_OPTIONS_ES = ['Soporte', 'Comunicación', 'Intelectual'] as const
export const STRESSFUL_FEATURE_OPTIONS_ES = ['Dificultad de la tarea', 'Interrupciones', 'Presión temporal'] as const

export function getLocalizedSchemaOptions(lang: 'en' | 'es') {
  return {
    expertiseOptions: lang === 'es' ? [...EXPERTISE_OPTIONS_ES] : [...EXPERTISE_OPTIONS],
    learningOptions: lang === 'es' ? [...LEARNING_OPTIONS_ES] : [...LEARNING_OPTIONS],
    taskDelegatedOptions: lang === 'es' ? [...TASK_DELEGATED_OPTIONS_ES] : [...TASK_DELEGATED_OPTIONS],
    stressfulFeatureOptions: lang === 'es' ? [...STRESSFUL_FEATURE_OPTIONS_ES] : [...STRESSFUL_FEATURE_OPTIONS],
    locusOptionLabels: lang === 'es' ? LOCUS_OPTION_LABELS_ES : LOCUS_OPTION_LABELS,
    internalControlItems: lang === 'es' ? INTERNAL_CONTROL_ITEMS_ES : INTERNAL_CONTROL_ITEMS,
  }
}
