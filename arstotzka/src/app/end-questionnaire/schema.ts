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

export const EXPERTISE_OPTIONS_ES = ['Nunca', 'Raramente', 'Ocasionalmente', 'A veces', 'Frecuentemente', 'Casi siempre'] as const
export const EXPERTISE_OPTIONS_DE = ['Nie', 'Selten', 'Gelegentlich', 'Manchmal', 'Häufig', 'Normalerweise'] as const
export const EXPERTISE_OPTIONS_IT = ['Mai', 'Raramente', 'Occasionalmente', 'A volte', 'Frequentemente', 'Abitualmente'] as const
export const EXPERTISE_OPTIONS_FR = ['Jamais', 'Rarement', 'Occasionnellement', 'Parfois', 'Fréquemment', 'Habituellement'] as const
export const LEARNING_OPTIONS_ES = ['En absoluto', 'Probablemente no', 'No lo sé', 'Probablemente sí', 'Totalmente seguro/a'] as const
export const LEARNING_OPTIONS_DE = ['Überhaupt nicht', 'Wahrscheinlich nicht', 'Ich weiß nicht', 'Wahrscheinlich ja', 'Völlig sicher'] as const
export const LEARNING_OPTIONS_IT = ['Per niente', 'Probabilmente no', 'Non lo so', 'Probabilmente sì', 'Totalmente sicuro'] as const
export const LEARNING_OPTIONS_FR = ['Pas du tout', 'Probablement pas', 'Je ne sais pas', 'Probablement oui', 'Totalement sûr'] as const
export const TASK_DELEGATED_OPTIONS_ES = ['Soporte', 'Comunicación', 'Intelectual'] as const
export const TASK_DELEGATED_OPTIONS_DE = ['Support', 'Kommunikation', 'Intellektuell'] as const
export const TASK_DELEGATED_OPTIONS_IT = ['Supporto', 'Comunicazione', 'Intellettuale'] as const
export const TASK_DELEGATED_OPTIONS_FR = ['Support', 'Communication', 'Intellectuel'] as const
export const STRESSFUL_FEATURE_OPTIONS_ES = ['Dificultad de la tarea', 'Interrupciones', 'Presión temporal'] as const
export const STRESSFUL_FEATURE_OPTIONS_DE = ['Aufgabenschwierigkeit an sich', 'Unterbrechungen', 'Zeitdruck'] as const
export const STRESSFUL_FEATURE_OPTIONS_IT = ['Difficoltà del compito', 'Interruzioni', 'Pressione temporale'] as const
export const STRESSFUL_FEATURE_OPTIONS_FR = ['Difficulté de la tâche', 'Interruptions', 'Pression temporelle'] as const

export const LOCUS_OPTION_LABELS_ES: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A: Rara vez (menos del 10% del tiempo)',
  B: 'B: Ocasionalmente (alrededor del 30% del tiempo)',
  C: 'C: A veces (alrededor de la mitad del tiempo)',
  D: 'D: Frecuentemente (alrededor del 70% del tiempo)',
  E: 'E: Habitualmente (más del 90% del tiempo)'
}

export const LOCUS_OPTION_LABELS_DE: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A: Selten (weniger als 10 % der Zeit)',
  B: 'B: Gelegentlich (ca. 30 % der Zeit)',
  C: 'C: Manchmal (etwa die Hälfte der Zeit)',
  D: 'D: Häufig (ca. 70 % der Zeit)',
  E: 'E: Normalerweise (mehr als 90 % der Zeit)'
}

export const LOCUS_OPTION_LABELS_IT: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A: Raramente (meno del 10% del tempo)',
  B: 'B: Occasionalmente (circa il 30% del tempo)',
  C: 'C: A volte (circa la metà del tempo)',
  D: 'D: Frequentemente (circa il 70% del tempo)',
  E: 'E: Abitualmente (più del 90% del tempo)'
}

export const LOCUS_OPTION_LABELS_FR: Record<typeof LOCUS_OPTIONS[number], string> = {
  A: 'A : Rarement (moins de 10 % du temps)',
  B: 'B : Occasionnellement (environ 30 % du temps)',
  C: 'C : Parfois (environ la moitié du temps)',
  D: 'D : Fréquemment (environ 70 % du temps)',
  E: 'E : Habituellement (plus de 90 % du temps)'
}

