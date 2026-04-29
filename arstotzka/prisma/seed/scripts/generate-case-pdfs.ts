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

async function main () {
  ensureDir(OUTPUT_DIR)
  let count = 0
  for (const d of (dossiers as DossierData[])) {
    if (d.orderIndex < 5 || d.orderIndex > 8) continue // Topic 2 only for this task
    for (const c of d.cases) {
      if (!c.attachments) continue
      for (const att of c.attachments) {
        if (!att.fileName.endsWith('_dean.pdf')) continue
        const out = path.join(OUTPUT_DIR, att.fileName)
        generateDeanPdf(d, c, out)
        count++
        console.log(`Generated ${att.fileName}`)
      }
    }
  }
  console.log(`Done. ${count} dean PDFs generated.`)
}

main().catch((e: unknown) => {
  console.error(e)
  process.exit(1)
})
