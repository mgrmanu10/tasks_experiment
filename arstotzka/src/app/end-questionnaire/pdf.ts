import { INTERNAL_CONTROL_ITEMS, INTERNAL_CONTROL_ITEMS_ES, INTERNAL_CONTROL_ITEMS_DE, INTERNAL_CONTROL_ITEMS_IT, INTERNAL_CONTROL_ITEMS_FR, LOCUS_OPTION_LABELS, LOCUS_OPTION_LABELS_ES, LOCUS_OPTION_LABELS_DE, LOCUS_OPTION_LABELS_IT, LOCUS_OPTION_LABELS_FR } from './schema'
import {
  generateCorrectRulesBarChart,
  generateNasaTlxBarChart,
  generateGlobalSummaryCard,
  nasaTlxByCondition,
  type DossierChartData
} from './charts'
import { parseExperimentFactors, type Version } from '../../lib/experiment-factors'
import type { ParticipantEventType } from '../../lib/participant-events'
import { lapsOf } from '../../lib/lap-ends'
import { MENTAL_EFFORT_MIN, MENTAL_EFFORT_MAX } from '../../lib/mental-effort'
import { formatMinutesSeconds, formatRulesOf, formatRulesWithShare, formatSecondsOneDecimal } from '../../lib/score-format'
import { caseTimeMs, type EventExport } from './export-normalized'
import { buildDossierTimelines, type TimelineEntry } from './timeline'
import { ALL_FILES, buildReportGuide } from './export-codebook'

