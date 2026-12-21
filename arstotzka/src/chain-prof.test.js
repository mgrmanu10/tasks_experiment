/* eslint-disable @typescript-eslint/no-require-imports */
// Prof. Treat the field, collaborator and nature of their contribution as
// attributes of one publication. A match across two articles is insufficient.
const test = require('node:test')
const assert = require('node:assert/strict')
const { checkCall, line, only, dates, numbers, person, people, titled, maximum, MONTHS } = require('./triad-test-helpers')

const date = text => only(dates(text), text)
const areas = text => [...text.matchAll(/\b(?:en|de|y|e) (\p{Lu}\p{L}+)/gu)].map(m => m[1])
const spell = d => d.getUTCDate() + ' de ' + MONTHS[d.getUTCMonth()] + ' de ' + d.getUTCFullYear()

function endOfTerm (text) {
  const end = date(text)
  const year = end.getUTCFullYear() + only(numbers(text.match(/\w+ años?/)[0]), text)
  assert.ok(end.getUTCDate() > 1 && !(end.getUTCMonth() === 1 && end.getUTCDate() === 29), text)
  end.setUTCFullYear(year)
  return end
}

function publications (texts) {
  return texts.filter(t => /revista de /.test(t)).flatMap(text => {
    const parts = text.split(/ y (?=otro |con |el profesor )/)
    return parts.map(part => {
      const field = only(areas(part), part)
      const endorsed = /aval/.test(part)
      assert.ok(endorsed || /coautoría|\b[Cc]on /.test(part), part)
      return { field, who: person(part), endorsed }
    })
  })
}

function contribution (articles, field, director) {
  const matches = articles.filter(a => a.field === field && a.who === director)
  return [matches.some(a => !a.endorsed), matches.some(a => a.endorsed)]
}

function solve (texts, difficult) {
  const taught = line(texts, /créditos en/)
  const fields = areas(taught)
  const field = maximum(fields, numbers(taught), taught)
  const certificates = areas(line(texts, /certificados de docencia/))
  const guides = areas(line(texts, /guías docentes/))
  const degree = only(areas(line(texts, /^Me doctoré en /)), 'doctorado')
  const accreditation = line(texts, /obtuve la acreditación/)
  const accredited = only(areas(accreditation), accreditation)
  const contract = line(texts, /^Solicito un contrato/)
  const granted = date(accreditation)
  const expiry = endOfTerm(accreditation)
  const start = date(contract)
  const end = endOfTerm(contract)
  const values = [field, spell(expiry)]
  const operands = [
    [certificates.includes(field), guides.includes(field)],
    [degree === field, accredited === field && granted <= start && start <= expiry],
    end > expiry
  ]
  const result = { values, operands, omissions: [1], fields, certificates, degree, accredited, granted, start, end, expiry }
  if (!difficult) return result

  const director = person(line(texts, /dirige mi proyecto de investigación/))
  const letter = line(texts, /carta de participación/)
  assert.match(letter, /adjunt[ao]/i)
  assert.match(letter, /firma/)
  const funded = date(line(texts, /financiación externa/))
  const articles = publications(texts)
  const library = line(texts, /biblioteca.*artículos/)
  const registered = only(numbers(library), library)
  values.push(spell(end), titled(director), articles.length + ' artículos')
  operands.push([person(letter) === director, funded >= end], contribution(articles, field, director), articles.length > registered)
  return { ...result, director, articles, funded, registered, margin: articles.length - registered }
}

const { cases, difficult, group, read } = checkCall(2, solve)

test('R2 tests validity at the start, even with a matching certificate, and R3 uses the end in any field', () => {
  const all = cases.map(read)
  assert.ok(all.some(r => r.accredited === r.values[0] && r.expiry < r.start && !r.operands[1].some(Boolean)))
  assert.ok(all.some(r => r.accredited !== r.values[0] && r.end > r.expiry))
  for (const r of all) {
    assert.ok(r.granted < r.start)
    assert.notEqual(r.end.getUTCFullYear() - r.start.getUTCFullYear(), r.expiry.getUTCFullYear() - r.granted.getUTCFullYear())
    if (r.operands[1][1]) assert.ok(r.start <= r.expiry)
  }
  assert.ok(difficult.map(read).some(r => !r.operands[1].some(Boolean) &&
    r.certificates.some(a => a === r.degree || a === r.accredited)))
})

test('the anniversary counts, including an exact match and both one-day shortfalls', () => {
  const all = cases.map(read)
  const day = 86400000
  assert.ok(all.some(r => +r.end === +r.expiry && !r.operands[2]))
  assert.ok(all.some(r => r.end - r.expiry === day && r.operands[2]))
  assert.ok(all.some(r => r.end - r.funded === day && r.operands[3][0] && !r.operands[3][1]))
  assert.ok(all.some(r => r.funded >= r.end && !r.operands[3][0]))
})

test('dates and field names do not carry over, and the most taught area varies in position', () => {
  const seen = new Set()
  const byArea = new Map()
  for (const x of cases) {
    const r = read(x)
    for (const key of new Set([r.granted, r.expiry, r.start, r.end, r.funded].filter(Boolean).map(spell))) {
      assert.ok(!seen.has(key), key)
      seen.add(key)
    }
    for (const name of [...r.fields, r.degree, r.accredited, ...(r.articles ?? []).map(a => a.field)]) {
      if (byArea.has(name)) assert.equal(byArea.get(name), x.dossier.name, name)
      byArea.set(name, x.dossier.name)
    }
  }
  for (const d of group) {
    const rows = cases.filter(x => x.dossier === d).map(read)
    assert.equal(new Set(rows.map(r => r.fields[0] === r.values[0])).size, 2, d.name)
  }
})

test('in every difficult note changing only the field or only the project leader can reverse R5', () => {
  for (const x of difficult) {
    const { values, fields, director, articles, operands } = read(x)
    const pass = operands[4].some(Boolean)
    const holds = (area, who) => contribution(articles, area, who).some(Boolean)
    assert.ok(fields.some(a => holds(a, director) !== pass), x.id)
    assert.ok(articles.some(a => holds(values[0], a.who) !== pass), x.id)
    assert.ok(new Set(articles.map(a => a.who)).size >= 2, x.id)
    if (!pass) {
      assert.ok(articles.some(a => a.field === values[0]), x.id)
      assert.ok(articles.some(a => a.who === director), x.id)
    }
  }
})

test('article counts, names and the position of the principal field are not shortcuts to R5 or R6', () => {
  const all = difficult.map(read)
  for (const measure of [r => r.articles.length, r => new Set(r.articles.map(a => a.who)).size, r => r.fields[0] === r.values[0], r => r.registered]) {
    for (const holds of [r => r.operands[4].some(Boolean), r => !r.operands[5]]) {
      const good = all.filter(holds).map(measure)
      for (const r of all.filter(r => !holds(r))) assert.ok(good.includes(measure(r)), r.values[0])
    }
  }
})

test('akin sentences do not supply a field, person, term, letter or publication', () => {
  for (const x of cases) {
    for (const s of x.sentences.filter(s => s.role === 'NOISE')) {
      assert.ok(!s.text.includes(read(x).values[0]), x.id)
      assert.doesNotMatch(s.text, /créditos|\b\d{4}\b| años?\b|carta de participación|he publicado|trabajo/i, x.id)
      assert.deepEqual(people(s.text), [], x.id)
      if (!['rule_5', 'rule_6'].includes(s.akinRule)) assert.doesNotMatch(s.text, /artículo|publica|revista/i, x.id)
    }
  }
})
