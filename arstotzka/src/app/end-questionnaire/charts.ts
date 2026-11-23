type DossierChartData = {
  name: string
  /** The rules judged correctly in the dossier and its rules (ADR 0005): the bar is their ratio. */
  correctRules?: number
  totalRules?: number
  /** Null when the dossier has no NASA-TLX: it gets no bar, rather than a bar at 0. */
  nasaTlx: {
    mentalDemand: number
    physicalDemand: number
    temporalDemand: number
    performance: number
    effort: number
    frustration: number
    overallScore: number
  } | null
}

type NasaTlxValues = NonNullable<DossierChartData['nasaTlx']>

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

export async function generateNasaTlxBarChart(
  dossiers: DossierChartData[],
  width = 700,
  height = 450
): Promise<Buffer> {
  const { canvas, ctx } = await createCanvas(width, height)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const dimensions = ['Mental', 'Physical', 'Temporal', 'Perf.', 'Effort', 'Frustr.']
  const dimColors = ['#3b82f6', '#22c55e', '#eab308', '#ef4444', '#a855f7', '#f97316']
  const keys: (keyof NasaTlxValues)[] = [
    'mentalDemand', 'physicalDemand', 'temporalDemand', 'performance', 'effort', 'frustration'
  ]

  const margin = { top: 30, right: 20, bottom: 140, left: 50 }
  const chartW = width - margin.left - margin.right
  const chartH = height - margin.top - margin.bottom
  const groupW = chartW / dimensions.length
  const barW = Math.min(20, (groupW * 0.8) / dossiers.length)

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('NASA-TLX by Dossier', width / 2, margin.top - 8)
  ctx.textAlign = 'start'

  dimensions.forEach((dim, di) => {
    const groupX = margin.left + di * groupW + groupW * 0.1
    dossiers.forEach((d, i) => {
      if (!d.nasaTlx) return
      const value = d.nasaTlx[keys[di]] ?? 0
      const barH2 = (value / 100) * chartH
      const x = groupX + i * (barW + 2)
      const y = margin.top + chartH - barH2

      ctx.fillStyle = dimColors[di % dimColors.length]
      ctx.fillRect(x, y, barW, barH2)
    })

    ctx.fillStyle = '#1e293b'
    ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(dim, groupX + groupW * 0.4, margin.top + chartH + 12)
    ctx.textAlign = 'start'
  })

  // Legend
  const legendY = margin.top + chartH + 35
  dossiers.forEach((d, i) => {
    const lx = margin.left + (i * (width - margin.left - margin.right)) / dossiers.length
    ctx.fillStyle = BAR_COLORS[i % BAR_COLORS.length]
    ctx.fillRect(lx, legendY, 12, 12)
    ctx.fillStyle = '#334155'
    ctx.font = '9px sans-serif'
    ctx.fillText(d.nasaTlx ? d.name : `${d.name} (no NASA-TLX)`, lx + 16, legendY + 10)
  })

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

export { type DossierChartData }
