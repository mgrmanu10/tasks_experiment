import { INTERNAL_CONTROL_ITEMS, INTERNAL_CONTROL_ITEMS_ES, LOCUS_OPTION_LABELS, LOCUS_OPTION_LABELS_ES } from './schema'

const PDF_LABELS = {
  en: {
    generatedOn: 'Generated on',
    participant: 'Participant',
    metricsSection: 'HOW METRICS ARE CALCULATED',
    metricsCaseAccuracy: 'Case Accuracy = Correct Rules / Total Rules',
    metricsCaseAccuracyDesc: 'Fraction of rules correctly marked (PASS/DENIED). Range 0–1, shown as %.',
    metricsCasePerformance: 'Case Performance = Case Accuracy / max(Time Spent, 1)',
    metricsCasePerformanceDesc: 'Correct-rules-fraction per second. Time Spent = sum of all continuous sessions (laps) for the case, in seconds. Higher is better.',
    metricsDossierAccuracy: 'Dossier Accuracy = Correct Cases / Total Cases (3)',
    metricsDossierAccuracyDesc: 'Fraction of cases where both the decision AND all rules are correct.',
    metricsDossierPerformance: 'Dossier Performance = Mean(Case Performance across the 3 cases)',
    metricsGlobalAccuracy: 'Global Accuracy = Total Correct Rules / Total Rules (across all 36 cases)',
    metricsGlobalPerformance: 'Global Performance = Mean(36 Case Performances)',
    metricsGlobalPerformanceDesc: 'Main ranking metric. Higher is better. Ties broken by earlier finish time.',
    metricsDecisionLogic: 'Decision Logic',
    metricsApprove: 'APPROVE = No rule was marked as DENIED',
    metricsReject: 'REJECT = At least one rule was marked as DENIED',
    metricsCorrect: 'Correct = Decision is correct AND all rules were marked correctly',
    baselineSection: 'BASELINE QUESTIONNAIRE',
    dossiersSection: 'EXPERIMENT DOSSIERS',
    endSection: 'END QUESTIONNAIRE',
    locusSection: 'INTERNAL LOCUS OF CONTROL',
    score: 'Score',
    decision: 'Decision',
    verdict: 'Verdict',
    timeSpent: 'Time spent',
    interruptions: 'interruptions',
    session: 'Session',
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
  },
  es: {
    generatedOn: 'Generado el',
    participant: 'Participante',
    metricsSection: 'CÓMO SE CALCULAN LAS MÉTRICAS',
    metricsCaseAccuracy: 'Case Accuracy = Aciertos en Reglas / Total de Reglas',
    metricsCaseAccuracyDesc: 'Fracción de reglas marcadas correctamente (PASS/DENIED). Rango 0–1, se muestra como %.',
    metricsCasePerformance: 'Case Performance = Case Accuracy / max(Tiempo Empleado, 1)',
    metricsCasePerformanceDesc: 'Reglas correctas por segundo. Tiempo Empleado = suma de todas las sesiones continuas (laps) del caso, en segundos. Mayor = mejor.',
    metricsDossierAccuracy: 'Dossier Accuracy = Casos Correctos / Total de Casos (3)',
    metricsDossierAccuracyDesc: 'Fracción de casos donde tanto la decisión como todas las reglas son correctas.',
    metricsDossierPerformance: 'Dossier Performance = Media(Case Performance de los 3 casos)',
    metricsGlobalAccuracy: 'Global Accuracy = Total Aciertos en Reglas / Total de Reglas (36 casos)',
    metricsGlobalPerformance: 'Global Performance = Media(36 Case Performances)',
    metricsGlobalPerformanceDesc: 'Métrica principal del ranking. Mayor = mejor. Empates: gana quien terminó antes.',
    metricsDecisionLogic: 'Lógica de Decisión',
    metricsApprove: 'APPROVE = Ninguna regla fue marcada como DENIED',
    metricsReject: 'REJECT = Al menos una regla fue marcada como DENIED',
    metricsCorrect: 'Correct = La decisión es correcta Y todas las reglas fueron marcadas correctamente',
    baselineSection: 'CUESTIONARIO INICIAL',
    dossiersSection: 'EXPEDIENTES DEL EXPERIMENTO',
    endSection: 'CUESTIONARIO FINAL',
    locusSection: 'LOCUS DE CONTROL INTERNO',
    score: 'Puntuación',
    decision: 'Decisión',
    verdict: 'Veredicto',
    timeSpent: 'Tiempo empleado',
    interruptions: 'interrupciones',
    session: 'Sesión',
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
  }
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
  heartDisease: string
  heartMedicine: string
}