export const INTERNAL_CONTROL_ITEMS_DE: { id: number; text: string }[] = [
  { id: 1,  text: 'Wenn ich mit einem Problem konfrontiert werde, ___ versuche ich es zu vergessen.' },
  { id: 2,  text: 'Ich ___ brauche häufige Ermutigung von anderen, um bei einer schwierigen Aufgabe weiterzumachen.' },
  { id: 3,  text: 'Ich ___ mag Arbeiten, bei denen ich Entscheidungen treffen und für meine eigene Arbeit verantwortlich sein kann.' },
  { id: 4,  text: 'Ich ___ ändere meine Meinung, wenn jemand, den ich bewundere, nicht mit mir übereinstimmt.' },
  { id: 5,  text: 'Wenn ich etwas will, ___ arbeite ich hart, um es zu bekommen.' },
  { id: 6,  text: 'Ich ___ ziehe es vor, Fakten über etwas von jemand anderem zu lernen, anstatt sie selbst herausfinden zu müssen.' },
  { id: 7,  text: 'Ich ___ übernehme Arbeiten, bei denen ich andere beaufsichtigen muss.' },
  { id: 8,  text: 'Es fällt mir ___ schwer, „nein" zu sagen, wenn jemand versucht, mir etwas zu verkaufen.' },
  { id: 9,  text: 'Ich ___ möchte bei Entscheidungen jeder Gruppe, in der ich bin, mitreden können.' },
  { id: 10, text: 'Ich ___ bedenke die verschiedenen Seiten eines Themas, bevor ich Entscheidungen treffe.' },
  { id: 11, text: 'Was andere Leute denken, ___ hat großen Einfluss auf mein Verhalten.' },
  { id: 12, text: 'Wenn mir etwas Gutes passiert, ___ habe ich das Gefühl, dass ich es verdient habe.' },
  { id: 13, text: 'Ich ___ genieße es, in einer Führungsposition zu sein.' },
  { id: 14, text: 'Ich ___ brauche das Lob von jemand anderem, bevor ich mit dem zufrieden bin, was ich getan habe.' },
  { id: 15, text: 'Ich ___ bin mir meiner Meinungen sicher genug, um zu versuchen, andere zu beeinflussen.' },
  { id: 16, text: 'Wenn etwas mich betreffen wird, ___ lerne ich so viel wie möglich darüber.' },
  { id: 17, text: 'Ich ___ entscheide mich spontan, Dinge zu tun.' },
  { id: 18, text: 'Für mich ist das Wissen, etwas gut gemacht zu haben, ___ wichtiger als von jemand anderem gelobt zu werden.' },
  { id: 19, text: 'Ich ___ lasse mich von den Forderungen anderer davon abhalten, Dinge zu tun, die ich tun möchte.' },
  { id: 20, text: 'Ich ___ bleibe bei meinen Meinungen, wenn jemand nicht mit mir übereinstimmt.' },
  { id: 21, text: 'Ich ___ tue, wonach mir ist, und nicht, was andere denken, dass ich tun sollte.' },
  { id: 22, text: 'Ich ___ werde entmutigt, wenn ich etwas tue, das lange braucht, um Ergebnisse zu erzielen.' },
  { id: 23, text: 'Wenn ich Teil einer Gruppe bin, ___ ziehe ich es vor, andere alle Entscheidungen treffen zu lassen.' },
  { id: 24, text: 'Wenn ich ein Problem habe, ___ befolge ich den Rat von Freunden oder Verwandten.' },
  { id: 25, text: 'Ich ___ genieße es mehr, schwierige Aufgaben zu bewältigen, als leichte Aufgaben zu erledigen.' },
  { id: 26, text: 'Ich ___ bevorzuge Situationen, in denen ich mich auf die Fähigkeiten anderer verlassen kann, anstatt nur auf meine eigenen.' },
  { id: 27, text: 'Dass mir jemand Wichtiges sagt, ich hätte gute Arbeit geleistet, ist ___ wichtiger für mich als das Gefühl, gute Arbeit geleistet zu haben.' },
  { id: 28, text: 'Wenn ich in etwas involviert bin, ___ versuche ich, alles darüber herauszufinden, was vor sich geht, auch wenn jemand anderes das Sagen hat.' }
]