const PDF_LABELS = {
  en: {
    generatedOn: 'Generated on',
    participant: 'Participant',
    tocTitle: 'Table of Contents',
    metricsSection: 'HOW METRICS ARE CALCULATED',
    metricsCaseAccuracy: 'Case Accuracy = Correct Rules / Total Rules',
    metricsCaseAccuracyDesc: 'Fraction of rules correctly marked (PASS/DENIED). Range 0–1, shown as %.',
    metricsCaseTime: 'Time = Sum of the laps of the case, in milliseconds',
    metricsCaseTimeDesc: 'The time working on the case, as TimeSpent_Ms in cases.csv: the time away from it while it was suspended does not count. Shown in seconds with one decimal for each case, and as m:ss for each dossier (its 3 cases) and in total (the 36 experimental cases).',
    metricsDossierAccuracy: 'Case accuracy (all-or-nothing) = Fully correct cases / 3',
    metricsDossierAccuracyDesc: 'Fraction of cases where the decision AND every rule are correct. All-or-nothing, so it floors hard in the Difficult condition; the graded figure is the rule accuracy above it.',
    metricsGlobalAccuracy: 'Global Accuracy = Total Correct Rules / Total Rules (across all 36 cases). Pools raw counts, so each Difficult dossier (18 rules) weighs twice an Easy one (9 rules); global.csv also reports a balanced figure.',
    metricsRanking: 'Leaderboard order: most correct rules; then least total time; then earliest finish',
    metricsRankingDesc: 'Correct rules and time are shown apart and never combined into one score (ADR 0005). Only the participants who finished every dossier are ranked, and the warm-up does not count.',
    metricsDecisionLogic: 'Decision Logic',
    metricsApprove: 'APPROVE = No rule was marked as DENIED',
    metricsReject: 'REJECT = At least one rule was marked as DENIED',
    metricsCorrect: 'Correct = Decision is correct AND all rules were marked correctly',
    baselineSection: 'BASELINE QUESTIONNAIRE',
    dossiersSection: 'EXPERIMENT DOSSIERS',
    endSection: 'END QUESTIONNAIRE',
    locusSection: 'INTERNAL LOCUS OF CONTROL',
    chartsSection: 'CHARTS',
    correctRulesChart: 'Correct Rules by Dossier',
    nasaTlxChart: 'NASA-TLX by Condition',
    globalSummarySection: 'GLOBAL SUMMARY',
    score: 'Score',
    decision: 'Decision',
    verdict: 'Verdict',
    timeSpent: 'Time spent',
    mentalEffort: 'Mental effort',
    interruption: 'interruption',
    interruptions: 'interruptions',
    lapTitle: 'Lap',
    breachedRules: 'Breached rules',
    correct: 'Correct',
    nasaTlx: 'NASA-TLX',
    comments: 'Comments',
    noComments: 'No comments provided.',
    sessionStatus: 'Session status',
    totalScore: 'ICI Total Score',
    caseNumber: 'Case',
    dossier: 'Dossier',
    none: 'None',
    page: 'Page',
    yes: 'Yes',
    no: 'No',
    overallCorrect: 'Overall',
    interrupted: 'Interrupted',
    ruleDetails: 'Rule details',
    correctRules: 'Correct rules',
    rulesOf: '{correct} of {total}',
    timeOnCases: 'Time on the cases',
    accuracy: 'Accuracy',
    totalElapsed: 'Total elapsed (secs)',
    remaining: 'Remaining (secs)',
    timedOut: 'Timed out',
    startedAt: 'Started at',
    finishedAt: 'Finished at',
    failedRule: 'Failed rule',
    caseData: 'Case data',
    attachments: 'Attachments',
    decisionCorrect: 'Decision correct',
    rulesCorrect: 'Rules correct',
    overallScore: 'Overall workload',
    totalTime: 'Total time',
    experimentFinishedAt: 'Experiment finished at',
    timeline: 'Timeline',
    timelineNote: 'Main events of the dossier, in UTC. Duration: time until the next event of the dossier. A change of dossier shows in the dossier left, with the name of the dossier picked; the dossier entered starts with the change confirmed. Rule marks are not shown; they are in rule_events.csv.',
    timelineEmpty: 'No events recorded for this dossier.',
    timelineTime: 'Time (UTC)',
    timelineEvent: 'Event',
    timelineWhere: 'Case, lap',
    timelineDetail: 'Detail',
    timelineDuration: 'Duration',
    lap: 'lap',
    timelineEvents: {
      EXPERIMENT_STARTED: 'Experiment started',
      DOSSIER_CHOSEN: 'Dossier chosen',
      DOSSIER_CHANGE_CANCELLED: 'Change cancelled',
      DOSSIER_CHANGE_CONFIRMED: 'Change confirmed',
      DOSSIER_SUSPENDED: 'Suspended',
      DOSSIER_RESUMED: 'Resumed',
      DOSSIER_TIME_UP: 'Time up',
      VERDICT: 'Verdict',
      RATING_OPENED: 'Rating opened',
      RATING_BACK: 'Back from rating',
      RATING_CONFIRMED: 'Rating confirmed',
      NASA_TLX_OPENED: 'NASA-TLX opened',
      NASA_TLX_SUBMITTED: 'NASA-TLX submitted',
      PAGE_RELOADED: 'Page reloaded',
      BOSS_MESSAGE_SENT: 'Boss message sent',
      EXPERIMENT_FINISHED: 'Experiment finished'
    } satisfies Record<ParticipantEventType, string>,
  },
  es: {
    generatedOn: 'Generado el',
    participant: 'Participante',
    tocTitle: 'Índice',
    metricsSection: 'CÓMO SE CALCULAN LAS MÉTRICAS',
    metricsCaseAccuracy: 'Case Accuracy = Aciertos en Reglas / Total de Reglas',
    metricsCaseAccuracyDesc: 'Fracción de reglas marcadas correctamente (PASS/DENIED). Rango 0–1, se muestra como %.',
    metricsCaseTime: 'Tiempo = Suma de los tramos del caso, en milisegundos',
    metricsCaseTimeDesc: 'El tiempo trabajando en el caso, como TimeSpent_Ms de cases.csv: no cuenta el tiempo que estuvo suspendido. Se muestra en segundos con un decimal en cada caso, y como m:ss en cada expediente (sus 3 casos) y en total (los 36 casos experimentales).',
    metricsDossierAccuracy: 'Dossier Accuracy = Casos Correctos / Total de Casos (3)',
    metricsDossierAccuracyDesc: 'Fracción de casos donde tanto la decisión como todas las reglas son correctas.',
    metricsGlobalAccuracy: 'Global Accuracy = Total Aciertos en Reglas / Total de Reglas (36 casos)',
    metricsRanking: 'Orden de la clasificación: más reglas acertadas; después, menos tiempo total; después, quien terminó antes',
    metricsRankingDesc: 'Las reglas acertadas y el tiempo se dan por separado y nunca se combinan en una puntuación (ADR 0005). Solo se clasifica a quien terminó todos los expedientes, y el calentamiento no cuenta.',
    metricsDecisionLogic: 'Lógica de Decisión',
    metricsApprove: 'APPROVE = Ninguna regla fue marcada como DENIED',
    metricsReject: 'REJECT = Al menos una regla fue marcada como DENIED',
    metricsCorrect: 'Correct = La decisión es correcta Y todas las reglas fueron marcadas correctamente',
    baselineSection: 'CUESTIONARIO INICIAL',
    dossiersSection: 'EXPEDIENTES DEL EXPERIMENTO',
    endSection: 'CUESTIONARIO FINAL',
    locusSection: 'LOCUS DE CONTROL INTERNO',
    chartsSection: 'GRÁFICOS',
    correctRulesChart: 'Reglas acertadas por expediente',
    nasaTlxChart: 'NASA-TLX por Condición',
    globalSummarySection: 'RESUMEN GLOBAL',
    score: 'Puntuación',
    decision: 'Decisión',
    verdict: 'Veredicto',
    timeSpent: 'Tiempo empleado',
    mentalEffort: 'Esfuerzo mental',
    interruption: 'interrupción',
    interruptions: 'interrupciones',
    lapTitle: 'Tramo',
    breachedRules: 'Reglas incumplidas',
    correct: 'Correcto',
    nasaTlx: 'NASA-TLX',
    comments: 'Comentarios',
    noComments: 'Sin comentarios.',
    sessionStatus: 'Estado de la sesión',
    totalScore: 'Puntuación total ICI',
    caseNumber: 'Caso',
    dossier: 'Expediente',
    none: 'Ninguna',
    page: 'Página',
    yes: 'Sí',
    no: 'No',
    overallCorrect: 'Resultado',
    interrupted: 'Interrumpido',
    ruleDetails: 'Detalle de reglas',
    correctRules: 'Reglas correctas',
    rulesOf: '{correct} de {total}',
    timeOnCases: 'Tiempo en los casos',
    accuracy: 'Accuracy',
    totalElapsed: 'Tiempo total (segs)',
    remaining: 'Restante (segs)',
    timedOut: 'Tiempo agotado',
    startedAt: 'Iniciado el',
    finishedAt: 'Finalizado el',
    failedRule: 'Regla fallada',
    caseData: 'Datos del caso',
    attachments: 'Adjuntos',
    decisionCorrect: 'Decisión correcta',
    rulesCorrect: 'Reglas correctas',
    overallScore: 'Carga de trabajo',
    totalTime: 'Tiempo total',
    experimentFinishedAt: 'Experimento terminado',
    timeline: 'Línea de tiempo',
    timelineNote: 'Eventos principales del expediente, en UTC. Duración: tiempo hasta el siguiente evento del expediente. Un cambio de expediente aparece en el expediente que se deja, con el nombre del expediente elegido; el expediente al que se entra empieza con el cambio confirmado. Las marcas de regla no aparecen; están en rule_events.csv.',
    timelineEmpty: 'No hay eventos registrados para este expediente.',
    timelineTime: 'Hora (UTC)',
    timelineEvent: 'Evento',
    timelineWhere: 'Caso, tramo',
    timelineDetail: 'Detalle',
    timelineDuration: 'Duración',
    lap: 'tramo',
    timelineEvents: {
      EXPERIMENT_STARTED: 'Experimento iniciado',
      DOSSIER_CHOSEN: 'Expediente elegido',
      DOSSIER_CHANGE_CANCELLED: 'Cambio cancelado',
      DOSSIER_CHANGE_CONFIRMED: 'Cambio confirmado',
      DOSSIER_SUSPENDED: 'Suspendido',
      DOSSIER_RESUMED: 'Reanudado',
      DOSSIER_TIME_UP: 'Tiempo agotado',
      VERDICT: 'Veredicto',
      RATING_OPENED: 'Valoración abierta',
      RATING_BACK: 'Volver desde la valoración',
      RATING_CONFIRMED: 'Valoración confirmada',
      NASA_TLX_OPENED: 'NASA-TLX abierto',
      NASA_TLX_SUBMITTED: 'NASA-TLX enviado',
      PAGE_RELOADED: 'Página recargada',
      BOSS_MESSAGE_SENT: 'Mensaje del jefe enviado',
      EXPERIMENT_FINISHED: 'Experimento terminado'
    } satisfies Record<ParticipantEventType, string>,
  },
  de: {
    generatedOn: 'Generiert am',
    participant: 'Teilnehmer',
    tocTitle: 'Inhaltsverzeichnis',
    metricsSection: 'WIE METRIKEN BERECHNET WERDEN',
    metricsCaseAccuracy: 'Fallgenauigkeit = Korrekte Regeln / Gesamtregeln',
    metricsCaseAccuracyDesc: 'Anteil der korrekt markierten Regeln (PASS/DENIED). Bereich 0–1, angezeigt als %.',
    metricsCaseTime: 'Zeit = Summe der Sitzungen (Laps) des Falls, in Millisekunden',
    metricsCaseTimeDesc: 'Die Arbeitszeit am Fall, wie TimeSpent_Ms in cases.csv: die Zeit, in der er unterbrochen war, zählt nicht. Angezeigt in Sekunden mit einer Nachkommastelle pro Fall und als m:ss pro Vorgang (seine 3 Fälle) und insgesamt (die 36 experimentellen Fälle).',
    metricsDossierAccuracy: 'Vorgangsgenauigkeit = Korrekte Fälle / Gesamtfälle (3)',
    metricsDossierAccuracyDesc: 'Anteil der Fälle, bei denen sowohl die Entscheidung als auch alle Regeln korrekt sind.',
    metricsGlobalAccuracy: 'Globale Genauigkeit = Gesamt korrekte Regeln / Gesamtregeln (36 Fälle)',
    metricsRanking: 'Reihenfolge der Rangliste: die meisten korrekten Regeln; dann die geringste Gesamtzeit; dann das frühere Ende',
    metricsRankingDesc: 'Korrekte Regeln und Zeit werden getrennt angegeben und nie zu einer Punktzahl verrechnet (ADR 0005). Eingestuft wird nur, wer alle Vorgänge abgeschlossen hat, und die Aufwärmphase zählt nicht.',
    metricsDecisionLogic: 'Entscheidungslogik',
    metricsApprove: 'GENEHMIGEN = Keine Regel wurde als NICHT BESTANDEN markiert',
    metricsReject: 'ABLEHNEN = Mindestens eine Regel wurde als NICHT BESTANDEN markiert',
    metricsCorrect: 'Korrekt = Entscheidung ist korrekt UND alle Regeln wurden korrekt markiert',
    baselineSection: 'BASISFRAGEBOGEN',
    dossiersSection: 'EXPERIMENT-VORGÄNGE',
    endSection: 'ABSCHLUSSFRAGEBOGEN',
    locusSection: 'INTERNALE KONTROLLÜBERZEUGUNG',
    chartsSection: 'DIAGRAMME',
    correctRulesChart: 'Korrekte Regeln pro Vorgang',
    nasaTlxChart: 'NASA-TLX pro Bedingung',
    globalSummarySection: 'GLOBALE ZUSAMMENFASSUNG',
    score: 'Punktzahl',
    decision: 'Entscheidung',
    verdict: 'Urteil',
    timeSpent: 'Zeitaufwand',
    mentalEffort: 'Geistige Anstrengung',
    interruption: 'Unterbrechung',
    interruptions: 'Unterbrechungen',
    lapTitle: 'Abschnitt',
    breachedRules: 'Verletzte Regeln',
    correct: 'Korrekt',
    nasaTlx: 'NASA-TLX',
    comments: 'Kommentare',
    noComments: 'Keine Kommentare.',
    sessionStatus: 'Sitzungsstatus',
    totalScore: 'ICI Gesamtpunktzahl',
    caseNumber: 'Fall',
    dossier: 'Vorgang',
    none: 'Keine',
    page: 'Seite',
    yes: 'Ja',
    no: 'Nein',
    overallCorrect: 'Ergebnis',
    interrupted: 'Unterbrochen',
    ruleDetails: 'Regeldetails',
    correctRules: 'Korrekte Regeln',
    rulesOf: '{correct} von {total}',
    timeOnCases: 'Zeit in den Fällen',
    accuracy: 'Genauigkeit',
    totalElapsed: 'Gesamtzeit (Sek.)',
    remaining: 'Verbleibend (Sek.)',
    timedOut: 'Zeit abgelaufen',
    startedAt: 'Gestartet am',
    finishedAt: 'Abgeschlossen am',
    failedRule: 'Fehlgeschlagene Regel',
    caseData: 'Falldaten',
    attachments: 'Anhänge',
    decisionCorrect: 'Entscheidung korrekt',
    rulesCorrect: 'Regeln korrekt',
    overallScore: 'Gesamtbelastung',
    totalTime: 'Gesamtzeit',
    experimentFinishedAt: 'Experiment beendet am',
    timeline: 'Zeitleiste',
    timelineNote: 'Wichtigste Ereignisse des Vorgangs, in UTC. Dauer: Zeit bis zum nächsten Ereignis des Vorgangs. Ein Vorgangswechsel steht beim verlassenen Vorgang, mit dem Namen des gewählten Vorgangs; der neue Vorgang beginnt mit dem bestätigten Wechsel. Regelmarkierungen werden nicht gezeigt; sie stehen in rule_events.csv.',
    timelineEmpty: 'Für diesen Vorgang sind keine Ereignisse erfasst.',
    timelineTime: 'Zeit (UTC)',
    timelineEvent: 'Ereignis',
    timelineWhere: 'Fall, Abschnitt',
    timelineDetail: 'Detail',
    timelineDuration: 'Dauer',
    lap: 'Abschnitt',
    timelineEvents: {
      EXPERIMENT_STARTED: 'Experiment gestartet',
      DOSSIER_CHOSEN: 'Vorgang gewählt',
      DOSSIER_CHANGE_CANCELLED: 'Wechsel abgebrochen',
      DOSSIER_CHANGE_CONFIRMED: 'Wechsel bestätigt',
      DOSSIER_SUSPENDED: 'Ausgesetzt',
      DOSSIER_RESUMED: 'Fortgesetzt',
      DOSSIER_TIME_UP: 'Zeit abgelaufen',
      VERDICT: 'Entscheidung',
      RATING_OPENED: 'Bewertung geöffnet',
      RATING_BACK: 'Zurück von der Bewertung',
      RATING_CONFIRMED: 'Bewertung bestätigt',
      NASA_TLX_OPENED: 'NASA-TLX geöffnet',
      NASA_TLX_SUBMITTED: 'NASA-TLX gesendet',
      PAGE_RELOADED: 'Seite neu geladen',
      BOSS_MESSAGE_SENT: 'Nachricht des Chefs gesendet',
      EXPERIMENT_FINISHED: 'Experiment beendet'
    } satisfies Record<ParticipantEventType, string>,
  },
  it: {
    generatedOn: 'Generato il',
    participant: 'Partecipante',
    tocTitle: 'Indice',
    metricsSection: 'COME VENGONO CALCOLATE LE METRICHE',
    metricsCaseAccuracy: 'Accuratezza Caso = Regole Corrette / Regole Totali',
    metricsCaseAccuracyDesc: 'Frazione di regole contrassegnate correttamente (PASS/DENIED). Intervallo 0–1, mostrato in %.',
    metricsCaseTime: 'Tempo = Somma dei giri del caso, in millisecondi',
    metricsCaseTimeDesc: 'Il tempo di lavoro sul caso, come TimeSpent_Ms in cases.csv: il tempo in cui è rimasto sospeso non conta. Mostrato in secondi con un decimale per ogni caso, e come m:ss per ogni fascicolo (i suoi 3 casi) e in totale (i 36 casi sperimentali).',
    metricsDossierAccuracy: 'Accuratezza Fascicolo = Casi Corretti / Casi Totali (3)',
    metricsDossierAccuracyDesc: 'Frazione di casi in cui sia la decisione che tutte le regole sono corrette.',
    metricsGlobalAccuracy: 'Accuratezza Globale = Totale Regole Corrette / Totale Regole (36 casi)',
    metricsRanking: 'Ordine della classifica: più regole corrette; poi meno tempo totale; poi chi ha finito prima',
    metricsRankingDesc: 'Regole corrette e tempo si danno separati e non si combinano mai in un punteggio (ADR 0005). Si classifica solo chi ha finito tutti i fascicoli, e il riscaldamento non conta.',
    metricsDecisionLogic: 'Logica Decisionale',
    metricsApprove: 'APPROVA = Nessuna regola è stata contrassegnata come NON SUPERATO',
    metricsReject: 'RESPINGI = Almeno una regola è stata contrassegnata come NON SUPERATO',
    metricsCorrect: 'Corretto = La decisione è corretta E tutte le regole sono state contrassegnate correttamente',
    baselineSection: 'QUESTIONARIO INIZIALE',
    dossiersSection: 'FASCICOLI DELL\'ESPERIMENTO',
    endSection: 'QUESTIONARIO FINALE',
    locusSection: 'LOCUS DI CONTROLLO INTERNO',
    chartsSection: 'GRAFICI',
    correctRulesChart: 'Regole corrette per fascicolo',
    nasaTlxChart: 'NASA-TLX per Condizione',
    globalSummarySection: 'RIEPILOGO GLOBALE',
    score: 'Punteggio',
    decision: 'Decisione',
    verdict: 'Verdetto',
    timeSpent: 'Tempo impiegato',
    mentalEffort: 'Sforzo mentale',
    interruption: 'interruzione',
    interruptions: 'interruzioni',
    lapTitle: 'Tratto',
    breachedRules: 'Regole violate',
    correct: 'Corretto',
    nasaTlx: 'NASA-TLX',
    comments: 'Commenti',
    noComments: 'Nessun commento.',
    sessionStatus: 'Stato sessione',
    totalScore: 'Punteggio Totale ICI',
    caseNumber: 'Caso',
    dossier: 'Fascicolo',
    none: 'Nessuna',
    page: 'Pagina',
    yes: 'Sì',
    no: 'No',
    overallCorrect: 'Risultato',
    interrupted: 'Interrotto',
    ruleDetails: 'Dettaglio regole',
    correctRules: 'Regole corrette',
    rulesOf: '{correct} su {total}',
    timeOnCases: 'Tempo sui casi',
    accuracy: 'Accuratezza',
    totalElapsed: 'Tempo totale (sec)',
    remaining: 'Rimanente (sec)',
    timedOut: 'Tempo scaduto',
    startedAt: 'Iniziato il',
    finishedAt: 'Completato il',
    failedRule: 'Regola fallita',
    caseData: 'Dati del caso',
    attachments: 'Allegati',
    decisionCorrect: 'Decisione corretta',
    rulesCorrect: 'Regole corrette',
    overallScore: 'Carico di lavoro',
    totalTime: 'Tempo totale',
    experimentFinishedAt: 'Esperimento terminato il',
    timeline: 'Cronologia',
    timelineNote: 'Eventi principali del fascicolo, in UTC. Durata: tempo fino all’evento successivo del fascicolo. Un cambio di fascicolo compare nel fascicolo lasciato, con il nome del fascicolo scelto; il fascicolo in cui si entra inizia con il cambio confermato. Le marcature delle regole non compaiono; sono in rule_events.csv.',
    timelineEmpty: 'Nessun evento registrato per questo fascicolo.',
    timelineTime: 'Ora (UTC)',
    timelineEvent: 'Evento',
    timelineWhere: 'Caso, tratto',
    timelineDetail: 'Dettaglio',
    timelineDuration: 'Durata',
    lap: 'tratto',
    timelineEvents: {
      EXPERIMENT_STARTED: 'Esperimento avviato',
      DOSSIER_CHOSEN: 'Fascicolo scelto',
      DOSSIER_CHANGE_CANCELLED: 'Cambio annullato',
      DOSSIER_CHANGE_CONFIRMED: 'Cambio confermato',
      DOSSIER_SUSPENDED: 'Sospeso',
      DOSSIER_RESUMED: 'Ripreso',
      DOSSIER_TIME_UP: 'Tempo scaduto',
      VERDICT: 'Verdetto',
      RATING_OPENED: 'Valutazione aperta',
      RATING_BACK: 'Indietro dalla valutazione',
      RATING_CONFIRMED: 'Valutazione confermata',
      NASA_TLX_OPENED: 'NASA-TLX aperto',
      NASA_TLX_SUBMITTED: 'NASA-TLX inviato',
      PAGE_RELOADED: 'Pagina ricaricata',
      BOSS_MESSAGE_SENT: 'Messaggio del capo inviato',
      EXPERIMENT_FINISHED: 'Esperimento terminato'
    } satisfies Record<ParticipantEventType, string>,
  },
  fr: {
    generatedOn: 'Généré le',
    participant: 'Participant',
    tocTitle: 'Table des matières',
    metricsSection: 'COMMENT LES MÉTRIQUES SONT CALCULÉES',
    metricsCaseAccuracy: 'Précision du Cas = Règles Correctes / Règles Totales',
    metricsCaseAccuracyDesc: 'Fraction de règles correctement marquées (PASS/DENIED). Intervalle 0–1, affiché en %.',
    metricsCaseTime: 'Temps = Somme des tours du cas, en millisecondes',
    metricsCaseTimeDesc: 'Le temps de travail sur le cas, comme TimeSpent_Ms dans cases.csv : le temps pendant lequel il est resté suspendu ne compte pas. Affiché en secondes avec une décimale pour chaque cas, et en m:ss pour chaque dossier (ses 3 cas) et au total (les 36 cas expérimentaux).',
    metricsDossierAccuracy: 'Précision du Dossier = Cas Corrects / Cas Totaux (3)',
    metricsDossierAccuracyDesc: 'Fraction de cas où à la fois la décision et toutes les règles sont correctes.',
    metricsGlobalAccuracy: 'Précision Globale = Total Règles Correctes / Total Règles (36 cas)',
    metricsRanking: 'Ordre du classement : le plus de règles correctes ; puis le moins de temps total ; puis la fin la plus précoce',
    metricsRankingDesc: 'Les règles correctes et le temps sont donnés séparément et ne sont jamais combinés en un score (ADR 0005). Seuls les participants ayant terminé tous les dossiers sont classés, et l\'échauffement ne compte pas.',
    metricsDecisionLogic: 'Logique de Décision',
    metricsApprove: 'APPROUVER = Aucune règle n\'a été marquée comme ÉCHEC',
    metricsReject: 'REJETER = Au moins une règle a été marquée comme ÉCHEC',
    metricsCorrect: 'Correct = La décision est correcte ET toutes les règles ont été marquées correctement',
    baselineSection: 'QUESTIONNAIRE INITIAL',
    dossiersSection: 'DOSSIERS DE L\'EXPÉRIENCE',
    endSection: 'QUESTIONNAIRE FINAL',
    locusSection: 'LOCUS DE CONTRÔLE INTERNE',
    chartsSection: 'GRAPHIQUES',
    correctRulesChart: 'Règles correctes par dossier',
    nasaTlxChart: 'NASA-TLX par Condition',
    globalSummarySection: 'RÉSUMÉ GLOBAL',
    score: 'Score',
    decision: 'Décision',
    verdict: 'Verdict',
    timeSpent: 'Temps passé',
    mentalEffort: 'Effort mental',
    interruption: 'interruption',
    interruptions: 'interruptions',
    lapTitle: 'Séquence',
    breachedRules: 'Règles enfreintes',
    correct: 'Correct',
    nasaTlx: 'NASA-TLX',
    comments: 'Commentaires',
    noComments: 'Aucun commentaire.',
    sessionStatus: 'Statut de la session',
    totalScore: 'Score Total ICI',
    caseNumber: 'Cas',
    dossier: 'Dossier',
    none: 'Aucune',
    page: 'Page',
    yes: 'Oui',
    no: 'Non',
    overallCorrect: 'Résultat',
    interrupted: 'Interrompu',
    ruleDetails: 'Détail des règles',
    correctRules: 'Règles correctes',
    rulesOf: '{correct} sur {total}',
    timeOnCases: 'Temps sur les cas',
    accuracy: 'Précision',
    totalElapsed: 'Temps total (sec)',
    remaining: 'Restant (sec)',
    timedOut: 'Temps écoulé',
    startedAt: 'Commencé le',
    finishedAt: 'Terminé le',
    failedRule: 'Règle échouée',
    caseData: 'Données du cas',
    attachments: 'Pièces jointes',
    decisionCorrect: 'Décision correcte',
    rulesCorrect: 'Règles correctes',
    overallScore: 'Charge de travail',
    totalTime: 'Temps total',
    experimentFinishedAt: 'Expérience terminée le',
    timeline: 'Chronologie',
    timelineNote: 'Principaux événements du dossier, en UTC. Durée : temps jusqu’à l’événement suivant du dossier. Un changement de dossier figure dans le dossier quitté, avec le nom du dossier choisi ; le dossier dans lequel on entre commence par le changement confirmé. Les marques des règles n’apparaissent pas ; elles sont dans rule_events.csv.',
    timelineEmpty: 'Aucun événement enregistré pour ce dossier.',
    timelineTime: 'Heure (UTC)',
    timelineEvent: 'Événement',
    timelineWhere: 'Cas, séquence',
    timelineDetail: 'Détail',
    timelineDuration: 'Durée',
    lap: 'séquence',
    timelineEvents: {
      EXPERIMENT_STARTED: 'Expérience commencée',
      DOSSIER_CHOSEN: 'Dossier choisi',
      DOSSIER_CHANGE_CANCELLED: 'Changement annulé',
      DOSSIER_CHANGE_CONFIRMED: 'Changement confirmé',
      DOSSIER_SUSPENDED: 'Suspendu',
      DOSSIER_RESUMED: 'Repris',
      DOSSIER_TIME_UP: 'Temps écoulé',
      VERDICT: 'Verdict',
      RATING_OPENED: 'Évaluation ouverte',
      RATING_BACK: 'Retour depuis l’évaluation',
      RATING_CONFIRMED: 'Évaluation confirmée',
      NASA_TLX_OPENED: 'NASA-TLX ouvert',
      NASA_TLX_SUBMITTED: 'NASA-TLX envoyé',
      PAGE_RELOADED: 'Page rechargée',
      BOSS_MESSAGE_SENT: 'Message du chef envoyé',
      EXPERIMENT_FINISHED: 'Expérience terminée'
    } satisfies Record<ParticipantEventType, string>,
  }
}

