const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const dossierSeed = require('./seed_data/dossiers.json')

async function main() {
  console.log('Seeding experiment content...')

  await prisma.nasaTlxSubmission.deleteMany({})
  await prisma.taskSession.deleteMany({})
  await prisma.dossierCaseResponse.deleteMany({})
  await prisma.dossierCase.deleteMany({})
  await prisma.dossier.deleteMany({})

  for (const dossierData of dossierSeed) {
    const dossier = await prisma.dossier.create({
      data: {
        name: dossierData.name,
        displayName: dossierData.displayName || null,
        description: dossierData.description,
        rules: JSON.stringify(dossierData.rules),
        orderIndex: dossierData.orderIndex,
        timeLimit: 180
      }
    })

    for (let i = 0; i < dossierData.cases.length; i++) {
      const caseData = dossierData.cases[i]
      const dossierCase = await prisma.dossierCase.create({
        data: {
          dossierId: dossier.id,
          orderIndex: i + 1,
          caseNumber: caseData.caseNumber,
          visibleData: JSON.stringify(caseData.visibleData),
          correctDecision: caseData.correctDecision,
          failedRule: Array.isArray(caseData.failedRules)
            ? (caseData.failedRules.length > 0 ? caseData.failedRules.join(', ') : null)
            : caseData.failedRule ?? null,
          breachTypes: caseData.breachTypes ? JSON.stringify(caseData.breachTypes) : null
        }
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
