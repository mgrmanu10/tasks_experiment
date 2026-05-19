const { createCanvas, Image } = require('canvas')
const fs = require('fs')
const path = require('path')

const identities = [
  { id: 'bt_1',  nombre: 'KENJI TANAKA',       apellidos: 'SATO',              direccion: '1-5-2 Shibuya, Shibuya-ku, Tokyo 150-0002, Japan', nacionalidad: 'Japanese/Japonés',   fechaNacimiento: '14/03/1987', fechaValidez: '15/09/2028', motivoEstancia: 'Tourism/Turismo',     tiempoEstancia: '1 month/1 mes',  docNumber: 'ARR-8742-0314-X' },
  { id: 'bt_2',  nombre: 'CARLOS ALFREDO',      apellidos: 'RUIZ MORENO',       direccion: 'Av. Paseo de la Reforma 222, Cuauhtémoc, México', nacionalidad: 'Mexican/Mexicano',    fechaNacimiento: '22/07/1992', fechaValidez: '03/11/2029', motivoEstancia: 'Work/Trabajo',        tiempoEstancia: '6 months/6 meses', docNumber: 'ARR-3310-0722-Y' },
  { id: 'bt_3',  nombre: 'ELENA MARTA',         apellidos: 'MARTÍNEZ PÉREZ',    direccion: 'Calle Gran Vía 78, 28015 Madrid, España', nacionalidad: 'Spanish/Español',    fechaNacimiento: '05/01/1995', fechaValidez: '20/04/2027', motivoEstancia: 'Family Visit/Visita Familiar', tiempoEstancia: '3 days/3 días',  docNumber: 'ARR-5690-0105-Z' },
  { id: 'bt_4',  nombre: 'PIERRE LOUIS',        apellidos: 'DUBOIS',            direccion: '48 Rue du Faubourg, 75008 Paris, France', nacionalidad: 'French/Francés',     fechaNacimiento: '30/11/1983', fechaValidez: '12/06/2030', motivoEstancia: 'Tourism/Turismo',     tiempoEstancia: '6 months/6 meses', docNumber: 'ARR-1288-1130-W' },
  { id: 'bt_5',  nombre: 'KLAUS DIETER',        apellidos: 'WAGNER',            direccion: 'Unter den Linden 77, 10117 Berlin, Germany', nacionalidad: 'German/Alemán',     fechaNacimiento: '18/09/1990', fechaValidez: '07/03/2026', motivoEstancia: 'Work/Trabajo',        tiempoEstancia: '1 month/1 mes',  docNumber: 'ARR-9034-0918-V' },
  { id: 'bt_6',  nombre: 'MARCO ALESSIO',       apellidos: 'ROSSI BIANCHI',     direccion: 'Via del Corso 320, 00186 Roma, Italia', nacionalidad: 'Italian/Italiano',    fechaNacimiento: '10/05/1985', fechaValidez: '25/08/2029', motivoEstancia: 'Family Visit/Visita Familiar', tiempoEstancia: '6 months/6 meses', docNumber: 'ARR-4456-0510-U' },
  { id: 'bt_7',  nombre: 'JOÃO PEDRO',          apellidos: 'SILVA SANTOS',      direccion: 'Av. Paulista 15, Bela Vista, 013 São Paulo, Brasil', nacionalidad: 'Brazilian/Brasileño',  fechaNacimiento: '14/03/1988', fechaValidez: '19/01/2031', motivoEstancia: 'Tourism/Turismo',     tiempoEstancia: '3 days/3 días',   docNumber: 'ARR-7621-0314-T' },
  { id: 'bt_8',  nombre: 'YOUSSEF AMINE',       apellidos: 'BENALI',            direccion: '2 Mohamed V, 20000 Casablanca, Morocco', nacionalidad: 'Moroccan/Marroquí',   fechaNacimiento: '03/12/1993', fechaValidez: '30/07/2027', motivoEstancia: 'Work/Trabajo',        tiempoEstancia: '1 month/ 1 mes',  docNumber: 'ARR-2189-1203-S' },
  { id: 'bt_9',  nombre: 'EMILY ROSE',          apellidos: 'JOHNSON',           direccion: '250 Front Street West, Toronto, Canada', nacionalidad: 'Canadian/Canadiense',   fechaNacimiento: '27/02/1979', fechaValidez: '15/09/2027', motivoEstancia: 'Work/Trabajo',        tiempoEstancia: '3 days/3 días',   docNumber: 'ARR-6558-0227-R' },
  { id: 'bt_10', nombre: 'LAURA MARTA',         apellidos: 'VÁZQUEZ HERRERA',   direccion: 'Av. Corrientes 16, Buenos Aires, Argentina', nacionalidad: 'Argentinian/Argentino', fechaNacimiento: '16/06/1989', fechaValidez: '08/12/2028', motivoEstancia: 'Family Visit/Visita Familiar', tiempoEstancia: '6 months/6 meses', docNumber: 'ARR-3901-0616-Q' }
]

const W = 950
const H = 780

const outputDir = path.join(__dirname, '..', 'public', 'attachments', 'cases')
const outputDirEs = path.join(outputDir, 'es')
const outputDirEn = path.join(outputDir, 'en');
[outputDir, outputDirEs, outputDirEn].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true })
})

