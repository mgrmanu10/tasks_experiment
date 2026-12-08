type DossierChartData = {
  name: string
  /** The rules judged correctly in the dossier and its rules (ADR 0005): the bar is their ratio. */
  correctRules?: number
  totalRules?: number
}

type NasaTlxValues = {
  mentalDemand: number
  physicalDemand: number
  temporalDemand: number
  performance: number
  effort: number
  frustration: number
  overallScore: number
}

const NASA_TLX_KEYS: (keyof NasaTlxValues)[] = [
  'mentalDemand', 'physicalDemand', 'temporalDemand', 'performance', 'effort', 'frustration', 'overallScore'
]

/** The four cells of the design, in the order of the 2x2 summary. */
const CONDITIONS = ['E_NI', 'E_I', 'D_NI', 'D_I'] as const
type Condition = typeof CONDITIONS[number]

/** One colour per condition: blues for Easy, oranges for Difficult, the darker one interleaved. */
const CONDITION_COLORS: Record<Condition, string> = {
  E_NI: '#60a5fa',
  E_I: '#1d4ed8',
  D_NI: '#fb923c',
  D_I: '#c2410c'
}

type ConditionNasaTlx = {
  condition: Condition
  /** The mean of each subscale over the dossiers of the cell that have a NASA-TLX; null when none has. */
  nasaTlx: NasaTlxValues | null
  /** The dossiers of the cell, and how many of them have a NASA-TLX. */
  dossiers: number
  withNasaTlx: number
}

/**
 * The NASA-TLX of each condition the participant lived (#69): the mean of its dossiers.
 * `condition` is the one of the participant's version, as `parseExperimentFactors` gives
 * it; a warm-up dossier has none and stays out. A dossier without NASA-TLX stays out of
 * the mean, never counting as a 0.
 */
export function nasaTlxByCondition(
  dossiers: { condition: string; nasaTlx: NasaTlxValues | null }[]
): ConditionNasaTlx[] {
  return CONDITIONS.map(condition => {
    const cell = dossiers.filter(d => d.condition === condition)
    const answered = cell.flatMap(d => (d.nasaTlx ? [d.nasaTlx] : []))
    const nasaTlx = answered.length
      ? Object.fromEntries(NASA_TLX_KEYS.map(key =>
          [key, answered.reduce((sum, v) => sum + v[key], 0) / answered.length])) as NasaTlxValues
      : null
    return { condition, nasaTlx, dossiers: cell.length, withNasaTlx: answered.length }
  })
}

const BAR_COLORS = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#16a34a']

async function createCanvas(width: number, height: number) {
  const { createCanvas: _createCanvas } = await import('canvas')
  const canvas = _createCanvas(width, height)
  const ctx = canvas.getContext('2d')
  return { canvas, ctx }
}

/**
 * The correct rules of each dossier: each bar is the share of its rules judged correctly,
 * so an Easy dossier (9 rules) and a Difficult one (18) read on the same scale, and its
 * label gives the rules themselves, "7/9".
 */
export async function generateCorrectRulesBarChart(
  dossiers: DossierChartData[],
  width = 600,
  height = 400
): Promise<Buffer> {
  const { canvas, ctx } = await createCanvas(width, height)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const margin = { top: 30, right: 60, bottom: 30, left: 140 }
  const chartW = width - margin.left - margin.right
  const chartH = height - margin.top - margin.bottom
  const barH = Math.min(28, chartH / dossiers.length - 6)

  // Title
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Correct rules (% of the rules of the dossier)', width / 2, margin.top - 8)
  ctx.textAlign = 'start'

  // Draw bars
  dossiers.forEach((d, i) => {
    const y = margin.top + i * (chartH / dossiers.length) + (chartH / dossiers.length - barH) / 2
    const known = d.correctRules !== undefined && d.totalRules !== undefined && d.totalRules > 0
    const barW = known ? (d.correctRules! / d.totalRules!) * chartW : 0
    const color = BAR_COLORS[i % BAR_COLORS.length]

    // Dossier name
    ctx.fillStyle = '#1e293b'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(d.name, margin.left - 8, y + barH / 2 + 4)
    ctx.textAlign = 'start'

    // Bar
    ctx.fillStyle = color
    ctx.fillRect(margin.left, y, Math.max(barW, 2), barH)

    // Value label
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 10px sans-serif'
    ctx.fillText(known ? `${d.correctRules}/${d.totalRules}` : 'N/A', margin.left + Math.max(barW, 2) + 6, y + barH / 2 + 4)
  })

  // Grid lines
  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 0.5
  for (let i = 0; i <= 4; i++) {
    const x = margin.left + (chartW * i) / 4
    ctx.beginPath()
    ctx.moveTo(x, margin.top)
    ctx.lineTo(x, margin.top + chartH)
    ctx.stroke()
    ctx.fillStyle = '#94a3b8'
    ctx.font = '9px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${i * 25}%`, x, margin.top + chartH + 14)
    ctx.textAlign = 'start'
  }

  return canvas.toBuffer('image/png')
}