/**
 * Labels of "How to read this report". The guide is the codebook, in English like
 * codebook.csv (a default decision, open to review), so its labels stay in English too
 * instead of following the languages of PDF_LABELS.
 */
const GUIDE_LABELS = {
  section: 'HOW TO READ THIS REPORT',
  note: 'What each time and each field of the export means. This guide is generated from codebook.csv, in its very words, so that the report and the CSV files never disagree. The times of every file come first, clock times (ISO 8601 UTC) and durations; then the other fields, file by file.',
  times: 'Times',
  sharedColumns: 'Columns shared by the files',
  file: 'File',
  column: 'Column',
  unit: 'Unit or values',
  description: 'Description'
}

type BaselineSnapshot = {
  age: number
  gender: string
  study: string
  work: string
  computerUse: string
  dominantHand: string
  wearGlasses: string
  drowsiness: string
  hunger: string
  timeSinceSmoke: string
  timeSinceCaffeine: string
  timeSinceAlcohol: string
  timeSinceActivity: string
  timeSinceStress: string
}

type DossierSnapshot = {
  orderIndex: number
  /** Internal name, e.g. "1_E_NI_International Mobility (Ph.D.)". Carries the call, the
   *  difficulty and the case set; the interruption also needs the participant's version. */
  dossierKey?: string
  dossierName: string
  sessionStatus: string
  elapsedTimeSecs: number
  startedAt: string
  finishedAt: string
  remainingTime: number
  /** The 180 s dossier clock reached zero, as Timed_Out of dossiers.csv. */
  timedOut?: boolean
  dossierAccuracy?: number
  /** The two figures of the dossier (ADR 0005), as scoring gives them: the rules judged
   *  correctly, the rules, and the time on its cases in milliseconds. */
  correctRules?: number
  totalRules?: number
  timeMs?: number
  cases: {
    caseNumber: string
    decision: string
    verdictMode: string
    breachedRuleIds: string[]
    timeSpentSecs: number
    /** The sum of the laps in milliseconds: the time of the case (ADR 0005). */
    timeSpentMs?: number
    mentalEffort: number | string
    correctDecision: string
    failedRule: string
    correctRulesCount?: number
    totalRulesCount?: number
    caseAccuracy?: number
    lapsCount: number
    laps: { lapNumber: number; sessionTimeSecs: number; sessionTimeMs?: number }[]
    decisionCorrect: boolean
    rulesCorrect: boolean
    isCorrect: boolean
    interruptionFlag: boolean
    remainingTime: number
    createdAt: string
    ruleResults: { ruleId: string; userMark: string; correctMark: string; isCorrect: boolean }[]
    visibleData: string
    attachments: string
  }[]
  /** Null when no NASA-TLX was stored: reported as not submitted, never as zeros. */
  nasaTlx: {
    mentalDemand: number
    physicalDemand: number
    temporalDemand: number
    performance: number
    effort: number
    frustration: number
    mentalWeight: number
    physicalWeight: number
    temporalWeight: number
    performanceWeight: number
    effortWeight: number
    frustrationWeight: number
    overallScore: number
  } | null
}