// Load Arstotzka logo
let logo = null
try {
  const logoPath = path.join(__dirname, '..', 'src', 'assets', 'logo.png')
  const logoBuf = fs.readFileSync(logoPath)
  logo = new Image()
  logo.src = logoBuf
  console.log('Logo loaded:', logo.width, 'x', logo.height)
} catch (e) { console.warn('Could not load logo, continuing without it:', e.message) }

identities.forEach(person => {
    const canvas = createCanvas(W, H)
    const ctx = canvas.getContext('2d')

    // Background
    ctx.fillStyle = '#F8F4EB'
    roundRect(ctx, 0, 0, W, H, 24)
    ctx.fill()

    // Outer border
    ctx.strokeStyle = '#b8860b'
    ctx.lineWidth = 5
    roundRect(ctx, 8, 8, W - 16, H - 16, 20)
    ctx.stroke()

    // Inner border
    ctx.strokeStyle = '#c9a84c'
    ctx.lineWidth = 1.5
    roundRect(ctx, 18, 18, W - 36, H - 36, 16)
    ctx.stroke()

    // Arstotzka logo (top left)
    if (logo) {
      const logoW = 65
      const logoH = (logo.height / logo.width) * logoW
      ctx.drawImage(logo, 45, 20, logoW, logoH)
    }

    // Header
    ctx.fillStyle = '#1e293b'
    ctx.font = 'bold 16px "Arial"'
    ctx.textAlign = 'center'
    ctx.fillText('ARSTOTZKA REPUBLIC', W / 2, 52)

    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 28px "Arial"'
    ctx.fillText('VISA IDENTITY DOCUMENT', W / 2, 96)

    ctx.strokeStyle = '#b8860b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(W / 2 - 220, 110)
    ctx.lineTo(W / 2 + 220, 110)
    ctx.stroke()

    // Photo
    const px = 55, py = 135, pw = 190, ph = 230
    ctx.fillStyle = '#e2e8f0'
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2
    roundRect(ctx, px, py, pw, ph, 10)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#94a3b8'
    ctx.beginPath(); ctx.arc(px + pw/2, py + 70, 48, 0, Math.PI*2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(px + pw/2, py + 180, 75, 62, 0, Math.PI, 0); ctx.fill()
    ctx.fillStyle = '#64748b'
    ctx.font = '12px "Arial"'
    ctx.textAlign = 'center'
    ctx.fillText('PHOTO', px + pw/2, py + ph - 18)

    // Fields
    const fx = 290
    let fy = 142
    const rowH = 55

    const fields = [
      { label: 'NAME / NOMBRE',            value: `${person.nombre} ${person.apellidos}` },
      { label: 'BIRTH DATE / FECHA NAC.',  value: person.fechaNacimiento },
      { label: 'NATIONALITY / NACIONALIDAD', value: person.nacionalidad },
      { label: 'ADDRESS / DOMICILIO',      value: person.direccion },
      { label: 'DOC. VALIDITY / VALIDEZ',  value: person.fechaValidez },
      { label: 'REASON FOR STAY / MOTIVO', value: person.motivoEstancia },
      { label: 'LENGTH OF STAY / DURACIÓN', value: person.tiempoEstancia }
    ]

    fields.forEach(f => {
      ctx.fillStyle = '#1e3a5f'
      ctx.font = 'bold 13px "Arial"'
      ctx.textAlign = 'left'
      ctx.fillText(f.label, fx, fy)
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 26px "Arial"'
      ctx.fillText(f.value, fx, fy + 22)
      ctx.strokeStyle = 'rgba(184,134,11,0.2)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(fx, fy + 34)
      ctx.lineTo(W - 50, fy + 34)
      ctx.stroke()
      fy += rowH
    })

    // Visa number — prominent box
    const vnY = H - 180
    ctx.fillStyle = '#1e293b'
    roundRect(ctx, W/2 - 280, vnY, 560, 72, 12)
    ctx.fill()
    ctx.strokeStyle = '#b8860b'
    ctx.lineWidth = 3
    roundRect(ctx, W/2 - 280, vnY, 560, 72, 12)
    ctx.stroke()

    ctx.fillStyle = '#c9a84c'
    ctx.font = 'bold 14px "Arial"'
    ctx.textAlign = 'center'
    ctx.fillText('REFERENCE VISA NUMBER / NÚMERO DE REFERENCIA DEL VISADO', W/2, vnY + 24)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 32px "Arial"'
    ctx.fillText(person.docNumber, W/2, vnY + 60)

    // Barcode
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1
    const bx = W/2 - 160, by = H - 90
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 320, by); ctx.stroke()
    for (let i = 0; i < 64; i++) {
      const x = bx + i * 5
      ctx.fillStyle = i % 3 === 0 ? '#F8F4EB' : '#475569'
      ctx.fillRect(x, by, 3, 8 + Math.floor(Math.random() * 24))
    }

    // Footer
    ctx.fillStyle = '#64748b'
    ctx.font = '11px "Arial"'
    ctx.textAlign = 'center'
    ctx.fillText('INTERIOR MINISTRY · ARSTOTZKA REPUBLIC', W/2, H - 22)

    const fileName = `${person.id}_dni.png`
    const buffer = canvas.toBuffer('image/png')
    fs.writeFileSync(path.join(outputDir, fileName), buffer)
    fs.writeFileSync(path.join(outputDirEs, fileName), buffer)
    fs.writeFileSync(path.join(outputDirEn, fileName), buffer)
    console.log(`Generated: ${fileName}`)
  })

  console.log(`\nAll ${identities.length} cards generated.`)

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
