const PDFDocument = require('pdfkit') as any
const fs = require('fs') as typeof import('fs')
const path = require('path') as typeof import('path')

const dossiers = require('../seed_data/dossiers.json')

const OUTPUT_DIR = path.join(__dirname, '..', '..', '..', 'public', 'attachments', 'cases')

interface CaseData {
  caseNumber: string
  visibleData: Array<{ label: string; value: string }>
  attachments?: Array<{ fileName: string; label: string }>
}

interface DossierData {
  orderIndex: number
  name: string
  cases: CaseData[]
}

function ensureDir (dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function getValue (visibleData: CaseData['visibleData'], label: string): string {
  const f = visibleData.find((v) => v.label === label)
  return f ? f.value : ''
}

function generateDeanPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const signatureLine = getValue(c.visibleData, 'PDF (Dean signature)')
  // Parse signer name out of the descriptor: "✓ Signed by Dean X" or "✗ Signed by Y (not Dean)"
  const signerMatch = signatureLine.match(/Signed by ([^(]+?)(?:\s*\(.*\))?$/)
  const signerName = signerMatch ? signerMatch[1].trim() : 'Unknown'

  doc.fontSize(16).text('UNIVERSITY OF EXEMPLAR', { align: 'center' })
  doc.fontSize(10).text('Faculty of Academic Affairs', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(12).text('TEACHING EXPERIENCE CERTIFICATE', { align: 'center', underline: true })
  doc.moveDown(2)

  doc.fontSize(11)
  doc.text(`Position applied for: ${getValue(c.visibleData, 'Position')}`)
  doc.text(`Total teaching hours: ${getValue(c.visibleData, 'Experience')}`)
  doc.text(`Highest degree: ${getValue(c.visibleData, 'Degree')}`)
  doc.text(`Availability: ${getValue(c.visibleData, 'Availability')}`)
  doc.moveDown(2)

  doc.text('I hereby certify that the information declared by the applicant is true and accurate to the best of my knowledge.')
  doc.moveDown(4)

  doc.text('_______________________________________')
  doc.text(signerName)
  doc.moveDown(0.5)
  doc.fontSize(9).fillColor('gray')
  doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`)

  doc.end()
}

function generateCvaPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const cvaDescriptor = getValue(c.visibleData, 'PDF (CVA Applier)')
  const isMissing = cvaDescriptor.startsWith('\u2717') // ✗

  if (isMissing) {
    doc.fontSize(14).fillColor('red').text('CVA \u2014 Document not provided', { align: 'center' })
    doc.moveDown(2)
    doc.fontSize(11).fillColor('black').text('The applier did not attach the required Curriculum Vitae Academico (CVA). Decision-making body should treat this dossier as having no CVA evidence.', { align: 'left' })
    doc.end()
    return
  }

  // Parse the descriptor: "✓ CVA - Dr. Marta Ruiz, 8 publications, 2 patents"
  const parsed = cvaDescriptor.replace(/^\u2713 CVA - /, '').split(',').map((s) => s.trim())
  const namePart = parsed[0] || 'Unknown applier'
  const pubsPart = parsed[1] || ''
  const patentsPart = parsed[2] || ''

  doc.fontSize(16).text('CURRICULUM VITAE ACADEMICO', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(12).text(`Name: ${namePart}`)
  doc.text(`Affiliation: University of Exemplar \u2014 Department of Engineering`)
  doc.moveDown(1)

  doc.fontSize(11).text('Education:')
  doc.fontSize(10).text('  - Ph.D., 2018 - University of Exemplar')
  doc.text('  - M.Sc., 2014 - Politecnico Reference')
  doc.text('  - B.Sc., 2012 - University of Origin')
  doc.moveDown(1)

  doc.fontSize(11).text('Publications:')
  doc.fontSize(10).text(`  - Total: ${pubsPart || 'unspecified'}`)
  doc.text('  - Indexed in Scopus / Web of Science')
  doc.moveDown(1)

  doc.fontSize(11).text('Patents:')
  doc.fontSize(10).text(`  - ${patentsPart || 'No patents declared'}`)
  doc.moveDown(2)

  doc.fontSize(9).fillColor('gray').text('This document is auto-generated for experimental purposes.')

  doc.end()
}

function generateSpinoffPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const descriptor = getValue(c.visibleData, 'PDF (Spin-off signatures)')
  const isComplete = descriptor.startsWith('\u2713') // ✓
  const partnersMatch = descriptor.match(/\(([^)]+)\)/)
  const partners = partnersMatch ? partnersMatch[1].split(',').map((s) => s.trim()) : []

  doc.fontSize(16).text('SPIN-OFF CONSTITUTION CONTRACT', { align: 'center' })
  doc.fontSize(10).text('and Patent Co-ownership Annex', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(11).text(`Project name: ${dossier.name.replace(/^\d_[A-Z_]+_/, '')}`)
  doc.text(`Initial capital: ${getValue(c.visibleData, 'Capital')}`)
  doc.text(`Tax domicile: ${getValue(c.visibleData, 'Tax Domicile') || 'Not specified'}`)
  doc.moveDown(2)

  doc.fontSize(12).text('Signatures:', { underline: true })
  doc.moveDown(1)

  doc.fontSize(11).text('Applier:')
  doc.text('  Dr. Applier Name - _________________________ [signed]')
  doc.moveDown(1)

  doc.text('Industrial Partners:')
  if (partners.length === 0) {
    doc.fillColor('red').text('  (no partners listed)').fillColor('black')
  } else {
    for (const p of partners) {
      doc.text(`  ${p} - _________________________ [signed]`)
    }
  }

  if (!isComplete) {
    doc.moveDown(1)
    doc.fontSize(10).fillColor('red')
    doc.text('NOTE: One or more required signatures are missing. This document is incomplete.')
    doc.fillColor('black')
  }

  doc.moveDown(2)
  doc.fontSize(9).fillColor('gray').text('This document is auto-generated for experimental purposes.')

  doc.end()
}

async function main () {
  ensureDir(OUTPUT_DIR)
  let count = 0
  for (const d of (dossiers as DossierData[])) {
    for (const c of d.cases) {
      if (!c.attachments) continue
      for (const att of c.attachments) {
        const out = path.join(OUTPUT_DIR, att.fileName)
        if (att.fileName.endsWith('_dean.pdf')) {
          generateDeanPdf(d, c, out)
        } else if (att.fileName.endsWith('_cva.pdf')) {
          generateCvaPdf(d, c, out)
        } else if (att.fileName.endsWith('_spinoff.pdf')) {
          generateSpinoffPdf(d, c, out)
        } else {
          continue
        }
        count++
        console.log(`Generated ${att.fileName}`)
      }
    }
  }
  console.log(`Done. ${count} PDFs generated.`)
}

main().catch((e: unknown) => {
  console.error(e)
  process.exit(1)
})
