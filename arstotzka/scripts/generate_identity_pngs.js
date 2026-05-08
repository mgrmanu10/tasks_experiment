const { createCanvas, registerFont } = require('canvas')
const fs = require('fs')
const path = require('path')

// 10 identity cards — each person's REAL data (what appears on the PNG).
// The visibleData in the dossier JSON may differ in exactly 1 field for REJECT cases.
const identities = [
  {
    id: 'bt_1',
    nombre: 'MIGUEL GARCÍA',
    apellidos: 'FERNÁNDEZ LÓPEZ',
    direccion: 'Calle Mayor 12, 28013 Madrid, España',
    nacionalidad: 'Española',
    fechaNacimiento: '14/03/1987',
    fechaValidez: '15/09/2028',
    docNumber: 'ARR-8742-0915-X'
  },
  {
    id: 'bt_2',
    nombre: 'CARLOS ALFREDO',
    apellidos: 'RUIZ MORENO',
    direccion: 'Avenida de la Plata 45, 41020 Sevilla, España',
    nacionalidad: 'Española',
    fechaNacimiento: '22/07/1992',
    fechaValidez: '03/11/2029',
    docNumber: 'ARR-3310-0722-Y'
  },
  {
    id: 'bt_3',
    nombre: 'ELENA MARTA',
    apellidos: 'MARTÍNEZ PÉREZ',
    direccion: 'Calle Gran Vía 78, 28015 Madrid, España',
    nacionalidad: 'Española',
    fechaNacimiento: '05/01/1995',
    fechaValidez: '20/04/2027',
    docNumber: 'ARR-5690-0105-Z'
  },
  {
    id: 'bt_4',
    nombre: 'JAVIER ANDRÉS',
    apellidos: 'TORRES GIL',
    direccion: 'Plaza de Cataluña 3, 08010 Barcelona, España',
    nacionalidad: 'Española',
    fechaNacimiento: '30/11/1983',
    fechaValidez: '12/06/2030',
    docNumber: 'ARR-1288-1130-W'
  },
  {
    id: 'bt_5',
    nombre: 'ISABEL MARÍA',
    apellidos: 'SÁNCHEZ ORTEGA',
    direccion: 'Calle Mayor 12, 28014 Madrid, España',
    nacionalidad: 'Española',
    fechaNacimiento: '18/09/1990',
    fechaValidez: '07/03/2026',
    docNumber: 'ARR-9034-0918-V'
  },
  {
    id: 'bt_6',
    nombre: 'ANTONIO JOSÉ',
    apellidos: 'GÓMEZ NAVARRO',
    direccion: 'Paseo de la Castellana 200, 28046 Madrid, España',
    nacionalidad: 'Italiana',
    fechaNacimiento: '10/05/1985',
    fechaValidez: '25/08/2029',
    docNumber: 'ARR-4456-0510-U'
  },
  {
    id: 'bt_7',
    nombre: 'LUCÍA BEATRIZ',
    apellidos: 'DÍAZ RAMÍREZ',
    direccion: 'Calle Serrano 55, 28006 Madrid, España',
    nacionalidad: 'Española',
    fechaNacimiento: '14/03/1988',
    fechaValidez: '19/01/2031',
    docNumber: 'ARR-7621-0314-T'
  },
  {
    id: 'bt_8',
    nombre: 'PABLO CÉSAR',
    apellidos: 'CASTRO VEGA',
    direccion: 'Rambla de Cataluña 120, 08008 Barcelona, España',
    nacionalidad: 'Española',
    fechaNacimiento: '03/12/1993',
    fechaValidez: '30/07/2027',
    docNumber: 'ARR-2189-1203-S'
  },
  {
    id: 'bt_9',
    nombre: 'CARMEN ROSA',
    apellidos: 'MORALES JIMÉNEZ',
    direccion: 'Calle Alcalá 320, 28027 Madrid, España',
    nacionalidad: 'Española',
    fechaNacimiento: '27/02/1979',
    fechaValidez: '15/09/2027',
    docNumber: 'ARR-6558-0227-R'
  },
  {
    id: 'bt_10',
    nombre: 'LAURA MARTA',
    apellidos: 'VÁZQUEZ HERRERA',
    direccion: 'Avenida Diagonal 640, 08017 Barcelona, España',
    nacionalidad: 'Española',
    fechaNacimiento: '16/06/1989',
    fechaValidez: '08/12/2028',
    docNumber: 'ARR-3901-0616-Q'
  }
]

const W = 850
const H = 540

const outputDir = path.join(__dirname, '..', 'public', 'attachments', 'cases')
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true })
}

// Also copy to ES folder for Spanish localization
const outputDirEs = path.join(__dirname, '..', 'public', 'attachments', 'cases', 'es')
if (!fs.existsSync(outputDirEs)) {
  fs.mkdirSync(outputDirEs, { recursive: true })
}

// Also copy to EN folder for English localization
const outputDirEn = path.join(__dirname, '..', 'public', 'attachments', 'cases', 'en')
if (!fs.existsSync(outputDirEn)) {
  fs.mkdirSync(outputDirEn, { recursive: true })
}

