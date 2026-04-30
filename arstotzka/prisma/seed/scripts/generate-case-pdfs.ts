const PDFDocument = require('pdfkit') as any
const fs = require('fs') as typeof import('fs')
const path = require('path') as typeof import('path')

const args = process.argv.slice(2)
const langArg = args.find((a: string) => a.startsWith('--lang='))
const LANG: 'en' | 'es' = langArg?.split('=')[1] === 'es' ? 'es' : 'en'

const dossiers = require('../seed_data/dossiers.json')

const OUTPUT_DIR = path.join(__dirname, '..', '..', '..', 'public', 'attachments', 'cases', LANG)

const LABELS = {
  en: {
    dean: {
      title: 'Teaching Experience Certificate',
      subtitle: 'University of Arstotzka — Faculty Accreditation Office',
      certifies: 'This is to certify that',
      hasCompleted: 'has completed',
      hoursOf: 'hours of university teaching experience',
      degree: 'Degree',
      availability: 'Availability',
      signedBy: 'Signed by',
      date: 'Date',
      position: 'Position applied for',
    },
    cva: {
      title: 'Academic Curriculum Vitae',
      notProvided: 'Document not provided',
      notProvidedBody: 'The applicant has not submitted a CVA document.',
    },
    spinoff: {
      title: 'Spin-off Constitution Contract',
      partners: 'Industrial Partners',
      capital: 'Initial Capital',
      taxDomicile: 'Tax Domicile',
      signatures: 'Signatures',
    },
  },
  es: {
    dean: {
      title: 'Certificado de Experiencia Docente',
      subtitle: 'Universidad de Arstotzka — Oficina de Acreditación del Profesorado',
      certifies: 'Se certifica que',
      hasCompleted: 'ha completado',
      hoursOf: 'horas de experiencia docente universitaria',
      degree: 'Titulación',
      availability: 'Disponibilidad',
      signedBy: 'Firmado por',
      date: 'Fecha',
      position: 'Plaza solicitada',
    },
    cva: {
      title: 'Currículum Vitae Académico',
      notProvided: 'Documento no aportado',
      notProvidedBody: 'El solicitante no ha presentado un documento CVA.',
    },
    spinoff: {
      title: 'Contrato de Constitución de Spin-off',
      partners: 'Socios Industriales',
      capital: 'Capital Inicial',
      taxDomicile: 'Domicilio Fiscal',
      signatures: 'Firmas',
    },
  },
}

const L = LABELS[LANG]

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
  fs.mkdirSync(dir, { recursive: true })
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

  doc.fontSize(16).text('UNIVERSITY OF ARSTOTZKA', { align: 'center' })
  doc.fontSize(10).text(L.dean.subtitle, { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(12).text(L.dean.title.toUpperCase(), { align: 'center', underline: true })
  doc.moveDown(2)

  doc.fontSize(11)
  doc.text(`${L.dean.position}: ${getValue(c.visibleData, 'Position')}`)
  doc.text(`${L.dean.hoursOf}: ${getValue(c.visibleData, 'Experience')}`)
  doc.text(`${L.dean.degree}: ${getValue(c.visibleData, 'Degree')}`)
  doc.text(`${L.dean.availability}: ${getValue(c.visibleData, 'Availability')}`)
  doc.moveDown(2)

  doc.text(`${L.dean.certifies} ${signerName} ${L.dean.hasCompleted} ${getValue(c.visibleData, 'Experience')} ${L.dean.hoursOf}.`)
  doc.moveDown(4)

  doc.text('_______________________________________')
  doc.text(`${L.dean.signedBy}: ${signerName}`)
  doc.moveDown(0.5)
  doc.fontSize(9).fillColor('gray')
  doc.text(`${L.dean.date}: ${new Date().toISOString().slice(0, 10)}`)

  doc.end()
}

function generateCvaPdf (dossier: DossierData, c: CaseData, outFile: string) {
  const doc = new PDFDocument({ size: 'A4', margin: 60 })
  doc.pipe(fs.createWriteStream(outFile))

  const cvaDescriptor = getValue(c.visibleData, 'PDF (CVA Applier)')
  const isMissing = cvaDescriptor.startsWith('\u2717') // ✗

  if (isMissing) {
    doc.fontSize(14).fillColor('red').text(`${L.cva.title} \u2014 ${L.cva.notProvided}`, { align: 'center' })
    doc.moveDown(2)
    doc.fontSize(11).fillColor('black').text(L.cva.notProvidedBody, { align: 'left' })
    doc.end()
    return
  }

  // Parse the descriptor: "✓ CVA - Dr. Marta Ruiz, 8 publications, 2 patents"
  const parsed = cvaDescriptor.replace(/^\u2713 CVA - /, '').split(',').map((s) => s.trim())
  const namePart = parsed[0] || 'Unknown applier'
  const pubsPart = parsed[1] || ''
  const patentsPart = parsed[2] || ''

  doc.fontSize(16).text(L.cva.title.toUpperCase(), { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(12).text(`Name: ${namePart}`)
  doc.text(`Affiliation: University of Arstotzka \u2014 Department of Engineering`)
  doc.moveDown(1)

  doc.fontSize(11).text('Education:')
  doc.fontSize(10).text('  - Ph.D., 2018 - University of Arstotzka')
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

  doc.fontSize(16).text(L.spinoff.title.toUpperCase(), { align: 'center' })
  doc.fontSize(10).text('and Patent Co-ownership Annex', { align: 'center' })
  doc.moveDown(2)

  doc.fontSize(11).text(`Project name: ${dossier.name.replace(/^\d_[A-Z_]+_/, '')}`)
  doc.text(`${L.spinoff.capital}: ${getValue(c.visibleData, 'Capital')}`)
  doc.text(`${L.spinoff.taxDomicile}: ${getValue(c.visibleData, 'Tax Domicile') || 'Not specified'}`)
  doc.moveDown(2)

  doc.fontSize(12).text(`${L.spinoff.signatures}:`, { underline: true })
  doc.moveDown(1)

  doc.fontSize(11).text('Applier:')
  doc.text('  Dr. Applier Name - _________________________ [signed]')
  doc.moveDown(1)

  doc.text(`${L.spinoff.partners}:`)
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
  console.log(`Done. ${count} PDFs generated in ${OUTPUT_DIR}`)
}

main().catch((e: unknown) => {
  console.error(e)
  process.exit(1)
})
