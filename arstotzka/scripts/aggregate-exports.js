#!/usr/bin/env node
/**
 * Stacks every participant's export into one file per table.
 *
 * Each participant produces their own folder under media/FullExperiment. Analysing
 * the study means concatenating every table x N participants, which is the step most
 * likely to go wrong by hand. This does it, keeping the newest export per
 * participant when a folder was written more than once. full_experiment.csv is
 * stacked too, into analysis_full_paper_experiment.csv.
 *
 *   node scripts/aggregate-exports.js [--src media/FullExperiment] [--out media/Aggregated]
 */
const fs = require('fs')
const path = require('path')

const TABLES = ['baseline', 'dossiers', 'cases', 'case_rules', 'case_laps', 'rule_events', 'events', 'nasa_tlx', 'conditions', 'global', 'full_experiment']

/**
 * The stacked file of a table. full_experiment.csv is the file the paper is analysed
 * from, so its stack's name says so instead of following all_<table>.csv.
 */
function outputName (table) {
  return table === 'full_experiment' ? 'analysis_full_paper_experiment.csv' : `all_${table}.csv`
}

const BOM = '﻿'

/**
 * The table a file of an export folder belongs to: the longest table name it ends
 * with, since one name can end another ("<prefix>_rule_events.csv" also ends in
 * "_events.csv").
 */
function tableOf(fileName) {
  return TABLES
    .filter(table => fileName.endsWith(`_${table}.csv`))
    .sort((a, b) => b.length - a.length)[0]
}

const args = process.argv.slice(2)
const outFlag = args.indexOf('--out')
const srcFlag = args.indexOf('--src')
const SOURCE = srcFlag >= 0 && args[srcFlag + 1]
  ? path.resolve(args[srcFlag + 1])
  : path.join(process.cwd(), 'media', 'FullExperiment')
const OUT = outFlag >= 0 && args[outFlag + 1]
  ? path.resolve(args[outFlag + 1])
  : path.join(process.cwd(), 'media', 'Aggregated')

function splitCsvLines (text) {
  const clean = text.startsWith(BOM) ? text.slice(1) : text
  const lines = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (ch === '"') {
      if (inQuotes && clean[i + 1] === '"') { current += '""'; i++; continue }
      inQuotes = !inQuotes
      current += ch
    } else if (ch === '\n' && !inQuotes) {
      lines.push(current)
      current = ''
    } else current += ch
  }
  if (current.trim()) lines.push(current)
  return lines
}

/** Newest export folder per participant, so re-exports do not duplicate rows. */
function latestFolderPerParticipant () {
  if (!fs.existsSync(SOURCE)) {
    console.error(`No export directory at ${SOURCE}`)
    process.exit(1)
  }
  const byParticipant = new Map()
  for (const entry of fs.readdirSync(SOURCE, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const match = /^(.*)_(\d{8}_\d{6})$/.exec(entry.name)
    if (!match) continue
    const [, participant, stamp] = match
    const previous = byParticipant.get(participant)
    if (!previous || previous.stamp < stamp) {
      byParticipant.set(participant, { stamp, dir: path.join(SOURCE, entry.name) })
    }
  }
  return byParticipant
}

function main () {
  const folders = latestFolderPerParticipant()
  if (folders.size === 0) {
    console.error(`No participant folders found in ${SOURCE}`)
    process.exit(1)
  }
  fs.mkdirSync(OUT, { recursive: true })

  const summary = []
  for (const table of TABLES) {
    let header = null
    const rows = []
    const skipped = []

    for (const [participant, { dir }] of [...folders].sort()) {
      const file = fs.readdirSync(dir).find(f => tableOf(f) === table)
      if (!file) { skipped.push(`${participant} (missing)`); continue }
      const text = fs.readFileSync(path.join(dir, file), 'utf8')
      const lines = splitCsvLines(text)
      if (lines.length === 0) { skipped.push(`${participant} (empty)`); continue }
      if (header === null) header = lines[0]
      else if (lines[0] !== header) {
        // A column set that does not match means exports from different app versions.
        // Stacking them silently would misalign the data, so flag instead.
        skipped.push(`${participant} (different columns)`)
        continue
      }
      rows.push(...lines.slice(1))
    }

    const name = outputName(table)
    if (header === null) { summary.push([name, 0, 'no data']); continue }
    fs.writeFileSync(path.join(OUT, name), BOM + [header, ...rows].join('\n'), 'utf8')
    summary.push([name, rows.length, skipped.length ? `skipped: ${skipped.join(', ')}` : ''])
  }

  const codebookSource = [...folders.values()]
    .map(f => fs.readdirSync(f.dir).find(n => n.endsWith('_codebook.csv')) && f.dir)
    .find(Boolean)
  if (codebookSource) {
    const name = fs.readdirSync(codebookSource).find(n => n.endsWith('_codebook.csv'))
    fs.copyFileSync(path.join(codebookSource, name), path.join(OUT, 'codebook.csv'))
  }

  console.log(`Participants: ${folders.size}`)
  console.log(`Output: ${OUT}\n`)
  const width = Math.max(...summary.map(([name]) => name.length)) + 4
  for (const [name, count, note] of summary) {
    console.log(`  ${name}`.padEnd(width) + String(count).padStart(6) + ' rows  ' + note)
  }
}

main()
