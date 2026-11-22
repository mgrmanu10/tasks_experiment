/* eslint-disable @typescript-eslint/no-require-imports */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  SESSION_MAX_AGE_SECS,
  configuredPassword,
  createSessionToken,
  isValidSessionToken,
  passwordMatches
} = require('./experimenter-auth')

const NOW = Date.UTC(2026, 10, 18, 9, 0, 0)

test('without a configured password nobody gets in', () => {
  assert.equal(configuredPassword({}), null)
  assert.equal(configuredPassword({ EXPERIMENTER_PASSWORD: '' }), null)
  assert.equal(passwordMatches('', null), false)
  assert.equal(passwordMatches('anything', null), false)
  assert.equal(isValidSessionToken(createSessionToken('secret', NOW), null, NOW), false)
})

test('only the configured password matches', () => {
  const password = configuredPassword({ EXPERIMENTER_PASSWORD: 'correct horse' })
  assert.equal(passwordMatches('correct horse', password), true)
  for (const wrong of ['correct hors', 'Correct horse', 'correct horse ', '', null, undefined, 42]) {
    assert.equal(passwordMatches(wrong, password), false, String(wrong))
  }
})

test('a token opens the panel with its own password until the session expires', () => {
  const token = createSessionToken('correct horse', NOW)
  assert.equal(isValidSessionToken(token, 'correct horse', NOW), true)
  assert.equal(isValidSessionToken(token, 'correct horse', NOW + SESSION_MAX_AGE_SECS * 1000), true)
  assert.equal(isValidSessionToken(token, 'correct horse', NOW + SESSION_MAX_AGE_SECS * 1000 + 1), false)
  assert.equal(isValidSessionToken(token, 'correct horse', NOW - 1), false, 'issued in the future')
})

test('the token does not carry the password, and a changed password closes the session', () => {
  const token = createSessionToken('correct horse', NOW)
  assert.ok(!token.includes('correct'))
  assert.equal(isValidSessionToken(token, 'battery staple', NOW), false)
})

test('a forged or tampered token is refused', () => {
  const token = createSessionToken('correct horse', NOW)
  const [issued, sig] = token.split('.')
  const flipped = sig.slice(0, -1) + (sig.endsWith('0') ? '1' : '0')
  for (const forged of [
    undefined, '', 'admin', `${issued}.${flipped}`, `${Number(issued) + 1000}.${sig}`, `${issued}.${sig}x`, `.${sig}`
  ]) {
    assert.equal(isValidSessionToken(forged, 'correct horse', NOW), false, String(forged))
  }
})
