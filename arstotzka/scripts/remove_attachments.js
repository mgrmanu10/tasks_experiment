const fs = require('fs')
const path = require('path')

const jsonPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')
const dossiers = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))

let removed = 0
dossiers.forEach(d => {
  // Keep attachments for B_T_Identities, remove for Professor (2_*) and Spin-off (3_*)
  if (d.name.startsWith('2_') || d.name.startsWith('3_')) {
    d.cases.forEach(c => {
      if (c.attachments && c.attachments.length > 0) {
        c.attachments = []
        removed++
      }
    })
  }
})

fs.writeFileSync(jsonPath, JSON.stringify(dossiers, null, 2) + '\n', 'utf8')
try {
  JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  console.log(`OK — Removed attachments from ${removed} cases across Professor & Spin-off dossiers`)
} catch (e) { console.error('FAILED:', e.message) }