identities.forEach(person => {
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  // Background — light cream/warm white card
  ctx.fillStyle = '#F8F4EB'
  roundRect(ctx, 0, 0, W, H, 20)
  ctx.fill()

  // Outer border — warm gold
  ctx.strokeStyle = '#b8860b'
  ctx.lineWidth = 4
  roundRect(ctx, 6, 6, W - 12, H - 12, 16)
  ctx.stroke()

  // Inner thin border
  ctx.strokeStyle = '#c9a84c'
  ctx.lineWidth = 1
  roundRect(ctx, 14, 14, W - 28, H - 28, 12)
  ctx.stroke()

  // Header
  ctx.fillStyle = '#1e293b'
  ctx.font = 'bold 14px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText('ARSTOTZKA REPUBLIC', W / 2, 48)

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 22px "Arial"'
  ctx.fillText('NATIONAL IDENTITY DOCUMENT', W / 2, 82)

  // Gold separator under title
  ctx.strokeStyle = '#b8860b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(W / 2 - 200, 95)
  ctx.lineTo(W / 2 + 200, 95)
  ctx.stroke()

  // Photo placeholder (left side) — bigger, lighter
  const photoX = 60
  const photoY = 115
  const photoW = 180
  const photoH = 220

  ctx.fillStyle = '#e2e8f0'
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2
  roundRect(ctx, photoX, photoY, photoW, photoH, 8)
  ctx.fill()
  ctx.stroke()

  // Silhouette in photo area
  ctx.fillStyle = '#94a3b8'
  ctx.beginPath()
  ctx.arc(photoX + photoW / 2, photoY + 70, 45, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(photoX + photoW / 2, photoY + 180, 70, 60, 0, Math.PI, 0)
  ctx.fill()

  // Label text on photo
  ctx.fillStyle = '#64748b'
  ctx.font = '11px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText('PHOTO', photoX + photoW / 2, photoY + photoH - 16)

  // Data fields (right side) — bigger fonts, more spacing
  const fieldX = 280
  let fieldY = 125
  const labelColor = '#1e3a5f'
  const valueColor = '#0f172a'

  const fields = [
    { label: 'NAME / NOMBRE', value: person.nombre },
    { label: 'SURNAMES / APELLIDOS', value: person.apellidos },
    { label: 'BIRTH DATE / FECHA DE NACIMIENTO', value: person.fechaNacimiento },
    { label: 'NATIONALITY / NACIONALIDAD', value: person.nacionalidad },
    { label: 'ADDRESS / DOMICILIO', value: person.direccion },
    { label: 'VALIDITY / VALIDEZ', value: person.fechaValidez }
  ]

  fields.forEach(f => {
    ctx.fillStyle = labelColor
    ctx.font = 'bold 12px "Arial"'
    ctx.textAlign = 'left'
    ctx.fillText(f.label, fieldX, fieldY)

    ctx.fillStyle = valueColor
    ctx.font = 'bold 17px "Arial"'
    ctx.fillText(f.value, fieldX, fieldY + 20)

    // Subtle separator line
    ctx.strokeStyle = 'rgba(184, 134, 11, 0.2)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(fieldX, fieldY + 31)
    ctx.lineTo(W - 55, fieldY + 31)
    ctx.stroke()

    fieldY += 52
  })

  // Document number at bottom
  ctx.fillStyle = '#b8860b'
  ctx.font = 'bold 14px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText(`N.º ${person.docNumber}`, W / 2, H - 70)

  // Barcode placeholder
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1
  const barcodeX = W / 2 - 150
  const barcodeY = H - 55
  const barcodeW = 300
  ctx.beginPath()
  ctx.moveTo(barcodeX, barcodeY)
  ctx.lineTo(barcodeX + barcodeW, barcodeY)
  ctx.stroke()
  // Fake barcode lines
  for (let i = 0; i < 60; i++) {
    const bx = barcodeX + i * 5
    const bh = 8 + Math.floor(Math.random() * 22)
    ctx.fillStyle = i % 3 === 0 ? '#F8F4EB' : '#475569'
    ctx.fillRect(bx, barcodeY, 3, bh)
  }

  // Ministry footer
  ctx.fillStyle = '#64748b'
  ctx.font = '10px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText('INTERIOR MINISTRY · ARSTOTZKA REPUBLIC', W / 2, H - 18)

  // Save
  const fileName = `${person.id}_dni.png`
  const buffer = canvas.toBuffer('image/png')
  fs.writeFileSync(path.join(outputDir, fileName), buffer)
  fs.writeFileSync(path.join(outputDirEs, fileName), buffer)
  fs.writeFileSync(path.join(outputDirEn, fileName), buffer)

  console.log(`Generated: ${fileName}`)
})

console.log(`\nAll ${identities.length} identity cards generated in:`)
console.log(`  ${outputDir}`)
console.log(`  ${outputDirEs}`)
console.log(`  ${outputDirEn}`)

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}
