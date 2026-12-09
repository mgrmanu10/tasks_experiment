// Entry point of the Docker image (see Dockerfile). It prepares the data volumes and
// then serves the compiled platform.
//
// The database lives in a volume. The first time the container starts, the volume is
// empty and the database is created from the template built into the image (schema +
// experimental material). On every later start the database is left exactly as it is:
// seeding again would delete the sessions and answers of every participant.

import { spawn } from 'node:child_process'
import { accessSync, constants, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'

const TEMPLATE = '/opt/arstotzka/template.db'

function fail(message) {
  console.error(`[arstotzka] ${message}`)
  process.exit(1)
}

function databasePath() {
  const url = process.env.DATABASE_URL ?? ''
  const file = url.startsWith('file:') ? url.slice('file:'.length) : ''
  // Prisma resolves a relative path against the prisma/ folder of the image, which is
  // not a volume: the data would be lost with the container.
  if (!path.isAbsolute(file)) {
    fail(`DATABASE_URL must be "file:" followed by an absolute path inside a volume, such as file:/data/arstotzka.db (it is "${url}").`)
  }
  return file
}

function requireWritable(dir, what) {
  try {
    mkdirSync(dir, { recursive: true })
    accessSync(dir, constants.W_OK)
  } catch {
    fail(`${what} (${dir}) is not writable by the user of the container (uid ${process.getuid()}). Use a Docker volume, or a folder that this user can write to.`)
  }
}

function prepareDatabase(file) {
  const dir = path.dirname(file)
  requireWritable(dir, 'The database folder')
  if (existsSync(file)) {
    console.log(`[arstotzka] Database found at ${file}: kept as it is.`)
    return
  }
  // Copy under another name and rename at the end: the final name only ever exists
  // for a complete database, also if the container is stopped halfway.
  const partial = `${file}.init`
  rmSync(partial, { force: true })
  copyFileSync(TEMPLATE, partial)
  renameSync(partial, file)
  console.log(`[arstotzka] New database created at ${file} with the experimental material.`)
}

prepareDatabase(databasePath())
requireWritable(path.join(process.cwd(), 'media'), 'The exports folder')

// The version written in every export. `next start` is launched without npm, so the
// version of package.json is passed on here.
if (!process.env.APP_VERSION) {
  process.env.APP_VERSION = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')).version
}

const port = process.env.PORT || '3000'
console.log(`[arstotzka] Platform version ${process.env.APP_VERSION}, listening on port ${port} of the container.`)

const server = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '--hostname', '0.0.0.0', '--port', port],
  { stdio: 'inherit' }
)
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.kill(signal))
}
server.on('exit', (code, signal) => process.exit(signal ? 0 : code ?? 1))
