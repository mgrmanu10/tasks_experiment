import { INTERNAL_CONTROL_ITEMS, LOCUS_OPTION_LABELS } from './schema'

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
  cases: {
    caseNumber: string
    decision: string
    verdictMode: string
    breachedRuleIds: string[]
    timeSpentSecs: number
    likertScaleCase10: number | string
    correctDecision: string
    failedRule: string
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

export async function buildFullExperimentPdf(input: {
  participantNumber: string
  participantId: string
  baselineQuestionnaire: BaselineSnapshot
  dossiers: DossierSnapshot[]
  endQuestionnaire: EndSnapshot
}): Promise<Buffer> {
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

  // --- Header ---
  doc.font('Helvetica-Bold').fontSize(18).fillColor('#0f172a').text('Full Experiment Report')
  doc.moveDown(0.2)
  doc.font('Helvetica').fontSize(10).fillColor('#475569').text(`Participant: ${input.participantNumber} (${input.participantId})`)
  doc.text(`Email: ${input.endQuestionnaire.email ?? '-'}`)
  doc.text(`Generated: ${new Date().toISOString()}`)

  // --- Baseline ---
  drawSectionTitle('Baseline Questionnaire')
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
  input.dossiers.forEach(dossier => {
    doc.addPage()
    drawSectionTitle(`Dossier ${dossier.orderIndex}: ${dossier.dossierName}`)
    drawKeyValueTable([
      { label: 'Session status', value: dossier.sessionStatus },
      { label: 'Total elapsed (secs)', value: String(dossier.elapsedTimeSecs) }
    ])

    doc.moveDown(0.3)
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text('Cases')
    doc.moveDown(0.2)
    doc.font('Helvetica').fontSize(9).fillColor('#0f172a')
    dossier.cases.forEach(caseItem => {
      doc.font('Helvetica-Bold').text(`Case ${caseItem.caseNumber}`)
      doc.font('Helvetica')
      doc.text(`  Decision: ${caseItem.decision} | Verdict: ${caseItem.verdictMode}`)
      doc.text(`  Breached rules: ${caseItem.breachedRuleIds.join(', ') || '-'}`)
      doc.text(`  Time spent: ${caseItem.timeSpentSecs}s | Likert: ${caseItem.likertScaleCase10}`)
      doc.text(`  Correct: ${caseItem.correctDecision || '-'} | Failed rule: ${caseItem.failedRule || '-'}`)
      doc.moveDown(0.2)
    })

    doc.moveDown(0.3)
    doc.font('Helvetica-Bold').fontSize(11).text('NASA-TLX')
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
  drawSectionTitle('End Questionnaire')
  drawKeyValueTable([
    { label: 'Date', value: input.endQuestionnaire.date },
    { label: 'Time', value: input.endQuestionnaire.time },
    { label: 'Participant', value: input.endQuestionnaire.participantNumber },
    { label: 'Expertise frequency', value: input.endQuestionnaire.expertiseFrequency },
    { label: 'Willingness (repetitive)', value: String(input.endQuestionnaire.willingnessRepetitiveTasks) },
    { label: 'Willingness (different)', value: String(input.endQuestionnaire.willingnessDifferentTasks) },
    { label: 'Learning improvement', value: input.endQuestionnaire.learningImprovement },
    { label: 'Stress self-feeling', value: String(input.endQuestionnaire.stressSelfFeeling) },
    { label: 'Task delegated preference', value: input.endQuestionnaire.taskDelegatedPreference },
    { label: 'Stressful feature', value: input.endQuestionnaire.stressfulFeature }
  ])

  drawSectionTitle('Internal Locus of Control Orientation')
  doc.font('Helvetica').fontSize(8).fillColor('#475569').text(
    Object.values(LOCUS_OPTION_LABELS).join('  •  '),
    { width: 540 }
  )
  doc.moveDown(0.4)

  INTERNAL_CONTROL_ITEMS.forEach((item, index) => {
    const value = input.endQuestionnaire.internalLocusResponses[index] || '-'
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a').text(`${item.id}. `, { continued: true })
    doc.font('Helvetica').text(`${item.text}  `, { continued: true })
    doc.font('Helvetica-Bold').text(`[${value}]`)
  })

  doc.moveDown(0.6)
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
    .text(`Internal Control Score: ${input.endQuestionnaire.internalControlScore} / 140`)
  doc.font('Helvetica').fontSize(9).fillColor('#475569')
    .text('(28 = minimum internal locus, 140 = maximum internal locus)')

  drawSectionTitle('Comments')
  doc.font('Helvetica').fontSize(10).fillColor('#0f172a').text(input.endQuestionnaire.comments || '-', { width: 540 })

  doc.end()
  await finished

  return Buffer.concat(buffers)
}
