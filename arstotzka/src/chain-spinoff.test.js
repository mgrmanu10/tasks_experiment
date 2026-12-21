/* eslint-disable @typescript-eslint/no-require-imports */
// SpinOff. Read the business plan, the certificates and the signature lists
// separately. Submitting a certificate is not evidence that it is in one's name.
const test = require('node:test')
const assert = require('node:assert/strict')
const { checkCall, line, only, numbers, people, titled, maximum } = require('./triad-test-helpers')

function certificates (text, holder) {
  const name = holder.split(' ').at(-1)
  assert.ok(text.includes(name) || text.includes('expedidos por la entidad titular de la tecnología'), text)
  const result = []
  for (const match of text.matchAll(/(invención|autoría de software) (?:del|de la) ((?:profesora?|doctora?) \p{Lu}\p{L}+)/gu)) {
    result.push({ type: match[1], owner: match[2] })
  }
  assert.ok(result.length, text)
  return result
}

const joint = (documents, founder, leader) => documents.map(signers => signers.includes(founder) && signers.includes(leader))

function solve (texts, difficult) {
  const plan = line(texts, /participaciones/)
  assert.match(plan, /equipo promotor|personas promotoras/)
  const allocation = plan.includes('personas promotoras') ? line(texts, / recibe /) : plan
  const founders = people(allocation)
  const founder = maximum(founders, numbers(allocation), allocation)
  const hours = people(line(texts, /plan de negocio.*horas/))
  const roles = people(line(texts, /plan de negocio asigna el diseño/))
  for (const who of [...hours, ...roles]) assert.ok(founders.includes(who), who)

  const filing = line(texts, /titular de la tecnología.*patente|patente como titular de la tecnología/)
  const holder = filing.match(/^(?:El|La) (?:centro|instituto|empresa|cooperativa|asociación|fundación) \p{Lu}\p{L}+/u)[0]
  const proof = line(texts, /certificados? de (invención|autoría de software)/)
  const docs = certificates(proof, holder)
  const owns = type => docs.some(d => d.owner === founder && d.type === type)
  const list = line(texts, /socios externos/)
  const partners = list.slice(0, -1).split(' son ')[1].split(/, | y /).map(item => item.split(' ').at(-1))
  assert.equal(new Set(partners).size, partners.length, list)
  const values = [titled(founder), holder[0].toLowerCase() + holder.slice(1)]
  const operands = [
    [hours.includes(founder), roles.includes(founder)],
    [owns('invención'), owns('autoría de software')],
    partners.includes(holder.split(' ').at(-1))
  ]
  // An explicit trademark as the only proof contradicts R2. A certificate
  // for another person simply leaves the required proof missing.
  const omissions = [1, 4]
  if (!proof.includes(founder + ' presenta como único justificante')) omissions.push(2)
  const result = { values, operands, omissions, founder, founders, holder, partners, docs, list }
  if (!difficult) return result

  const team = line(texts, /dirige las pruebas/)
  const leader = people(team.split(' dirige las pruebas')[0]).at(-1)
  assert.ok(leader && !founders.includes(leader), team)
  const report = line(texts, /informe .*fichas de/)
  const lots = numbers(report.split('fichas de ')[1].replace(/^dos lotes, uno de /, '')).filter(n => n > 1)
  assert.equal(lots.length, 2, report)
  const documents = [/firman? el plan de contratación/, /firman? el anexo/].map(p => people(line(texts, p)))
  for (const signers of documents) assert.ok(signers.length >= 2 && new Set(signers).size === signers.length)
  const hiring = line(texts, /plan de contratación prevé incorporar a /)
  const jobs = hiring.split('incorporar a ')[1].split(/, | y /)
  const total = jobs.reduce((sum, job) => sum + only(numbers(job), job), 0)
  const incubator = line(texts, /incubadora .*mesas/)
  const desks = only(numbers(incubator), incubator)
  values.push(partners.length + ' socios externos', titled(leader), total + ' contrataciones')
  operands.push([people(report).includes(leader), lots.includes(partners.length)], joint(documents, founder, leader), total > desks)
  return { ...result, leader, team, documents, desks, lots, margin: total - desks }
}

