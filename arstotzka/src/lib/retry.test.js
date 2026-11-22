/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * A call that must not be lost, such as saving the end of the experiment (#58), is
 * tried again until it succeeds, waiting longer after each failure.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const { retryUntilDone } = require('./retry')

/** An attempt that fails the given number of times, then returns 'stored'. */
function failing (times) {
  let calls = 0
  const attempt = async () => {
    calls += 1
    if (calls <= times) throw new Error(`failure ${calls}`)
    return 'stored'
  }
  return { attempt, calls: () => calls }
}

/** A wait that records how long it was asked to wait, without waiting. */
function recordedWaits () {
  const waits = []
  return { wait: async ms => { waits.push(ms) }, waits }
}

test('an attempt that succeeds at once is not tried again, nor waited for', async () => {
  const { attempt, calls } = failing(0)
  const { wait, waits } = recordedWaits()

  assert.equal(await retryUntilDone(attempt, { delaysMs: [1000, 5000], wait }), 'stored')
  assert.equal(calls(), 1)
  assert.deepEqual(waits, [])
})

test('after each failure it waits longer, then the last delay over and over, until it succeeds', async () => {
  const { attempt, calls } = failing(4)
  const { wait, waits } = recordedWaits()
  const failures = []

  const result = await retryUntilDone(attempt, { delaysMs: [1000, 5000], wait, onFailure: err => failures.push(err.message) })

  assert.equal(result, 'stored')
  assert.equal(calls(), 5)
  assert.deepEqual(waits, [1000, 5000, 5000, 5000])
  assert.deepEqual(failures, ['failure 1', 'failure 2', 'failure 3', 'failure 4'])
})
