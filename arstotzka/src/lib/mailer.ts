import nodemailer from 'nodemailer'

const getTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

export const sendResultsEmail = async (
  to: string,
  participantId: string,
  dossierName: string,
  csvContent: string
) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('⚠️ SMTP not configured. Check your .env file to enable email sending.')
    return false
  }

  try {
    const transporter = getTransporter()
    
    await transporter.sendMail({
      from: `"Administrative Decision Office - University of Arstotzka" <${process.env.SMTP_USER}>`,
      to,
      subject: `Cognitive Load Results: ${participantId} - ${dossierName}`,
      text: `Hello,\n\nAttached are the results for participant ${participantId} after completing ${dossierName}.\n\n- Manu Garcia-Romero sends you a kind greeting!`,
      attachments: [
        {
          filename: `${participantId}_${dossierName.replace(/\s+/g, '_')}_results.csv`,
          content: csvContent,
        }
      ]
    })
    
    return true
  } catch (error) {
    console.error('❌ Failed to send email:', error)
    return false
  }
}

export const sendFullExperimentEmail = async (
  to: string,
  participantId: string,
  participantNumber: string,
  csvContent: string,
  csvFileName: string,
  pdfBuffer: Buffer | null,
  pdfFileName: string,
  zipBuffer?: Buffer | null,
  zipFileName?: string
) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('⚠️ SMTP not configured. Check your .env file to enable email sending.')
    return false
  }

  try {
    const transporter = getTransporter()

    const attachments: { filename: string; content: string | Buffer }[] = [
      { filename: csvFileName, content: csvContent }
    ]
    if (pdfBuffer) {
      attachments.push({ filename: pdfFileName, content: pdfBuffer })
    }
    if (zipBuffer && zipFileName) {
      attachments.push({ filename: zipFileName, content: zipBuffer })
    }

    await transporter.sendMail({
      from: `"Administrative Decision Office - University of Arstotzka" <${process.env.SMTP_USER}>`,
      to,
      subject: `Full Experiment Results: ${participantNumber} (${participantId})`,
      text: `Hello,\n\nAttached are the complete results for participant ${participantNumber} (${participantId}), including baseline questionnaire, dossiers, NASA-TLX, mental-effort ratings, and the end questionnaire.\n\n- Manu Garcia-Romero sends you a kind greeting!`,
      attachments
    })

    return true
  } catch (error) {
    console.error('❌ Failed to send full experiment email:', error)
    return false
  }
}