export const INTERNAL_CONTROL_ITEMS_IT: { id: number; text: string }[] = [
  { id: 1,  text: 'Quando mi trovo di fronte a un problema, ___ cerco di dimenticarlo.' },
  { id: 2,  text: '___ ho bisogno di frequenti incoraggiamenti dagli altri per continuare a lavorare a un compito difficile.' },
  { id: 3,  text: '___ mi piacciono i lavori in cui posso prendere decisioni ed essere responsabile del mio lavoro.' },
  { id: 4,  text: '___ cambio opinione quando qualcuno che ammiro non è d\'accordo con me.' },
  { id: 5,  text: 'Se voglio qualcosa, ___ lavoro duramente per ottenerla.' },
  { id: 6,  text: '___ preferisco imparare i fatti su qualcosa da qualcun altro piuttosto che doverli scoprire da solo.' },
  { id: 7,  text: '___ accetto lavori che mi richiedono di supervisionare altri.' },
  { id: 8,  text: '___ faccio fatica a dire "no" quando qualcuno cerca di vendermi qualcosa.' },
  { id: 9,  text: '___ mi piace avere voce in capitolo in qualsiasi decisione presa da un gruppo di cui faccio parte.' },
  { id: 10, text: '___ considero i diversi aspetti di una questione prima di prendere qualsiasi decisione.' },
  { id: 11, text: 'Ciò che pensano gli altri ___ ha una grande influenza sul mio comportamento.' },
  { id: 12, text: 'Quando mi succede qualcosa di bello, ___ sento che è perché me lo sono guadagnato.' },
  { id: 13, text: '___ mi piace essere in una posizione di leadership.' },
  { id: 14, text: '___ ho bisogno che qualcun altro lodi il mio lavoro prima di essere soddisfatto di ciò che ho fatto.' },
  { id: 15, text: '___ sono abbastanza sicuro delle mie opinioni da cercare di influenzare gli altri.' },
  { id: 16, text: 'Quando qualcosa mi influenzerà, ___ imparo tutto ciò che posso al riguardo.' },
  { id: 17, text: '___ decido di fare le cose d\'impulso.' },
  { id: 18, text: 'Per me, sapere di aver fatto bene qualcosa è ___ più importante che essere lodato da qualcun altro.' },
  { id: 19, text: '___ lascio che le richieste degli altri mi impediscano di fare le cose che voglio fare.' },
  { id: 20, text: '___ mantengo le mie opinioni quando qualcuno non è d\'accordo con me.' },
  { id: 21, text: '___ faccio ciò che mi sento di fare, non ciò che gli altri pensano che dovrei fare.' },
  { id: 22, text: '___ mi scoraggio quando faccio qualcosa che richiede molto tempo per ottenere risultati.' },
  { id: 23, text: 'Quando faccio parte di un gruppo, ___ preferisco che siano gli altri a prendere tutte le decisioni.' },
  { id: 24, text: 'Quando ho un problema, ___ seguo il consiglio di amici o parenti.' },
  { id: 25, text: '___ mi diverto di più a cercare di fare compiti difficili che a fare compiti facili.' },
  { id: 26, text: '___ preferisco situazioni in cui posso dipendere dalle capacità di qualcun altro piuttosto che solo dalle mie.' },
  { id: 27, text: 'Che qualcuno di importante mi dica che ho fatto un buon lavoro è ___ più importante per me che sentire di aver fatto un buon lavoro.' },
  { id: 28, text: 'Quando sono coinvolto in qualcosa, ___ cerco di scoprire tutto ciò che posso su ciò che sta accadendo, anche quando qualcun altro è al comando.' }
]

