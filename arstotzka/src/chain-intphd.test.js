/* eslint-disable @typescript-eslint/no-require-imports */
// IntPhD. Dates, roles, permissions and bookings are read from the visible Spanish note.
const test = require('node:test')
const assert = require('node:assert/strict')
const { checkCall, line, only, dates, numbers, people, person, titled, MONTHS } = require('./triad-test-helpers')

const months = (start, end) => 12 * (end.getUTCFullYear() - start.getUTCFullYear()) + end.getUTCMonth() - start.getUTCMonth()
const duration = n => n + (n === 1 ? ' mes' : ' meses')
const payments = (stay, access, requested) => [requested === stay - access, requested === stay - access + 1]

function solve (texts, difficult) {
  const [start, end] = dates(line(texts, /^Mi estancia /))
  const stay = months(start, end)
  const offers = numbers(line(texts, /(?:ofertas de|ofrece) alojamiento/))
  const approvals = line(texts, /vistos? buenos?\b/)
  const committee = stay <= 3 ? 'Centro' : stay <= 5 ? 'Movilidad' : 'Posgrado'

  const permit = line(texts, /permiso de ausencia/)
  assert.match(permit, /dirige mi tesis/)
  const supervisor = person(permit)
  const granted = months(start, only(dates(permit), permit))
  const school = line(texts, /escuela de doctorado/)
  const leave = only(numbers(school.match(/\w+ mes(?:es)?\b/)[0]), school)
  const letter = line(texts, /carta de aceptación/)
  assert.match(letter, /grupo de destino/)
  const host = person(letter)
  const values = [duration(stay), titled(supervisor)]
  const operands = [
    [offers.includes(stay), approvals.includes(committee)],
    [granted >= stay, leave >= stay],
    supervisor === host
  ]
  const result = { values, operands, omissions: [1, 4], stay, start, end, granted, leave, host }
  if (!difficult) return result

  const authorizations = texts.filter(t => t.includes('me autoriza a usar')).map(text => {
    const equipment = text.match(/usar (?:el|la) (.+?) del \d/)[1]
    const [from, to] = dates(text)
    assert.ok(start <= from && from < to && to <= end, text)
    return { equipment, by: person(text), access: months(from, to) }
  })
  const { equipment, access } = only(authorizations.filter(a => a.by === host), host)
  const booking = line(texts, /reservas? del? /)
  const safety = line(texts, /superado .*cursos? de seguridad/)
  const request = line(texts, /^Solicito las? mensualidad/)
  const requested = MONTHS.filter(m => request.includes(m)).length
  const guarantee = line(texts, /universidad de origen .+mensualidad/)
  const limit = only(numbers(guarantee), guarantee)
  values.push(titled(host), duration(access), requested + (requested === 1 ? ' mensualidad' : ' mensualidades'))
  operands.push([booking.includes(equipment), safety.includes(equipment)], payments(stay, access, requested), requested > limit)
  return { ...result, authorizations, access, requested, margin: requested - limit }
}

const { cases, difficult, read } = checkCall(1, solve)

test('calendar months ignore the day even across years and near the end of a month', () => {
  for (const [a, b, expected] of [['2028-04-17', '2028-08-04', 4], ['2028-09-18', '2029-01-05', 4], ['2029-09-25', '2029-11-02', 2]]) {
    assert.equal(months(new Date(a), new Date(b)), expected)
  }
  assert.ok(cases.some(x => {
    const { start, end } = read(x)
    return end.getUTCDate() < start.getUTCDate()
  }))
})

test('permits overlap, and a fixed four-month cutoff errs in both directions', () => {
  const readings = cases.map(read)
  assert.ok(readings.some(r => !r.operands[1].some(Boolean) && r.granted + r.leave >= r.stay))
  for (const pass of [true, false]) {
    assert.ok(readings.some(r => r.operands[1].some(Boolean) === pass && (Math.max(r.granted, r.leave) >= 4) !== pass))
  }
})

test('each note names at least two people, and matching titles do not identify the supervisor', () => {
  for (const x of cases) assert.ok(new Set(x.sentences.flatMap(s => people(s.text))).size >= 2, x.id)
  assert.ok(cases.map(read).some(r => !r.operands[2] && r.values[1].includes(r.host.split(' ')[0])))
})

test('R5 depends on both durations, including a failed R4, and the extra payment needs no declaration', () => {
  for (const x of difficult) {
    const r = read(x)
    const other = only(r.authorizations.filter(a => a.by !== r.host), x.id)
    assert.ok(r.access > 0 && r.access < r.stay, x.id)
    const pass = r.operands[4].some(Boolean)
    assert.notEqual(payments(r.stay, other.access, r.requested).some(Boolean), pass, x.id)
    assert.ok([2, 3, 4, 5, 6].some(s => s > r.access && payments(s, r.access, r.requested).some(Boolean) !== pass), x.id)
  }
})
