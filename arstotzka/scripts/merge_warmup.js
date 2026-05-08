const fs = require('fs')
const path = require('path')

const warmupPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers_warmup.json')
const dossierPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')

const warmup = JSON.parse(fs.readFileSync(warmupPath, 'utf8'))
const dossiers = JSON.parse(fs.readFileSync(dossierPath, 'utf8'))

// Rename warmup dossiers
warmup[0].name = 'W_T_1'
warmup[0].description = 'Training task: evaluate library card renewal requests.'
warmup[0].description_es = 'Tarea de entrenamiento: evaluar solicitudes de renovación de carnet de biblioteca.'
warmup[0].orderIndex = 0

warmup[1].name = 'W_T_2'
warmup[1].description = 'Training task: evaluate cafeteria discount applications.'
warmup[1].description_es = 'Tarea de entrenamiento: evaluar solicitudes de descuento en cafetería.'
warmup[1].orderIndex = 1

// Clean up warmup-only fields (name_es is not in the Dossier model)
warmup.forEach(d => {
  delete d.name_es
})

// Shift all existing dossiers
const shift = warmup.length
dossiers.forEach(d => { d.orderIndex += shift })

// Prepend warmup
const updated = [...warmup, ...dossiers]

fs.writeFileSync(dossierPath, JSON.stringify(updated, null, 2) + '\n', 'utf8')

// Validate
try {
  JSON.parse(fs.readFileSync(dossierPath, 'utf8'))
  console.log('OK — JSON valid')
  console.log(`Total dossiers: ${updated.length}`)
  updated.forEach(d => console.log(`  orderIndex ${d.orderIndex}: ${d.name}`))
} catch (e) { console.error('FAILED:', e.message) }