type EndSnapshot = {
  date: string
  time: string
  participantNumber: string
  expertiseFrequency: string
  willingnessRepetitiveTasks: number | string
  willingnessDifferentTasks: number | string
  learningImprovement: string
  stressSelfFeeling: number | string
  taskDelegatedPreference: string
  stressfulFeature: string
  comments: string
  internalLocusResponses: string[]
  internalControlScore: number
  email?: string | null
}

const formatPct = (value: number | undefined | null, digits = 2): string => {
  if (value === undefined || value === null || Number.isNaN(value)) return '-'
  return `${(value * 100).toFixed(digits)}%`
}

/** A time in seconds with one decimal, "41.5s"; '-' when there is none (caseTimeMs gives ''). */
const secondsOrDash = (ms: number | ''): string => (ms === '' ? '-' : formatSecondsOneDecimal(ms))

/** "6 of 9", the rules judged correctly out of the rules; '-' without them. */
const rulesOf = (correct: number | undefined, total: number | undefined): string =>
  correct !== undefined && total !== undefined ? formatRulesOf(PDF_LABELS.en.rulesOf, correct, total) : '-'

const YES_NO = (b: boolean, lang: 'en' | 'es' | 'de' | 'it' | 'fr'): string => {
  if (b) {
    if (lang === 'es') return 'Sí'
    if (lang === 'de') return 'Ja'
    if (lang === 'it') return 'Sì'
    if (lang === 'fr') return 'Oui'
    return 'Yes'
  }
  if (lang === 'de') return 'Nein'
  if (lang === 'it' || lang === 'fr') return 'Non'
  if (lang === 'es') return 'No'
  return 'No'
}

