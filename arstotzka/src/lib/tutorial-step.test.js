/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * A tutorial step is one text. The step that explains the rules (#98) is long, so its
 * text is laid out in paragraphs and lists: each line is a paragraph, a line that starts
 * with «- » is an item of a list, and a blank line ends a list.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')

const { tutorialStepBlocks } = require('./tutorial-step')

test('a step of one sentence is one paragraph', () => {
  assert.deepEqual(tutorialStepBlocks('4- Marca cada regla.'), [{ kind: 'paragraph', text: '4- Marca cada regla.' }])
})

test('a blank line separates paragraphs', () => {
  assert.deepEqual(tutorialStepBlocks('Primero.\n\nSegundo.'), [
    { kind: 'paragraph', text: 'Primero.' },
    { kind: 'paragraph', text: 'Segundo.' }
  ])
})

test('a line break also starts a paragraph', () => {
  assert.deepEqual(tutorialStepBlocks('Uno.\nDos.'), [
    { kind: 'paragraph', text: 'Uno.' },
    { kind: 'paragraph', text: 'Dos.' }
  ])
})

test('a blank line between two lists keeps them apart', () => {
  assert.deepEqual(tutorialStepBlocks('- a\n\n- b'), [
    { kind: 'list', items: ['a'] },
    { kind: 'list', items: ['b'] }
  ])
})

test('lines that start with a dash are a list, after the paragraph that introduces it', () => {
  assert.deepEqual(tutorialStepBlocks('Hay dos tipos:\n- uno;\n- otro.\n\nFin.'), [
    { kind: 'paragraph', text: 'Hay dos tipos:' },
    { kind: 'list', items: ['uno;', 'otro.'] },
    { kind: 'paragraph', text: 'Fin.' }
  ])
})

test('a dash inside a sentence, as in the number of a step, does not start a list', () => {
  assert.deepEqual(tutorialStepBlocks('3- Una vez que comiences - verás las reglas.'), [
    { kind: 'paragraph', text: '3- Una vez que comiences - verás las reglas.' }
  ])
})

test('line endings and extra blank lines do not make empty blocks', () => {
  assert.deepEqual(tutorialStepBlocks('Uno.\r\n\r\n\r\n- a\r\n- b\r\n'), [
    { kind: 'paragraph', text: 'Uno.' },
    { kind: 'list', items: ['a', 'b'] }
  ])
})
