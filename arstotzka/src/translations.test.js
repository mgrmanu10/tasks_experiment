/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * The translation of the material (#104). Each call was written in Spanish (#92) and is
 * translated into English, German, Italian and French: the text of each rule, and the note
 * of each case sentence by sentence, so each sentence keeps the role of its Spanish one.
 * Each language shows its own. The label of the note («Nota») is not material of the call
 * and has kept its translations all along.
 */
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: 'commonjs', moduleResolution: 'node' })
require('ts-node/register/transpile-only')
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const { dossierKey: keyOf } = require('./lib/chain-material')
const { localizeRules, localizeVisibleData, joinSentences, ruleTextField, sentencesField, TRANSLATION_LANGUAGES } = require('./lib/dossier-localization')
const { translationProblems } = require('./lib/material-translation')

const dossiers = require(path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json'))
const experimental = dossiers.filter(d => /^[123]_[ED]_(NI|I)_/.test(d.name))

// Compare the facts at the same sentence position, including the two akin
// sentences. English and German do not always mark the gender of a title.
const titles = {
  es: ['profesor', 'profesora', 'doctor', 'doctora'],
  en: ['Professor', 'Professor', 'Dr', 'Dr'],
  de: ['Professor', 'Professorin', 'Dr.', 'Dr.'],
  it: ['professor', 'professoressa', 'dottor', 'dottoressa'],
  fr: ['professeur', 'professeure', 'docteur', 'docteure']
}
const months = {
  es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
  en: 'january february march april may june july august september october november december',
  de: 'januar februar märz april mai juni juli august september oktober november dezember',
  it: 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre',
  fr: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'
}
// Start at two to avoid treating indefinite articles as counts.
const quantities = {
  es: 'dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte',
  en: 'two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty',
  de: 'zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig',
  it: 'due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti',
  fr: 'deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt'
}

function figures (lang, text, original) {
  // Some translations explicitly count the founders listed by name, or
  // use «tous deux» for «ambos». Neither is a number of shares.
  if (lang === 'en' && !original.includes('tres personas promotoras')) text = text.replace('the three founders', 'the founders')
  if (lang === 'fr') text = text.replace('tous deux', 'tous')
  const words = text.toLowerCase().match(/[\p{L}\d]+(?:-(?:sept|huit|neuf))?/gu)
  const indices = vocabulary => {
    const terms = vocabulary[lang].split(' ')
    return words.map(w => terms.indexOf(w)).filter(i => i !== -1)
  }
  return { digits: words.filter(w => /^\d+$/.test(w)), months: indices(months), quantities: indices(quantities) }
}

test('translated sentences keep dates, quantities and the titles of the same people', () => {
  for (const d of experimental) {
    for (const c of d.cases) {
      const [note] = c.visibleData
      note.sentences_es.forEach(({ text }, i) => {
        for (const lang of TRANSLATION_LANGUAGES) {
          const translated = note[sentencesField(lang)][i]
          const where = c.caseNumber + ' ' + lang + ' ' + translated
          assert.deepEqual(figures(lang, translated, text), figures('es', text, text), where)
          for (const [, title, surname] of text.matchAll(/\b(profesora?|doctora?) (\p{Lu}\p{L}+)/gu)) {
            const expected = titles[lang][titles.es.indexOf(title)] + ' ' + surname
            assert.equal(translated.split(expected).length, text.split(surname).length, where)
          }
        }
      })
    }
  }
})

test('each rule and each note of the 12 experimental dossiers is translated sentence by sentence into the four languages, with no forbidden expression of its language', () => {
  assert.equal(experimental.length, 12)
  assert.deepEqual(experimental.flatMap(d => translationProblems(d)), [])
})

// In the earlier SpinOff material the two shortest Easy notes in several
// languages were the only approvals. Check the complete text, including akins.
test('a word-count threshold cannot separate approvals from rejections in any call and level', () => {
  for (const prefix of new Set(experimental.map(d => d.name.slice(0, 3)))) {
    const cases = experimental.filter(d => d.name.startsWith(prefix)).flatMap(d => d.cases)
    for (const lang of ['es', ...TRANSLATION_LANGUAGES]) {
      const lengths = decision => cases.filter(c => c.correctDecision === decision).map(c => {
        const [note] = localizeVisibleData(c.visibleData, lang)
        return note.value.trim().split(/\s+/).length
      })
      const approvals = lengths('APPROVE')
      const rejections = lengths('REJECT')
      assert.ok(Math.max(...approvals) > Math.min(...rejections), prefix + ' ' + lang + ' short approvals')
      assert.ok(Math.max(...rejections) > Math.min(...approvals), prefix + ' ' + lang + ' long approvals')
    }
  }
})

test('a rule has the same translation in every dossier of its call', () => {
  for (const lang of TRANSLATION_LANGUAGES) {
    const byRule = new Map()
    for (const d of experimental) {
      for (const rule of d.rules) {
        const key = `${d.name[0]} ${rule.id}`
        const text = rule[ruleTextField(lang)]
        if (byRule.has(key)) assert.equal(text, byRule.get(key), `${keyOf(d)} ${rule.id} in ${lang}`)
        else byRule.set(key, text)
      }
    }
  }
})

// Two different Spanish sentences keep two different translations, so the repetitions the
// Spanish notes allow (src/notes-es.test.js) are the only ones in every language.
test('two different Spanish sentences never share a translation', () => {
  for (const lang of TRANSLATION_LANGUAGES) {
    const spanishOf = new Map()
    for (const d of experimental) {
      for (const case_ of d.cases) {
        const [note] = case_.visibleData
        note[sentencesField(lang)].forEach((sentence, i) => {
          const spanish = note.sentences_es[i].text
          if (spanishOf.has(sentence)) assert.equal(spanishOf.get(sentence), spanish, `«${sentence}» (${lang}) translates two Spanish sentences`)
          else spanishOf.set(sentence, spanish)
        })
      }
    }
  }
})

test('each language shows its translation of the material, and Spanish shows the Spanish', () => {
  for (const d of experimental) {
    assert.deepEqual(localizeRules(d.rules, 'es').map(r => r.text), d.rules.map(r => r.text_es), keyOf(d))
    for (const lang of TRANSLATION_LANGUAGES) {
      assert.deepEqual(localizeRules(d.rules, lang).map(r => r.text), d.rules.map(r => r[ruleTextField(lang)]), `${keyOf(d)} in ${lang}`)
    }
    for (const case_ of d.cases) {
      assert.equal(case_.visibleData.length, 1, `${case_.caseNumber} has a field that is not its note`)
      const [note] = case_.visibleData
      assert.equal(localizeVisibleData([note], 'es')[0].value, joinSentences(note.sentences_es), case_.caseNumber)
      for (const lang of TRANSLATION_LANGUAGES) {
        assert.equal(localizeVisibleData([note], lang)[0].value, note[sentencesField(lang)].join(' '), `${case_.caseNumber} in ${lang}`)
      }
    }
  }
})

// The earlier material kept a whole translated note in `value`, `value_de`... A chained
// note has none of them, so nothing of that material can be shown in any language.
test('no note of the material keeps a whole text from the material before the chained rules', () => {
  for (const d of experimental) {
    for (const case_ of d.cases) {
      const [note] = case_.visibleData
      for (const field of ['value', 'value_es', 'value_de', 'value_it', 'value_fr']) {
        assert.equal(note[field], undefined, `${case_.caseNumber} keeps ${field}`)
      }
    }
  }
})