const { cases, difficult, group, read } = checkCall(3, solve)

test('a different founder can change R2 and both identities can independently reverse R5', () => {
  for (const x of cases) {
    const r = read(x)
    const valid = r.operands[1].some(Boolean)
    assert.ok(r.founders.some(name => r.docs.some(d => d.owner === name) !== valid), x.id)
    if (!r.documents) continue
    const pass = r.operands[4].some(Boolean)
    assert.ok(r.founders.some(f => joint(r.documents, f, r.leader).some(Boolean) !== pass), x.id)
    assert.ok(people(r.team).some(p => joint(r.documents, r.founder, p).some(Boolean) !== pass), x.id)
    if (!pass) {
      for (const name of [r.leader, r.founder]) assert.ok(r.documents.flat().includes(name), x.id)
    }
  }
})

test('the position and gender of the largest shareholder vary within dossiers and across verdicts', () => {
  const gender = x => /^(profesora|doctora) /.test(read(x).founder)
  for (const d of group) {
    const rows = cases.filter(x => x.dossier === d)
    assert.equal(new Set(rows.map(gender)).size, 2, d.name)
    assert.ok(new Set(rows.map(read).map(r => r.founders.indexOf(r.founder))).size > 1, d.name)
    assert.equal(new Set(rows.map(read).map(r => r.founders.length)).size, 1)
  }
  for (const decision of ['APPROVE', 'REJECT']) {
    assert.equal(new Set(cases.filter(x => x.key.correctDecision === decision).map(gender)).size, 2)
  }
  for (const x of cases) {
    const r = read(x)
    assert.ok(r.founders.some(f => f !== r.founder && x.sentences.filter(s => s.text.includes(f)).length >= 2), x.id)
  }
})

test('holder mentions, the list introduction and desk counts do not give the mark away', () => {
  const counts = cases.map(x => {
    const r = read(x)
    return { fails: r.operands[2], n: x.sentences.map(s => s.text).join(' ').split(r.holder.split(' ').at(-1)).length - 1 }
  })
  for (const n of [2, 3]) assert.equal(new Set(counts.filter(c => c.n === n).map(c => c.fails)).size, 2)
  for (const size of [2, 3]) {
    const rows = difficult.map(read).filter(r => r.partners.length === size)
    assert.equal(new Set(rows.map(r => r.list.includes('de la propuesta'))).size, 2)
  }
  const all = difficult.map(read)
  for (const r of all.filter(r => r.margin > 0)) assert.ok(all.some(other => other.margin <= 0 && other.desks === r.desks))
  for (const r of all) assert.ok(![2, 3].every(n => r.lots.includes(n)), r.leader)
})

test('names do not carry across cases and akin sentences give no inherited identity or quantity', () => {
  const seen = new Set()
  for (const x of cases) {
    const r = read(x)
    const names = new Set([...x.sentences.flatMap(s => people(s.text)).map(p => p.split(' ')[1]), r.holder.split(' ').at(-1), ...r.partners])
    for (const n of names) {
      assert.ok(!seen.has(n), n)
      seen.add(n)
    }
    for (const s of x.sentences.filter(s => s.role === 'NOISE')) {
      assert.doesNotMatch(s.text, /participaciones|solicitud de patente|socios? externos?|plan de negocio|plan de contratación|contrataciones|\bmesas\b/i, x.id)
      for (const value of [r.founder, r.holder, r.leader].filter(Boolean)) assert.ok(!s.text.includes(value.split(' ').at(-1)), x.id)
      for (const p of people(s.text)) assert.ok(r.founders.includes(p), x.id)
    }
  }
})