/** Width and height in pixels of a PNG, read from its IHDR chunk. */
export const pngSize = (png: Buffer): { width: number; height: number } => {
  const signature = '89504e470d0a1a0a'
  if (png.length < 24 || png.subarray(0, 8).toString('hex') !== signature || png.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('pngSize: not a PNG image')
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
}

const GREEN_HEX = '#16a34a'
const RED_HEX = '#dc2626'

export async function buildFullExperimentPdf(input: {
  participantNumber: string
  participantId: string
  /** Counterbalancing version: with each dossier's case set, it gives the interruption. */
  version: Version
  baselineQuestionnaire: BaselineSnapshot
  dossiers: DossierSnapshot[]
  endQuestionnaire?: EndSnapshot | null
  language: 'en' | 'es' | 'de' | 'it' | 'fr'
  globalAccuracy?: number
  /** The two figures of the experiment (ADR 0005), over its experimental cases: the
   *  rules judged correctly, the rules, and the time on the cases in milliseconds. */
  totalCorrectRules?: number
  totalRules?: number
  totalTimeMs?: number
  experimentFinishedAt?: string
  /** Event log of the participant session: each dossier's timeline is drawn from it. */
  events?: EventExport[]
  /** The participant had not finished the experiment: the report says so on its first page. */
  partial?: boolean
}): Promise<Buffer> {
  // The report is a researcher-facing artefact: keep it in one language for every
  // participant instead of following the participant's UI language, which used to
  // mix localized section titles with hardcoded English field labels.
  const PL = PDF_LABELS.en
  const items = input.language === 'es' ? INTERNAL_CONTROL_ITEMS_ES : input.language === 'de' ? INTERNAL_CONTROL_ITEMS_DE : input.language === 'it' ? INTERNAL_CONTROL_ITEMS_IT : input.language === 'fr' ? INTERNAL_CONTROL_ITEMS_FR : INTERNAL_CONTROL_ITEMS
  const locusLabels = input.language === 'es' ? LOCUS_OPTION_LABELS_ES : input.language === 'de' ? LOCUS_OPTION_LABELS_DE : input.language === 'it' ? LOCUS_OPTION_LABELS_IT : input.language === 'fr' ? LOCUS_OPTION_LABELS_FR : LOCUS_OPTION_LABELS

  const PDFDocument = (await import('pdfkit')).default

  const doc = new PDFDocument({
    size: 'A4',
    margin: 42,
    bufferPages: true
  })

  const buffers: Buffer[] = []
  doc.on('data', chunk => buffers.push(chunk as Buffer))
  const finished = new Promise<void>((resolve, reject) => {
    doc.on('end', () => resolve())
    doc.on('error', err => reject(err))
  })

  // Page numbers
  const pageNumbers: number[] = []
  let isAddingFooter = false
  doc.on('pageAdded', () => {
    const count = doc.bufferedPageRange().count
    pageNumbers.push(count)
    if (!isAddingFooter) {
      isAddingFooter = true
      try {
        addPageFooter()
      } finally {
        isAddingFooter = false
      }
    }
  })

  const addPageFooter = () => {
    const total = doc.bufferedPageRange().count
    const bottom = doc.page.height - doc.page.margins.bottom
    const footerY = bottom - 14
    doc.save()
    doc.fontSize(8).fillColor('#94a3b8').font('Helvetica')
    // Use absolute y ABOVE the bottom margin to avoid triggering auto page break
    const originalY = doc.y
    doc.y = footerY
    doc.text(`${PL.page} ${total}`, doc.page.margins.left, footerY, {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      align: 'center',
      continued: false
    })
    doc.y = originalY
    doc.restore()
  }

  /** The title of a section and, given `outlineLabel`, its bookmark, returned for the bookmarks under it. */
  const drawSectionTitle = (title: string, outlineLabel?: string) => {
    doc.moveDown(0.8)
    doc.x = doc.page.margins.left
    doc.fontSize(15).fillColor('#0f172a').font('Helvetica-Bold').text(title)
    doc.moveTo(doc.x, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y)
      .strokeColor('#cbd5f5').stroke()
    doc.moveDown(0.4)
    doc.fillColor('#0f172a').font('Helvetica').fontSize(10)
    return outlineLabel ? doc.outline.addItem(outlineLabel, { expanded: true }) : undefined
  }

  /**
   * Starts a new page when the next `height` points would run into the page footer, and
   * says whether it did. Rows placed at an absolute height need it: without it, a table
   * that reaches the bottom of a page loses its remaining rows.
   */
  const ensureRoom = (height: number): boolean => {
    if (doc.y + height <= doc.page.height - doc.page.margins.bottom - 24) return false
    doc.addPage()
    return true
  }

  /**
   * Draws a PNG across the printable width, under its `title` if given, and leaves the
   * cursor under the image. pdfkit only moves the cursor after `doc.image` when it gets
   * no `y`, so the image is placed at an explicit `y` and the cursor is moved here. When
   * the title and the image don't fit in what is left of the page, both go to the next one.
   */
  const drawImage = (png: Buffer, title?: string) => {
    const left = doc.page.margins.left
    const printableWidth = doc.page.width - left - doc.page.margins.right
    const { width: pxWidth, height: pxHeight } = pngSize(png)
    const titleOf = () => doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
    const titleHeight = title
      ? titleOf().heightOfString(title, { width: printableWidth }) + doc.currentLineHeight(true) * 0.2
      : 0
    // An image taller than a whole page is scaled down to fit one, title included.
    const pageRoom = doc.page.height - doc.page.margins.top - doc.page.margins.bottom - 24 - titleHeight
    const width = Math.min(printableWidth, pageRoom * pxWidth / pxHeight)
    const height = width * pxHeight / pxWidth

    ensureRoom(titleHeight + height)
    doc.x = left
    if (title) {
      titleOf().text(title, left, doc.y, { width: printableWidth })
      doc.moveDown(0.2)
    }
    const y = doc.y
    doc.image(png, left, y, { width })
    doc.x = left
    doc.y = y + height
  }

  /** What sits right above a table, such as a title or a note, and the height it takes. */
  type TableHeading = { height: number; draw: () => void }

  /**
   * How many rows of a key-value table go to the next page with its heading when they don't
   * fit: a few, so that the heading never has a single row under it.
   */
  const KEY_VALUE_ROWS_WITH_HEADING = 3

  /**
   * Rows of a label and its value, under `heading` if given. The heading goes to the next
   * page with the first rows rather than stay alone at the foot of a page.
   */
  const drawKeyValueTable = (rows: { label: string; value: string }[], options?: {
    valueColor?: string
    labelWidth?: number
    heading?: TableHeading
  }) => {
    const colLabelWidth = options?.labelWidth ?? 200
    const heightOf = ({ label, value }: { label: string; value: string }) => Math.max(
      doc.font('Helvetica-Bold').fontSize(10).heightOfString(label, { width: colLabelWidth }),
      doc.font('Helvetica').fontSize(10).heightOfString(value || '-', { width: 320 })
    )
    if (options?.heading) {
      ensureRoom(options.heading.height + rows.slice(0, KEY_VALUE_ROWS_WITH_HEADING)
        .reduce((height, row) => height + heightOf(row) + doc.currentLineHeight(true) * 0.2, 0))
      options.heading.draw()
    }
    rows.forEach(row => {
      const { label, value } = row
      ensureRoom(heightOf(row))
      const startY = doc.y
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#1e293b')
        .text(label, doc.page.margins.left, startY, { width: colLabelWidth })
      doc.font('Helvetica').fontSize(10)
        .fillColor(options?.valueColor ?? '#0f172a')
        .text(value || '-', doc.page.margins.left + colLabelWidth + 8, startY, { width: 320 })
      doc.moveDown(0.2)
    })
    doc.x = doc.page.margins.left
  }

  const colorBool = (b: boolean): string => b ? GREEN_HEX : RED_HEX

  type TableColumn = { header: string; width: number; align?: 'left' | 'right'; bold?: boolean }
  type TableRow = { cells: string[]; color?: string; bold?: boolean }

  /**
   * A table in small print under its heading, its rows placed at absolute heights: each row
   * as tall as its tallest cell, an empty cell shown as "-". The heading goes to the next page
   * with the header and the first row rather than stay alone at the foot of a page, and a
   * table that goes on in the next page starts there with its header again.
   */
  const drawTable = (heading: TableHeading, columns: TableColumn[], rows: TableRow[]) => {
    const columnGap = 2
    const rowGap = 2
    const left = doc.page.margins.left
    const xs = columns.map((_, i) => left + columns.slice(0, i).reduce((x, c) => x + c.width + columnGap, 0))
    const header: TableRow = { cells: columns.map(c => c.header), color: '#334155', bold: true }
    const fontOf = (row: TableRow, i: number) => (row.bold || columns[i].bold ? 'Helvetica-Bold' : 'Helvetica')
    const heightOf = (row: TableRow) => rowGap + Math.max(...row.cells.map((cell, i) =>
      doc.font(fontOf(row, i)).fontSize(8).heightOfString(cell || '-', { width: columns[i].width })))
    const place = (row: TableRow) => {
      const height = heightOf(row)
      const y = doc.y
      row.cells.forEach((cell, i) => {
        // The colour goes on every row: after a page break the footer leaves its own behind.
        doc.font(fontOf(row, i)).fontSize(8).fillColor(row.color ?? '#0f172a')
          .text(cell || '-', xs[i], y, { width: columns[i].width, align: columns[i].align ?? 'left' })
      })
      doc.x = left
      doc.y = y + height
    }

    ensureRoom(heading.height + heightOf(header) + (rows.length > 0 ? heightOf(rows[0]) : 0))
    heading.draw()
    place(header)
    for (const row of rows) {
      if (ensureRoom(heightOf(row))) place(header)
      place(row)
    }
    doc.fillColor('#0f172a')
  }

  const timelines = new Map(buildDossierTimelines({ dossiers: input.dossiers, events: input.events }).map(t => [t.orderIndex, t.entries]))

  /**
   * The dossier's timeline as buildDossierTimelines prepares it: one row per event, with
   * its UTC time, what happened, the case and lap, the detail and how long it lasted until
   * the next event of the dossier.
   */
  const drawTimeline = (entries: TimelineEntry[]) => {
    doc.moveDown(0.4)
    doc.x = doc.page.margins.left
    const heading: TableHeading = {
      height: doc.font('Helvetica-Bold').fontSize(11).heightOfString(PL.timeline) +
        doc.font('Helvetica').fontSize(8).heightOfString(PL.timelineNote) + 8,
      draw: () => {
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(PL.timeline)
        doc.font('Helvetica').fontSize(8).fillColor('#64748b').text(PL.timelineNote)
        doc.moveDown(0.3)
      }
    }
    if (entries.length === 0) {
      ensureRoom(heading.height + doc.font('Helvetica').fontSize(9).heightOfString(PL.timelineEmpty))
      heading.draw()
      doc.font('Helvetica').fontSize(9).fillColor('#64748b').text(PL.timelineEmpty)
      doc.fillColor('#0f172a')
      return
    }
    drawTable(heading, [
      { header: PL.timelineTime, width: 68 },
      { header: PL.timelineEvent, width: 132 },
      { header: PL.timelineWhere, width: 110 },
      { header: PL.timelineDetail, width: 136 },
      { header: PL.timelineDuration, width: 56, align: 'right' }
    ], entries.map((entry): TableRow => {
      const where = [
        entry.caseNumber ? `${PL.caseNumber} ${entry.caseNumber}` : '',
        entry.lapNumber !== null ? `${PL.lap} ${entry.lapNumber}` : ''
      ].filter(Boolean).join(', ')
      return {
        cells: [
          entry.occurredAt.slice(11, 23),
          PL.timelineEvents[entry.type as ParticipantEventType] ?? entry.type,
          where,
          entry.detail ?? '',
          entry.durationMs !== null ? `${(entry.durationMs / 1000).toFixed(1)} s` : ''
        ],
        color: entry.type === 'DOSSIER_TIME_UP' ? RED_HEX : undefined
      }
    }))
  }

  /**
   * "How to read this report": every time and every field of the export, in the words of the
   * codebook. buildReportGuide arranges them, the times first; this only draws them, with a
   * bookmark for each part.
   */
  const drawReportGuide = () => {
    const guide = buildReportGuide()
    doc.addPage()
    const bookmark = drawSectionTitle(GUIDE_LABELS.section, GUIDE_LABELS.section)
    doc.font('Helvetica').fontSize(9).fillColor('#475569').text(GUIDE_LABELS.note)

    const drawPart = (title: string, columns: TableColumn[], rows: TableRow[]) => {
      doc.moveDown(0.8)
      doc.x = doc.page.margins.left
      drawTable({
        height: doc.font('Helvetica-Bold').fontSize(10).heightOfString(title) + 4,
        draw: () => {
          bookmark?.addItem(title)
          doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text(title)
          doc.moveDown(0.2)
        }
      }, columns, rows)
    }

    const timeColumns: TableColumn[] = [
      { header: GUIDE_LABELS.file, width: 60 },
      { header: GUIDE_LABELS.column, width: 110, bold: true },
      { header: GUIDE_LABELS.unit, width: 60 },
      { header: GUIDE_LABELS.description, width: 274 }
    ]
    drawPart(GUIDE_LABELS.times, timeColumns, guide.times.map(e => ({ cells: [e.file, e.column, e.unit, e.description] })))

    const fieldColumns: TableColumn[] = [
      { header: GUIDE_LABELS.column, width: 132, bold: true },
      { header: GUIDE_LABELS.unit, width: 130 },
      { header: GUIDE_LABELS.description, width: 242 }
    ]
    for (const { file, entries } of guide.fields) {
      const title = file === ALL_FILES ? GUIDE_LABELS.sharedColumns : file
      drawPart(title, fieldColumns, entries.map(e => ({ cells: [e.column, e.unit, e.description] })))
    }
  }

  const drawMetricsExplanation = () => {
    const L = PDF_LABELS.en
    doc.addPage()
    drawSectionTitle(L.metricsSection, L.metricsSection)

    const blocks = [
      { title: L.metricsCaseAccuracy, desc: L.metricsCaseAccuracyDesc },
      { title: L.metricsCaseTime, desc: L.metricsCaseTimeDesc },
      { title: L.metricsDossierAccuracy, desc: L.metricsDossierAccuracyDesc },
      { title: L.metricsGlobalAccuracy, desc: '' },
      { title: L.metricsRanking, desc: L.metricsRankingDesc },
    ]

    for (const block of blocks) {
      doc.moveDown(0.3)
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text(block.title)
      if (block.desc) {
        doc.font('Helvetica').fontSize(9).fillColor('#475569').text(block.desc)
      }
    }

    doc.moveDown(0.5)
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text(L.metricsDecisionLogic)
    doc.font('Helvetica').fontSize(9).fillColor('#475569')
    doc.text(L.metricsApprove)
    doc.text(L.metricsReject)
    doc.text(L.metricsCorrect)
  }

  // --- Generate charts (before PDF construction so images are ready) ---

  const factorsOf = (d: DossierSnapshot) => parseExperimentFactors(d.dossierKey || d.dossierName, input.version)

  // The supervisor hands the tasks out in a shuffled sequence, so orderIndex says
  // nothing about what the participant experienced. Rank by actual start time.
  const startOrder = new Map<number, number>()
  input.dossiers
    .filter(d => d.startedAt)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .forEach((d, i) => startOrder.set(d.orderIndex, i + 1))

  const dossiersInOrder = [...input.dossiers].sort((a, b) => {
    const ra = startOrder.get(a.orderIndex) ?? Number.MAX_SAFE_INTEGER
    const rb = startOrder.get(b.orderIndex) ?? Number.MAX_SAFE_INTEGER
    return ra - rb
  })

  const drawConditionSummary = () => {
    const cells = new Map<string, DossierSnapshot[]>()
    for (const d of input.dossiers) {
      const key = factorsOf(d).condition
      if (!key) continue
      cells.set(key, [...(cells.get(key) ?? []), d])
    }
    if (cells.size === 0) return

    doc.moveDown(0.8)
    drawSectionTitle('DESIGN SUMMARY (2x2)', 'DESIGN SUMMARY (2x2)')

    const cols = [
      { label: 'Condition', width: 96 },
      { label: 'Set', width: 30 },
      { label: 'Rules', width: 36 },
      { label: 'Cases', width: 44 },
      { label: 'Rule acc.', width: 62 },
      { label: 'Mean time', width: 68 },
      { label: 'Misses', width: 50 },
      { label: 'False al.', width: 56 },
      { label: 'NASA-TLX', width: 62 }
    ]
    const rowY = () => doc.y
    const drawRow = (values: string[], bold: boolean) => {
      const y = rowY()
      let x = doc.page.margins.left
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9)
        .fillColor(bold ? '#0f172a' : '#1e293b')
      cols.forEach((col, i) => {
        doc.text(values[i] ?? '', x, y, { width: col.width })
        x += col.width
      })
      doc.y = y + 14
    }

    drawRow(cols.map(c => c.label), true)
    doc.moveTo(doc.page.margins.left, doc.y - 3)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y - 3)
      .strokeColor('#cbd5f5').stroke()

    for (const condition of ['E_NI', 'E_I', 'D_NI', 'D_I']) {
      const group = cells.get(condition)
      if (!group) continue
      const f = factorsOf(group[0])
      const allCases = group.flatMap(d => d.cases)
      const accuracies = allCases
        .map(c => c.caseAccuracy)
        .filter((v): v is number => typeof v === 'number')
      const meanAccuracy = accuracies.length
        ? accuracies.reduce((sum, v) => sum + v, 0) / accuracies.length
        : undefined
      // In milliseconds, as Mean_TimeSpent_Ms of conditions.csv: whole seconds lose half
      // a second per case on average (#72).
      const times = allCases.map(caseTimeMs).filter((v): v is number => typeof v === 'number')
      const meanTimeMs = times.length ? times.reduce((sum, v) => sum + v, 0) / times.length : ''
      let misses = 0
      let falseAlarms = 0
      for (const c of allCases) {
        for (const rr of c.ruleResults) {
          if (rr.correctMark === 'DENIED' && rr.userMark === 'PASS') misses++
          if (rr.correctMark === 'PASS' && rr.userMark === 'DENIED') falseAlarms++
        }
      }
      // Mean over the dossiers that have a questionnaire; a missing one is not a 0.
      const tlxScores = group.flatMap(d => (d.nasaTlx ? [d.nasaTlx.overallScore] : []))
      const meanTlx = tlxScores.length
        ? (tlxScores.reduce((sum, v) => sum + v, 0) / tlxScores.length).toFixed(1)
        : '-'
      drawRow([
        `${f.difficultyLabel} / ${f.interruption}`,
        String(f.caseSet),
        String(f.rulesCount),
        String(allCases.length),
        formatPct(meanAccuracy),
        secondsOrDash(meanTimeMs),
        String(misses),
        String(falseAlarms),
        tlxScores.length < group.length ? `${meanTlx}*` : meanTlx
      ], false)
    }
    doc.moveDown(0.6)
    doc.font('Helvetica').fontSize(8).fillColor('#64748b')
      .text(`Version ${input.version}: each cell is the condition the participant lived; Set = case set of its dossiers. `
        + 'Rule acc. = mean fraction of rules judged correctly. Misses = breached rules left as PASS; False al. = rules that hold but were flagged. * = NASA-TLX missing for some dossier of the cell; the mean leaves it out.',
        doc.page.margins.left, doc.y, { width: doc.page.width - doc.page.margins.left - doc.page.margins.right })
    doc.fillColor('#0f172a').fontSize(10)
  }


  const chartData: DossierChartData[] = input.dossiers.map(d => ({
    name: d.dossierName,
    correctRules: d.correctRules,
    totalRules: d.totalRules
  }))
  // #69: by condition, as the 2x2 summary; the NASA-TLX of each dossier is in its section.
  const nasaTlxCells = nasaTlxByCondition(input.dossiers.map(d => ({
    condition: factorsOf(d).condition,
    nasaTlx: d.nasaTlx
      ? {
          mentalDemand: d.nasaTlx.mentalDemand,
          physicalDemand: d.nasaTlx.physicalDemand,
          temporalDemand: d.nasaTlx.temporalDemand,
          performance: d.nasaTlx.performance,
          effort: d.nasaTlx.effort,
          frustration: d.nasaTlx.frustration,
          overallScore: d.nasaTlx.overallScore
        }
      : null
  })))

  let correctRulesChartPng: Buffer | null = null
  let nasaTlxChartPng: Buffer | null = null
  let globalCardPng: Buffer | null = null

  try {
    correctRulesChartPng = await generateCorrectRulesBarChart(chartData)
    nasaTlxChartPng = await generateNasaTlxBarChart(nasaTlxCells)
    globalCardPng = await generateGlobalSummaryCard({
      correctRulesText: input.totalCorrectRules !== undefined && input.totalRules !== undefined
        ? formatRulesWithShare(PL.rulesOf, input.totalCorrectRules, input.totalRules)
        : undefined,
      totalTimeText: input.totalTimeMs !== undefined ? formatMinutesSeconds(input.totalTimeMs) : undefined,
      experimentFinishedAt: input.experimentFinishedAt
    })
  } catch (err) {
    console.warn('⚠️ Could not generate charts for PDF:', err)
  }

  // --- PAGE 1: Header + TOC ---
  doc.font('Helvetica-Bold').fontSize(20).fillColor('#0f172a').text('Full Experiment Report')
  doc.moveDown(0.3)
  doc.font('Helvetica').fontSize(10).fillColor('#475569')
    .text(`${PL.participant}: ${input.participantNumber} (${input.participantId})`)
  doc.text(`Version: ${input.version} (interrupted case set: ${input.version === 'A' ? 2 : 1})`)
  if (input.partial) {
    doc.font('Helvetica-Bold').fillColor('#b45309')
      .text('PARTIAL EXPORT: the participant had not finished the experiment.')
    doc.font('Helvetica').fillColor('#475569')
  }
  doc.text(`${PL.generatedOn}: ${new Date().toISOString()}`)

  doc.moveDown(1)
  drawSectionTitle(PL.tocTitle, PL.tocTitle)
  doc.font('Helvetica').fontSize(10).fillColor('#1e293b')
  doc.text(PL.metricsSection, { indent: 16 })
  doc.text(PL.baselineSection, { indent: 16 })
  doc.text(PL.dossiersSection, { indent: 16 })
  doc.text(PL.chartsSection, { indent: 16 })
  if (input.endQuestionnaire) {
    doc.text(PL.endSection, { indent: 16 })
    doc.text(PL.locusSection, { indent: 16 })
  }
  doc.text(PL.globalSummarySection, { indent: 16 })
  doc.text(GUIDE_LABELS.section, { indent: 16 })

  drawConditionSummary()

  // --- Metrics ---
  drawMetricsExplanation()

  // --- Baseline ---
  drawSectionTitle(PL.baselineSection, PL.baselineSection)
  drawKeyValueTable([
    { label: 'Age', value: String(input.baselineQuestionnaire.age) },
    { label: 'Gender', value: input.baselineQuestionnaire.gender },
    { label: 'Study', value: input.baselineQuestionnaire.study },
    { label: 'Current Work', value: input.baselineQuestionnaire.work },
    { label: 'Computer Use', value: input.baselineQuestionnaire.computerUse },
    { label: 'Dominant Hand', value: input.baselineQuestionnaire.dominantHand },
    { label: 'Glasses or contact lenses', value: input.baselineQuestionnaire.wearGlasses },
    { label: 'Drowsiness', value: input.baselineQuestionnaire.drowsiness },
    { label: 'Hunger', value: input.baselineQuestionnaire.hunger },
    { label: 'Time Since Smoke', value: input.baselineQuestionnaire.timeSinceSmoke },
    { label: 'Time Since Caffeine', value: input.baselineQuestionnaire.timeSinceCaffeine },
    { label: 'Time Since Alcohol', value: input.baselineQuestionnaire.timeSinceAlcohol },
    { label: 'Time Since Activity', value: input.baselineQuestionnaire.timeSinceActivity },
    { label: 'Time Since Stress', value: input.baselineQuestionnaire.timeSinceStress }
  ])

  // --- Dossiers ---
  drawSectionTitle(PL.dossiersSection, PL.dossiersSection)
  // Interrupted: suspended by a change of dossier and resumed, not just reloaded.
  const laps = lapsOf(input.events)
  dossiersInOrder.forEach(dossier => {
    doc.addPage()
    const seq = startOrder.get(dossier.orderIndex)
    const f = factorsOf(dossier)
    const dossierOutline = `${seq ? `${seq}. ` : ''}${dossier.dossierName}`
      + (f.condition ? ` - ${f.difficultyLabel} / ${f.interruptionLabel}` : ` - ${f.phase}`)
    drawSectionTitle(dossierOutline, dossierOutline)

    const interruptedCases = dossier.cases.filter(c => laps.interrupted(c)).length
    const ruleAccuracies = dossier.cases
      .map(c => c.caseAccuracy)
      .filter((v): v is number => typeof v === 'number')
    const meanRuleAccuracy = ruleAccuracies.length
      ? ruleAccuracies.reduce((sum, v) => sum + v, 0) / ruleAccuracies.length
      : undefined

    drawKeyValueTable([
      { label: 'Worked on', value: startOrder.get(dossier.orderIndex) ? `#${startOrder.get(dossier.orderIndex)} of ${startOrder.size}` : '-' },
      { label: 'Condition', value: f.condition ? `${f.difficultyLabel} / ${f.interruptionLabel} (${f.rulesCount} rules)` : f.phase },
      { label: 'Case set', value: f.caseSet ? `${f.caseSet} (interrupted in version ${f.caseSet === 1 ? 'B' : 'A'})` : '-' },
      { label: PL.sessionStatus, value: dossier.sessionStatus },
      { label: PL.totalElapsed, value: String(dossier.elapsedTimeSecs) },
      { label: PL.remaining, value: String(dossier.remainingTime) },
      { label: PL.timedOut, value: dossier.timedOut ? PL.yes : PL.no },
      { label: PL.startedAt, value: dossier.startedAt || '-' },
      { label: PL.finishedAt, value: dossier.finishedAt || '-' },
      { label: 'Rule accuracy (mean of cases)', value: formatPct(meanRuleAccuracy) },
      { label: 'Case accuracy (all-or-nothing)', value: formatPct(dossier.dossierAccuracy) },
      { label: PL.correctRules, value: rulesOf(dossier.correctRules, dossier.totalRules) },
      { label: PL.timeOnCases, value: dossier.timeMs !== undefined ? formatMinutesSeconds(dossier.timeMs) : '-' },
      { label: 'Cases interrupted', value: `${interruptedCases} of ${dossier.cases.length}` }
    ])

    doc.moveDown(0.4)
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text('Cases')
    doc.moveDown(0.2)

    dossier.cases.forEach(caseItem => {
      // Case header with color indicator for correctness
      doc.font('Helvetica-Bold').fontSize(10)
      doc.fillColor(colorBool(caseItem.isCorrect))
        .text(`${PL.caseNumber} ${caseItem.caseNumber}  [${caseItem.isCorrect ? 'OK' : 'X'}]`)
      doc.font('Helvetica').fontSize(9).fillColor('#0f172a')

      const decisionLine = `  ${PL.decision}: ${caseItem.decision} | ${PL.verdict}: ${caseItem.verdictMode}`
      doc.text(decisionLine)

      doc.text(`  ${PL.breachedRules}: ${caseItem.breachedRuleIds.join(', ') || '-'}`)

      const timeSpent = secondsOrDash(caseTimeMs(caseItem))
      if (caseItem.lapsCount > 1) {
        // Every lap is listed, but only a change of dossier interrupts the case: the lap a
        // reload or a logout opens is not an interruption, as Suspensions of full_experiment.csv.
        const suspensions = laps.suspensions(caseItem)
        const interruptionNote = suspensions > 0
          ? `  (${suspensions} ${suspensions === 1 ? PL.interruption : PL.interruptions})`
          : ''
        doc.text(`  ${PL.timeSpent}: ${timeSpent} | ${PL.mentalEffort} (${MENTAL_EFFORT_MIN}-${MENTAL_EFFORT_MAX}): ${caseItem.mentalEffort}${interruptionNote}`)
        doc.font('Helvetica').fontSize(8).fillColor('#64748b')
        caseItem.laps.forEach(lap => {
          doc.text(`    ${PL.lapTitle} ${lap.lapNumber}: ${formatSecondsOneDecimal(lap.sessionTimeMs ?? lap.sessionTimeSecs * 1000)}`)
        })
        doc.font('Helvetica').fontSize(9).fillColor('#0f172a')
      } else {
        doc.text(`  ${PL.timeSpent}: ${timeSpent} | ${PL.mentalEffort} (${MENTAL_EFFORT_MIN}-${MENTAL_EFFORT_MAX}): ${caseItem.mentalEffort}`)
      }

      doc.text(`  ${PL.correct}: ${caseItem.correctDecision || '-'} | ${PL.failedRule}: ${caseItem.failedRule || '-'}`)
      const rulesCountStr = (caseItem.correctRulesCount !== undefined && caseItem.totalRulesCount !== undefined)
        ? `${caseItem.correctRulesCount}/${caseItem.totalRulesCount}`
        : '-'
      doc.text(`  ${PL.correctRules}: ${rulesCountStr} | ${PL.accuracy}: ${formatPct(caseItem.caseAccuracy)}`)

      // Decision/rule correctness with colors
      const decColor = colorBool(caseItem.decisionCorrect)
      const rulesColor = colorBool(caseItem.rulesCorrect)
      const overallColor = colorBool(caseItem.isCorrect)
      doc.text('  ', { continued: true })
      doc.fillColor(decColor).text(`${PL.decisionCorrect}: ${YES_NO(caseItem.decisionCorrect, 'en')}`, { continued: true })
      doc.fillColor('#0f172a').text(' | ', { continued: true })
      doc.fillColor(rulesColor).text(`${PL.rulesCorrect}: ${YES_NO(caseItem.rulesCorrect, 'en')}`, { continued: true })
      doc.fillColor('#0f172a').text(' | ', { continued: true })
      doc.fillColor(overallColor).text(`${PL.overallCorrect}: ${YES_NO(caseItem.isCorrect, 'en')}`)

      if (laps.interrupted(caseItem)) {
        doc.fillColor(RED_HEX).text(`  ${PL.interrupted}: ${PL.yes}`)
      }
      doc.fillColor('#0f172a')

      if (caseItem.ruleResults.length > 0) {
        doc.text(`  ${PL.ruleDetails}:`)
        doc.font('Helvetica').fontSize(8)
        caseItem.ruleResults.forEach(rr => {
          doc.fillColor(rr.isCorrect ? GREEN_HEX : RED_HEX)
          doc.text(`    ${rr.ruleId}: mark=${rr.userMark} correct=${rr.correctMark} ${rr.isCorrect ? 'OK' : 'X'}`)
        })
        doc.fillColor('#0f172a').font('Helvetica').fontSize(9)
      }

      if (caseItem.attachments) {
        doc.text(`  ${PL.attachments}: ${caseItem.attachments}`)
      }
      doc.moveDown(0.3)
    })

    drawTimeline(timelines.get(dossier.orderIndex) ?? [])

    // NASA-TLX within dossier
    doc.moveDown(0.4)
    const printableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right
    const tlxHeading: TableHeading = {
      height: doc.font('Helvetica-Bold').fontSize(11).heightOfString(PL.nasaTlx, { width: printableWidth }) + doc.currentLineHeight(true) * 0.2,
      draw: () => {
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(PL.nasaTlx, doc.page.margins.left, doc.y, { width: printableWidth })
        doc.moveDown(0.2)
      }
    }
    const tlx = dossier.nasaTlx
    if (!tlx) {
      const notSubmitted = 'Not submitted: no NASA-TLX is stored for this dossier. Treat it as missing data, not as zeros.'
      ensureRoom(tlxHeading.height + doc.font('Helvetica').fontSize(10).heightOfString(notSubmitted, { width: printableWidth }))
      tlxHeading.draw()
      doc.font('Helvetica').fontSize(10).fillColor('#b91c1c').text(notSubmitted, { width: printableWidth })
      doc.fillColor('#0f172a')
      return
    }
    drawKeyValueTable([
      { label: 'Mental demand', value: String(tlx.mentalDemand) },
      { label: 'Physical demand', value: String(tlx.physicalDemand) },
      { label: 'Temporal demand', value: String(tlx.temporalDemand) },
      { label: 'Performance', value: String(tlx.performance) },
      { label: 'Effort', value: String(tlx.effort) },
      { label: 'Frustration', value: String(tlx.frustration) },
      { label: 'Mental weight', value: String(tlx.mentalWeight) },
      { label: 'Physical weight', value: String(tlx.physicalWeight) },
      { label: 'Temporal weight', value: String(tlx.temporalWeight) },
      { label: 'Performance weight', value: String(tlx.performanceWeight) },
      { label: 'Effort weight', value: String(tlx.effortWeight) },
      { label: 'Frustration weight', value: String(tlx.frustrationWeight) },
      { label: PL.overallScore, value: tlx.overallScore.toFixed(2) }
    ], { heading: tlxHeading })
  })

  // --- Charts section ---
  doc.addPage()
  drawSectionTitle(PL.chartsSection, PL.chartsSection)

  if (correctRulesChartPng) {
    drawImage(correctRulesChartPng, PL.correctRulesChart)
    doc.moveDown(0.5)
  }

  if (nasaTlxChartPng) {
    doc.addPage()
    drawImage(nasaTlxChartPng, PL.nasaTlxChart)
  }

  // --- End questionnaire ---
  if (input.endQuestionnaire) {
    const endQuestionnaire = input.endQuestionnaire
    doc.addPage()
    drawSectionTitle(PL.endSection, PL.endSection)
    drawKeyValueTable([
      { label: 'Date', value: endQuestionnaire.date },
      { label: 'Time', value: endQuestionnaire.time },
      { label: PL.participant, value: endQuestionnaire.participantNumber },
      { label: 'Expertise frequency', value: endQuestionnaire.expertiseFrequency },
      { label: 'Willingness (repetitive)', value: String(endQuestionnaire.willingnessRepetitiveTasks) },
      { label: 'Willingness (different)', value: String(endQuestionnaire.willingnessDifferentTasks) },
      { label: 'Learning improvement', value: endQuestionnaire.learningImprovement },
      { label: 'Stress self-feeling', value: String(endQuestionnaire.stressSelfFeeling) },
      { label: 'Task delegated preference', value: endQuestionnaire.taskDelegatedPreference },
      { label: 'Stressful feature', value: endQuestionnaire.stressfulFeature }
    ])

    drawSectionTitle(PL.locusSection, PL.locusSection)
    doc.font('Helvetica').fontSize(8).fillColor('#475569').text(
      Object.values(locusLabels).join('  •  '),
      { width: doc.page.width - doc.page.margins.left - doc.page.margins.right }
    )
    doc.moveDown(0.4)

    items.forEach((item, index) => {
      const value = endQuestionnaire.internalLocusResponses[index] || '-'
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a').text(`${item.id}. `, { continued: true })
      doc.font('Helvetica').text(`${item.text}  `, { continued: true })
      doc.font('Helvetica-Bold').text(`[${value}]`)
    })

    doc.moveDown(0.6)
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
      .text(`${PL.totalScore}: ${endQuestionnaire.internalControlScore} / 140`)
    doc.font('Helvetica').fontSize(9).fillColor('#475569')
      .text('(28 = minimum internal locus, 140 = maximum internal locus)')

    drawSectionTitle(PL.comments)
    doc.font('Helvetica').fontSize(10).fillColor('#0f172a')
      .text(endQuestionnaire.comments || PL.noComments, { width: doc.page.width - doc.page.margins.left - doc.page.margins.right })
  }

  // --- Global summary ---
  doc.addPage()
  drawSectionTitle(PL.globalSummarySection, PL.globalSummarySection)

  if (globalCardPng) {
    drawImage(globalCardPng)
    doc.moveDown(0.5)
  }

  drawKeyValueTable([
    { label: PL.correctRules, value: rulesOf(input.totalCorrectRules, input.totalRules) },
    { label: 'Global accuracy', value: formatPct(input.globalAccuracy) },
    { label: PL.totalTime, value: input.totalTimeMs !== undefined ? formatMinutesSeconds(input.totalTimeMs) : '-' },
    { label: PL.experimentFinishedAt, value: input.experimentFinishedAt || '-' }
  ])

  // --- How to read this report ---
  drawReportGuide()

  // Finalize
  doc.flushPages()
  doc.end()
  await finished

  return Buffer.concat(buffers)
}
