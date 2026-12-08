const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const dossierSeed = require('./seed_data/dossiers.json')
const { storedDossier, storedCase } = require('../../src/lib/stored-material')

async function main() {
  console.log('Seeding experiment content...')

  await prisma.nasaTlxSubmission.deleteMany({})
  await prisma.taskSession.deleteMany({})
  await prisma.dossierCaseResponse.deleteMany({})
  await prisma.dossierCase.deleteMany({})
  await prisma.dossier.deleteMany({})

  for (const dossierData of dossierSeed) {
    const dossier = await prisma.dossier.create({ data: storedDossier(dossierData) })

    for (let i = 0; i < dossierData.cases.length; i++) {
      const caseData = dossierData.cases[i]
      const dossierCase = await prisma.dossierCase.create({
        data: { dossierId: dossier.id, ...storedCase(caseData, i) }
      })

      const attachments = Array.isArray(caseData.attachments) ? caseData.attachments : []
      for (const att of attachments) {
        await prisma.attachment.create({
          data: {
            caseId: dossierCase.id,
            label: att.label,
            fileName: att.fileName,
            filePath: att.filePath,
            fileType: att.fileType
          }
        })
      }
    }
  }

  console.log('Seeding finished.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
