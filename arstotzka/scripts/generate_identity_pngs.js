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

const W = 700
const H = 420

const outputDir = path.join(__dirname, '..', 'public', 'attachments', 'cases')
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true })
}

// Also copy to ES folder for Spanish localization
const outputDirEs = path.join(__dirname, '..', 'public', 'attachments', 'cases', 'es')
if (!fs.existsSync(outputDirEs)) {
  fs.mkdirSync(outputDirEs, { recursive: true })
}

identities.forEach(person => {
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')

  // Background — navy blue gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H)
  bgGrad.addColorStop(0, '#0d1b3e')
  bgGrad.addColorStop(0.5, '#1a2a6c')
  bgGrad.addColorStop(1, '#0d1b3e')
  ctx.fillStyle = bgGrad
  roundRect(ctx, 0, 0, W, H, 20)
  ctx.fill()

  // Inner white border
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 2
  roundRect(ctx, 8, 8, W - 16, H - 16, 16)
  ctx.stroke()

  // Header
  ctx.fillStyle = '#c9a84c'
  ctx.font = '11px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText('REPÚBLICA DE ARSTOTZKA', W / 2, 45)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 18px "Arial"'
  ctx.fillText('DOCUMENTO NACIONAL DE IDENTIDAD', W / 2, 72)

  ctx.strokeStyle = '#c9a84c'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(W / 2 - 160, 80)
  ctx.lineTo(W / 2 + 160, 80)
  ctx.stroke()

  // Photo placeholder (left side)
  const photoX = 55
  const photoY = 100
  const photoW = 140
  const photoH = 170

  ctx.fillStyle = '#1e3a5f'
  ctx.strokeStyle = '#c9a84c'
  ctx.lineWidth = 2
  roundRect(ctx, photoX, photoY, photoW, photoH, 8)
  ctx.fill()
  ctx.stroke()

  // Silhouette in photo area
  ctx.fillStyle = '#2a5080'
  ctx.beginPath()
  ctx.arc(photoX + photoW / 2, photoY + 55, 35, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(photoX + photoW / 2, photoY + 140, 55, 50, 0, Math.PI, 0)
  ctx.fill()

  // Label text on photo
  ctx.fillStyle = '#4a7599'
  ctx.font = '9px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText('FOTOGRAFÍA', photoX + photoW / 2, photoY + photoH - 12)

  // Data fields (right side)
  const fieldX = 230
  let fieldY = 105
  const labelColor = '#8fa4c4'
  const valueColor = '#ffffff'

  const fields = [
    { label: 'NOMBRE', value: person.nombre },
    { label: 'APELLIDOS', value: person.apellidos },
    { label: 'FECHA DE NACIMIENTO', value: person.fechaNacimiento },
    { label: 'NACIONALIDAD', value: person.nacionalidad },
    { label: 'DOMICILIO', value: person.direccion },
    { label: 'VALIDEZ', value: person.fechaValidez }
  ]

  fields.forEach(f => {
    ctx.fillStyle = labelColor
    ctx.font = 'bold 10px "Arial"'
    ctx.textAlign = 'left'
    ctx.fillText(f.label, fieldX, fieldY)

    ctx.fillStyle = valueColor
    ctx.font = '13px "Arial"'
    ctx.fillText(f.value, fieldX, fieldY + 16)

    // Subtle separator line
    ctx.strokeStyle = 'rgba(201, 168, 76, 0.2)'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.moveTo(fieldX, fieldY + 24)
    ctx.lineTo(W - 55, fieldY + 24)
    ctx.stroke()

    fieldY += 42
  })

  // Document number at bottom
  ctx.fillStyle = '#c9a84c'
  ctx.font = 'bold 11px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText(`N.º ${person.docNumber}`, W / 2, H - 60)

  // Barcode placeholder
  ctx.strokeStyle = '#c9a84c'
  ctx.lineWidth = 1
  const barcodeX = W / 2 - 120
  const barcodeY = H - 48
  const barcodeW = 240
  ctx.beginPath()
  ctx.moveTo(barcodeX, barcodeY)
  ctx.lineTo(barcodeX + barcodeW, barcodeY)
  ctx.stroke()
  // Fake barcode lines
  for (let i = 0; i < 50; i++) {
    const bx = barcodeX + i * 4.8
    const bh = 6 + Math.floor(Math.random() * 18)
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#c9a84c'
    ctx.fillRect(bx, barcodeY, 2.5, bh)
  }

  // Ministry footer
  ctx.fillStyle = '#8fa4c4'
  ctx.font = '8px "Arial"'
  ctx.textAlign = 'center'
  ctx.fillText('MINISTERIO DEL INTERIOR · REPÚBLICA DE ARSTOTZKA', W / 2, H - 16)

  // Save
  const fileName = `${person.id}_dni.png`
  const buffer = canvas.toBuffer('image/png')
  fs.writeFileSync(path.join(outputDir, fileName), buffer)
  fs.writeFileSync(path.join(outputDirEs, fileName), buffer)

  console.log(`Generated: ${fileName}`)
})

console.log(`\nAll ${identities.length} identity cards generated in:`)
console.log(`  ${outputDir}`)
console.log(`  ${outputDirEs}`)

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
