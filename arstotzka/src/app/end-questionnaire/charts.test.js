/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { nasaTlxByCondition, conditionLegendLabel, generateNasaTlxBarChart } = require('./charts')
const { pngSize } = require('./pdf')

const tlx = value => ({ mentalDemand: value, physicalDemand: value, temporalDemand: value, performance: value,
  effort: value, frustration: value, overallScore: value })

// #69: the NASA-TLX chart goes by condition, each bar the mean of the dossiers of the cell.
test('each condition gets the mean NASA-TLX of its dossiers, in the order of the 2x2 summary', () => {
  const cells = nasaTlxByCondition([
    { condition: 'D_I', nasaTlx: tlx(80) },
    { condition: 'E_NI', nasaTlx: tlx(10) },
    { condition: 'E_NI', nasaTlx: tlx(20) },
    { condition: 'E_NI', nasaTlx: tlx(60) },
    { condition: 'D_I', nasaTlx: tlx(40) },
    // The warm-up has no condition.
    { condition: '', nasaTlx: tlx(100) }
  ])
  assert.deepEqual(cells.map(c => c.condition), ['E_NI', 'E_I', 'D_NI', 'D_I'])
  assert.deepEqual(cells.map(c => c.nasaTlx?.mentalDemand ?? null), [30, null, null, 60])
  assert.deepEqual(cells.map(c => [c.withNasaTlx, c.dossiers]), [[3, 3], [0, 0], [0, 0], [2, 2]])
})

test('a dossier without NASA-TLX stays out of the mean of its condition, never as a 0', () => {
  const [cell] = nasaTlxByCondition([
    { condition: 'E_NI', nasaTlx: tlx(30) },
    { condition: 'E_NI', nasaTlx: null },
    { condition: 'E_NI', nasaTlx: tlx(60) }
  ])
  assert.equal(cell.nasaTlx.effort, 45)
  assert.deepEqual([cell.withNasaTlx, cell.dossiers], [2, 3])
})

test('the legend marks a condition with a NASA-TLX missing, as the 2x2 summary does', () => {
  const cells = nasaTlxByCondition([
    { condition: 'E_NI', nasaTlx: tlx(30) },
    { condition: 'E_I', nasaTlx: tlx(30) },
    { condition: 'E_I', nasaTlx: null },
    { condition: 'D_NI', nasaTlx: null }
  ])
  assert.deepEqual(cells.map(conditionLegendLabel), ['E_NI', 'E_I* (1 of 2)', 'D_NI (no NASA-TLX)', 'D_I (no NASA-TLX)'])
})

test('the chart draws with a cell without any NASA-TLX', async () => {
  const png = await generateNasaTlxBarChart(nasaTlxByCondition([{ condition: 'E_NI', nasaTlx: tlx(50) }]))
  assert.deepEqual(pngSize(png), { width: 700, height: 420 })
})