type DossierSnapshot = {
  orderIndex: number
  dossierName: string
  sessionStatus: string
  elapsedTimeSecs: number
  startedAt: string
  remainingTime: number
  dossierAccuracy?: number
  dossierPerformance?: number
  cases: {
    caseNumber: string
    decision: string
    verdictMode: string
    breachedRuleIds: string[]
    timeSpentSecs: number
    likertScaleCase10: number | string
    correctDecision: string
    failedRule: string
    correctRulesCount?: number
    totalRulesCount?: number
    caseAccuracy?: number
    casePerformance?: number
    lapsCount: number
    laps: { lapNumber: number; sessionTimeSecs: number }[]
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
  }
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

const formatNum = (value: number | undefined | null, digits = 4): string => {
  if (value === undefined || value === null || Number.isNaN(value)) return '-'
  return value.toFixed(digits)
}

export async function buildFullExperimentPdf(input: {
  participantNumber: string
  participantId: string
  baselineQuestionnaire: BaselineSnapshot
  dossiers: DossierSnapshot[]
  endQuestionnaire: EndSnapshot
  language: 'en' | 'es'
  globalAccuracy?: number
  globalPerformance?: number
  totalTimeSecs?: number
  experimentFinishedAt?: string
}): Promise<Buffer> {
  const PL = PDF_LABELS[input.language]

  // Dynamic import so PDF generation is optional in environments without pdfkit
  const PDFDocument = (await import('pdfkit')).default

  const doc = new PDFDocument({ size: 'A4', margin: 36 })
  const buffers: Buffer[] = []
  doc.on('data', chunk => buffers.push(chunk as Buffer))
  const finished = new Promise<void>((resolve, reject) => {
    doc.on('end', () => resolve())
    doc.on('error', err => reject(err))
  })

  const drawSectionTitle = (title: string) => {
    doc.moveDown(0.6)
    doc.fontSize(14).fillColor('#0f172a').font('Helvetica-Bold').text(title)
    doc.moveTo(doc.x, doc.y).lineTo(560, doc.y).strokeColor('#cbd5f5').stroke()
    doc.moveDown(0.4)
    doc.fillColor('#0f172a').font('Helvetica').fontSize(10)
  }

  const drawKeyValueTable = (rows: { label: string; value: string }[]) => {
    const colLabelWidth = 200
    rows.forEach(({ label, value }) => {
      const startY = doc.y
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#1e293b').text(label, doc.page.margins.left, startY, { width: colLabelWidth })
      doc.font('Helvetica').fontSize(10).fillColor('#0f172a').text(value || '-', doc.page.margins.left + colLabelWidth + 8, startY, { width: 320 })
      doc.moveDown(0.2)
    })
  }

  const drawMetricsExplanation = (language: 'en' | 'es') => {
    const L = PDF_LABELS[language]
    doc.addPage()
    drawSectionTitle(L.metricsSection)

    const blocks = [
      { title: L.metricsCaseAccuracy, desc: L.metricsCaseAccuracyDesc },
      { title: L.metricsCasePerformance, desc: L.metricsCasePerformanceDesc },
      { title: L.metricsDossierAccuracy, desc: L.metricsDossierAccuracyDesc },
      { title: L.metricsDossierPerformance, desc: '' },
      { title: L.metricsGlobalAccuracy, desc: '' },
      { title: L.metricsGlobalPerformance, desc: L.metricsGlobalPerformanceDesc },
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

  // Language-appropriate locus items and labels
  const items = input.language === 'es' ? INTERNAL_CONTROL_ITEMS_ES : INTERNAL_CONTROL_ITEMS
  const locusLabels = input.language === 'es' ? LOCUS_OPTION_LABELS_ES : LOCUS_OPTION_LABELS

  // --- Header ---
  doc.font('Helvetica-Bold').fontSize(18).fillColor('#0f172a').text('Full Experiment Report')
  doc.moveDown(0.2)
  doc.font('Helvetica').fontSize(10).fillColor('#475569').text(`${PL.participant}: ${input.participantNumber} (${input.participantId})`)
  doc.text(`Email: ${input.endQuestionnaire.email ?? '-'}`)
  doc.text(`${PL.generatedOn}: ${new Date().toISOString()}`)

  // --- Metrics explanation ---
  drawMetricsExplanation(input.language)

  // --- Baseline ---
  drawSectionTitle(PL.baselineSection)
  drawKeyValueTable([
    { label: 'Age', value: String(input.baselineQuestionnaire.age) },
    { label: 'Gender', value: input.baselineQuestionnaire.gender },
    { label: 'Study', value: input.baselineQuestionnaire.study },
    { label: 'Current Work', value: input.baselineQuestionnaire.work },
    { label: 'Computer Use', value: input.baselineQuestionnaire.computerUse },
    { label: 'Dominant Hand', value: input.baselineQuestionnaire.dominantHand },
    { label: 'Wear Glasses', value: input.baselineQuestionnaire.wearGlasses },
    { label: 'Drowsiness', value: input.baselineQuestionnaire.drowsiness },
    { label: 'Hunger', value: input.baselineQuestionnaire.hunger },
    { label: 'Time Since Smoke', value: input.baselineQuestionnaire.timeSinceSmoke },
    { label: 'Time Since Caffeine', value: input.baselineQuestionnaire.timeSinceCaffeine },
    { label: 'Time Since Alcohol', value: input.baselineQuestionnaire.timeSinceAlcohol },
    { label: 'Time Since Activity', value: input.baselineQuestionnaire.timeSinceActivity },
    { label: 'Time Since Stress', value: input.baselineQuestionnaire.timeSinceStress },
    { label: 'Heart Disease', value: input.baselineQuestionnaire.heartDisease },
    { label: 'Heart Medicine', value: input.baselineQuestionnaire.heartMedicine }
  ])

  // --- Dossiers ---
  drawSectionTitle(PL.dossiersSection)
  input.dossiers.forEach(dossier => {
    doc.addPage()
    drawSectionTitle(`${PL.dossier} ${dossier.orderIndex}: ${dossier.dossierName}`)
    drawKeyValueTable([
      { label: PL.sessionStatus, value: dossier.sessionStatus },
      { label: 'Total elapsed (secs)', value: String(dossier.elapsedTimeSecs) },
      { label: 'Remaining (secs)', value: String(dossier.remainingTime) },
      { label: 'Started at', value: dossier.startedAt || '-' },
      { label: 'Accuracy', value: formatPct(dossier.dossierAccuracy) },
      { label: 'Performance', value: formatNum(dossier.dossierPerformance) }
    ])

    doc.moveDown(0.3)
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text('Cases')
    doc.moveDown(0.2)
    doc.font('Helvetica').fontSize(9).fillColor('#0f172a')
    dossier.cases.forEach(caseItem => {
      doc.font('Helvetica-Bold').text(`${PL.caseNumber} ${caseItem.caseNumber}`)
      doc.font('Helvetica')
      doc.text(`  ${PL.decision}: ${caseItem.decision} | ${PL.verdict}: ${caseItem.verdictMode}`)
      doc.text(`  ${PL.breachedRules}: ${caseItem.breachedRuleIds.join(', ') || '-'}`)
      if (caseItem.lapsCount > 1) {
        const interruptionCount = caseItem.lapsCount - 1
        doc.text(`  ${PL.timeSpent}: ${caseItem.timeSpentSecs}s | Likert: ${caseItem.likertScaleCase10}  (${interruptionCount} ${PL.interruptions})`)
        doc.font('Helvetica').fontSize(8).fillColor('#64748b')
        caseItem.laps.forEach(lap => {
          doc.text(`    ${PL.session} ${lap.lapNumber}: ${lap.sessionTimeSecs}s`)
        })
        doc.font('Helvetica').fontSize(9).fillColor('#0f172a')
      } else {
        doc.text(`  ${PL.timeSpent}: ${caseItem.timeSpentSecs}s | Likert: ${caseItem.likertScaleCase10}`)
      }
      doc.text(`  ${PL.correct}: ${caseItem.correctDecision || '-'} | Failed rule: ${caseItem.failedRule || '-'}`)
      const rulesCountStr = (caseItem.correctRulesCount !== undefined && caseItem.totalRulesCount !== undefined)
        ? `${caseItem.correctRulesCount}/${caseItem.totalRulesCount}`
        : '-'
      doc.text(`  Correct rules: ${rulesCountStr} | Accuracy: ${formatPct(caseItem.caseAccuracy)} | Performance: ${formatNum(caseItem.casePerformance)}`)
      doc.text(`  Decision correct: ${caseItem.decisionCorrect ? 'Yes' : 'No'} | Rules correct: ${caseItem.rulesCorrect ? 'Yes' : 'No'} | Overall: ${caseItem.isCorrect ? 'Yes' : 'No'}`)
      if (caseItem.interruptionFlag) doc.text(`  Interrupted: Yes`)
      if (caseItem.ruleResults.length > 0) {
        doc.text('  Rule details:')
        doc.font('Helvetica').fontSize(8).fillColor('#64748b')
        caseItem.ruleResults.forEach(rr => {
          doc.text(`    ${rr.ruleId}: mark=${rr.userMark} correct=${rr.correctMark} isCorrect=${rr.isCorrect ? 'Yes' : 'No'}`)
        })
        doc.font('Helvetica').fontSize(9).fillColor('#0f172a')
      }
      if (caseItem.attachments) {
        doc.text(`  Attachments: ${caseItem.attachments}`)
      }
      if (caseItem.visibleData && caseItem.visibleData !== '{}') {
        doc.text(`  Case data: ${caseItem.visibleData.substring(0, 200)}${caseItem.visibleData.length > 200 ? '...' : ''}`)
      }
      doc.moveDown(0.2)
    })

    doc.moveDown(0.3)
    doc.font('Helvetica-Bold').fontSize(11).text(PL.nasaTlx)
    doc.moveDown(0.2)
    drawKeyValueTable([
      { label: 'Mental demand', value: String(dossier.nasaTlx.mentalDemand) },
      { label: 'Physical demand', value: String(dossier.nasaTlx.physicalDemand) },
      { label: 'Temporal demand', value: String(dossier.nasaTlx.temporalDemand) },
      { label: 'Performance', value: String(dossier.nasaTlx.performance) },
      { label: 'Effort', value: String(dossier.nasaTlx.effort) },
      { label: 'Frustration', value: String(dossier.nasaTlx.frustration) },
      { label: 'Mental weight', value: String(dossier.nasaTlx.mentalWeight) },
      { label: 'Physical weight', value: String(dossier.nasaTlx.physicalWeight) },
      { label: 'Temporal weight', value: String(dossier.nasaTlx.temporalWeight) },
      { label: 'Performance weight', value: String(dossier.nasaTlx.performanceWeight) },
      { label: 'Effort weight', value: String(dossier.nasaTlx.effortWeight) },
      { label: 'Frustration weight', value: String(dossier.nasaTlx.frustrationWeight) },
      { label: 'Overall workload', value: String(dossier.nasaTlx.overallScore) }
    ])
  })

  // --- End questionnaire ---
  doc.addPage()
  drawSectionTitle(PL.endSection)
  drawKeyValueTable([
    { label: 'Date', value: input.endQuestionnaire.date },
    { label: 'Time', value: input.endQuestionnaire.time },
    { label: PL.participant, value: input.endQuestionnaire.participantNumber },
    { label: 'Expertise frequency', value: input.endQuestionnaire.expertiseFrequency },
    { label: 'Willingness (repetitive)', value: String(input.endQuestionnaire.willingnessRepetitiveTasks) },
    { label: 'Willingness (different)', value: String(input.endQuestionnaire.willingnessDifferentTasks) },
    { label: 'Learning improvement', value: input.endQuestionnaire.learningImprovement },
    { label: 'Stress self-feeling', value: String(input.endQuestionnaire.stressSelfFeeling) },
    { label: 'Task delegated preference', value: input.endQuestionnaire.taskDelegatedPreference },
    { label: 'Stressful feature', value: input.endQuestionnaire.stressfulFeature }
  ])

  drawSectionTitle(PL.locusSection)
  doc.font('Helvetica').fontSize(8).fillColor('#475569').text(
    Object.values(locusLabels).join('  •  '),
    { width: 540 }
  )
  doc.moveDown(0.4)

  items.forEach((item, index) => {
    const value = input.endQuestionnaire.internalLocusResponses[index] || '-'
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a').text(`${item.id}. `, { continued: true })
    doc.font('Helvetica').text(`${item.text}  `, { continued: true })
    doc.font('Helvetica-Bold').text(`[${value}]`)
  })

  doc.moveDown(0.6)
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
    .text(`${PL.totalScore}: ${input.endQuestionnaire.internalControlScore} / 140`)
  doc.font('Helvetica').fontSize(9).fillColor('#475569')
    .text('(28 = minimum internal locus, 140 = maximum internal locus)')

  drawSectionTitle(PL.comments)
  doc.font('Helvetica').fontSize(10).fillColor('#0f172a').text(input.endQuestionnaire.comments || PL.noComments, { width: 540 })

  // --- Global summary ---
  drawSectionTitle('GLOBAL SUMMARY')
  drawKeyValueTable([
    { label: 'Global accuracy', value: formatPct(input.globalAccuracy) },
    { label: 'Global performance', value: formatNum(input.globalPerformance) },
    { label: 'Total time (secs)', value: input.totalTimeSecs !== undefined ? String(input.totalTimeSecs) : '-' },
    { label: 'Experiment finished at', value: input.experimentFinishedAt || '-' }
  ])

  doc.end()
  await finished

  return Buffer.concat(buffers)
}