export const INTERNAL_CONTROL_ITEMS_FR: { id: number; text: string }[] = [
  { id: 1,  text: 'Lorsque je suis confronté à un problème, ___ j\'essaie de l\'oublier.' },
  { id: 2,  text: 'J\'___ ai besoin d\'encouragements fréquents de la part des autres pour continuer à travailler sur une tâche difficile.' },
  { id: 3,  text: 'J\'___ aime les travaux où je peux prendre des décisions et être responsable de mon propre travail.' },
  { id: 4,  text: 'Je ___ change d\'opinion lorsque quelqu\'un que j\'admire n\'est pas d\'accord avec moi.' },
  { id: 5,  text: 'Si je veux quelque chose, je ___ travaille dur pour l\'obtenir.' },
  { id: 6,  text: 'Je ___ préfère apprendre les faits sur quelque chose de quelqu\'un d\'autre plutôt que de devoir les découvrir par moi-même.' },
  { id: 7,  text: 'J\'___ accepte des travaux qui m\'obligent à superviser les autres.' },
  { id: 8,  text: 'J\'___ ai du mal à dire "non" quand quelqu\'un essaie de me vendre quelque chose.' },
  { id: 9,  text: 'J\'___ aime avoir mon mot à dire dans toute décision prise par un groupe dont je fais partie.' },
  { id: 10, text: 'Je ___ considère les différents aspects d\'une question avant de prendre une décision.' },
  { id: 11, text: 'Ce que pensent les autres ___ a une grande influence sur mon comportement.' },
  { id: 12, text: 'Quand quelque chose de bon m\'arrive, je ___ sens que c\'est parce que je l\'ai mérité.' },
  { id: 13, text: 'J\'___ aime être dans une position de leadership.' },
  { id: 14, text: 'J\'___ ai besoin que quelqu\'un d\'autre loue mon travail avant d\'être satisfait de ce que j\'ai fait.' },
  { id: 15, text: 'Je ___ suis assez sûr de mes opinions pour essayer d\'influencer les autres.' },
  { id: 16, text: 'Quand quelque chose va m\'affecter, j\'___ apprends tout ce que je peux à ce sujet.' },
  { id: 17, text: 'Je ___ décide de faire les choses sur un coup de tête.' },
  { id: 18, text: 'Pour moi, savoir que j\'ai bien fait quelque chose est ___ plus important que d\'être loué par quelqu\'un d\'autre.' },
  { id: 19, text: 'Je ___ laisse les exigences des autres m\'empêcher de faire les choses que je veux faire.' },
  { id: 20, text: 'Je ___ maintiens mes opinions quand quelqu\'un n\'est pas d\'accord avec moi.' },
  { id: 21, text: 'Je ___ fais ce que j\'ai envie de faire, pas ce que les autres pensent que je devrais faire.' },
  { id: 22, text: 'Je ___ me décourage quand je fais quelque chose qui prend longtemps pour obtenir des résultats.' },
  { id: 23, text: 'Quand je fais partie d\'un groupe, je ___ préfère laisser les autres prendre toutes les décisions.' },
  { id: 24, text: 'Quand j\'ai un problème, je ___ suis le conseil d\'amis ou de proches.' },
  { id: 25, text: 'J\'___ aime plus essayer de faire des tâches difficiles que des tâches faciles.' },
  { id: 26, text: 'Je ___ préfère les situations où je peux compter sur les capacités de quelqu\'un d\'autre plutôt que sur les miennes seulement.' },
  { id: 27, text: 'Que quelqu\'un d\'important me dise que j\'ai fait du bon travail est ___ plus important pour moi que de sentir que j\'ai fait du bon travail.' },
  { id: 28, text: 'Quand je suis impliqué dans quelque chose, j\'___ essaie de découvrir tout ce que je peux sur ce qui se passe, même quand quelqu\'un d\'autre est aux commandes.' }
]

export function getLocalizedSchemaOptions(lang: 'en' | 'es' | 'de' | 'it' | 'fr') {
  if (lang === 'fr') {
    return {
      expertiseOptions: [...EXPERTISE_OPTIONS_FR],
      learningOptions: [...LEARNING_OPTIONS_FR],
      taskDelegatedOptions: [...TASK_DELEGATED_OPTIONS_FR],
      stressfulFeatureOptions: [...STRESSFUL_FEATURE_OPTIONS_FR],
      locusOptionLabels: LOCUS_OPTION_LABELS_FR,
      internalControlItems: INTERNAL_CONTROL_ITEMS_FR,
    }
  }
  if (lang === 'it') {
    return {
      expertiseOptions: [...EXPERTISE_OPTIONS_IT],
      learningOptions: [...LEARNING_OPTIONS_IT],
      taskDelegatedOptions: [...TASK_DELEGATED_OPTIONS_IT],
      stressfulFeatureOptions: [...STRESSFUL_FEATURE_OPTIONS_IT],
      locusOptionLabels: LOCUS_OPTION_LABELS_IT,
      internalControlItems: INTERNAL_CONTROL_ITEMS_IT,
    }
  }
  if (lang === 'de') {
    return {
      expertiseOptions: [...EXPERTISE_OPTIONS_DE],
      learningOptions: [...LEARNING_OPTIONS_DE],
      taskDelegatedOptions: [...TASK_DELEGATED_OPTIONS_DE],
      stressfulFeatureOptions: [...STRESSFUL_FEATURE_OPTIONS_DE],
      locusOptionLabels: LOCUS_OPTION_LABELS_DE,
      internalControlItems: INTERNAL_CONTROL_ITEMS_DE,
    }
  }
  if (lang === 'es') {
    return {
      expertiseOptions: [...EXPERTISE_OPTIONS_ES],
      learningOptions: [...LEARNING_OPTIONS_ES],
      taskDelegatedOptions: [...TASK_DELEGATED_OPTIONS_ES],
      stressfulFeatureOptions: [...STRESSFUL_FEATURE_OPTIONS_ES],
      locusOptionLabels: LOCUS_OPTION_LABELS_ES,
      internalControlItems: INTERNAL_CONTROL_ITEMS_ES,
    }
  }
  return {
    expertiseOptions: [...EXPERTISE_OPTIONS],
    learningOptions: [...LEARNING_OPTIONS],
    taskDelegatedOptions: [...TASK_DELEGATED_OPTIONS],
    stressfulFeatureOptions: [...STRESSFUL_FEATURE_OPTIONS],
    locusOptionLabels: LOCUS_OPTION_LABELS,
    internalControlItems: INTERNAL_CONTROL_ITEMS,
  }
}