/** How the legend names a condition: with an asterisk, as in the 2x2 summary, when some dossier lacks its NASA-TLX. */
export function conditionLegendLabel(cell: ConditionNasaTlx): string {
  if (!cell.nasaTlx) return `${cell.condition} (no NASA-TLX)`
  if (cell.withNasaTlx < cell.dossiers) return `${cell.condition}* (${cell.withNasaTlx} of ${cell.dossiers})`
  return cell.condition
}

/**
 * The NASA-TLX of each condition (#69): for each subscale, one bar per condition, the mean
 * of its dossiers. The NASA-TLX of each dossier is in its own section of the report.
 */
export async function generateNasaTlxBarChart(
  cells: ConditionNasaTlx[],
  width = 700,
  height = 420
): Promise<Buffer> {
  const { canvas, ctx } = await createCanvas(width, height)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const dimensions = ['Mental', 'Physical', 'Temporal', 'Perf.', 'Effort', 'Frustr.']

  const margin = { top: 30, right: 20, bottom: 85, left: 50 }
  const chartW = width - margin.left - margin.right
  const chartH = height - margin.top - margin.bottom
  const groupW = chartW / dimensions.length
  const gap = 3
  const barW = Math.min(20, (groupW * 0.8) / cells.length - gap)
  const barsW = cells.length * (barW + gap) - gap

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('NASA-TLX by Condition', width / 2, margin.top - 8)
  ctx.textAlign = 'start'

  dimensions.forEach((dim, di) => {
    const groupX = margin.left + di * groupW + (groupW - barsW) / 2
    cells.forEach((cell, i) => {
      if (!cell.nasaTlx) return
      const barH = (cell.nasaTlx[NASA_TLX_KEYS[di]] / 100) * chartH
      ctx.fillStyle = CONDITION_COLORS[cell.condition]
      ctx.fillRect(groupX + i * (barW + gap), margin.top + chartH - barH, barW, barH)
    })

    ctx.fillStyle = '#1e293b'
    ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(dim, groupX + barsW / 2, margin.top + chartH + 14)
    ctx.textAlign = 'start'
  })

  // Legend: the four conditions, one row, each in a quarter of the width.
  const legendY = margin.top + chartH + 32
  cells.forEach((cell, i) => {
    const lx = margin.left + (i * chartW) / cells.length
    ctx.fillStyle = CONDITION_COLORS[cell.condition]
    ctx.fillRect(lx, legendY, 12, 12)
    ctx.fillStyle = '#334155'
    ctx.font = '11px sans-serif'
    ctx.fillText(conditionLegendLabel(cell), lx + 18, legendY + 10)
  })

  ctx.fillStyle = '#64748b'
  ctx.font = '9px sans-serif'
  const note = 'Each bar: mean of the dossiers of the condition (warm-up excluded).'
  ctx.fillText(cells.some(c => c.nasaTlx && c.withNasaTlx < c.dossiers)
    ? `${note} * = NASA-TLX missing for some dossier; the mean leaves it out.`
    : note, margin.left, legendY + 34)

  // Y axis labels
  ctx.fillStyle = '#94a3b8'
  ctx.font = '9px sans-serif'
  ctx.textAlign = 'right'
  for (let i = 0; i <= 4; i++) {
    const y = margin.top + chartH - (chartH * i) / 4
    ctx.fillText(String(i * 25), margin.left - 6, y + 3)
  }
  ctx.textAlign = 'start'

  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.moveTo(margin.left, margin.top)
  ctx.lineTo(margin.left, margin.top + chartH)
  ctx.lineTo(margin.left + chartW, margin.top + chartH)
  ctx.stroke()

  return canvas.toBuffer('image/png')
}

/**
 * The card of the global summary: the two figures of the experiment (ADR 0005), already
 * written as the report writes them, and when it finished.
 */
export async function generateGlobalSummaryCard(
  summary: { correctRulesText?: string; totalTimeText?: string; experimentFinishedAt?: string },
  width = 480,
  height = 152
): Promise<Buffer> {
  const { canvas, ctx } = await createCanvas(width, height)

  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, width, height)

  // Border
  ctx.strokeStyle = '#cbd5f5'
  ctx.lineWidth = 1
  ctx.strokeRect(4, 4, width - 8, height - 8)

  // Title
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 13px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Global Summary', width / 2, 28)
  ctx.textAlign = 'start'

  const items = [
    { label: 'Correct rules', value: summary.correctRulesText ?? 'N/A' },
    { label: 'Total time', value: summary.totalTimeText ?? 'N/A' },
    { label: 'Finished At', value: summary.experimentFinishedAt || 'N/A' }
  ]

  items.forEach((item, i) => {
    const y = 52 + i * 28
    // The two figures stand out; the time it finished does not.
    const color = i < 2 ? '#2563eb' : '#1e293b'

    ctx.fillStyle = '#475569'
    ctx.font = '11px sans-serif'
    ctx.fillText(item.label, 30, y)

    ctx.fillStyle = color
    ctx.font = 'bold 12px sans-serif'
    ctx.fillText(item.value, 220, y)
  })

  return canvas.toBuffer('image/png')
}

export { type DossierChartData, type NasaTlxValues, type ConditionNasaTlx }
