const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const dossierSeed = require('./seed_data/dossiers.json')
const reportSeed = require('./seed_data/reports.json')

async function main() {
  console.log('Seeding experiment content...')

  await prisma.reportCaseResponse.deleteMany({})
  await prisma.nasaTlxSubmission.deleteMany({})
  await prisma.session.deleteMany({})
  await prisma.caseDecision.deleteMany({})
  await prisma.reportCase.deleteMany({})
  await prisma.report.deleteMany({})
  await prisma.case.deleteMany({})
  await prisma.dossier.deleteMany({})

  for (const dossierData of dossierSeed) {
    const dossier = await prisma.dossier.create({
      data: {
        name: dossierData.name,
        description: dossierData.description,
        rules: JSON.stringify(dossierData.rules),
        orderIndex: dossierData.orderIndex,
        timeLimit: 180
      }
    })

    for (let i = 0; i < dossierData.cases.length; i++) {
      const caseData = dossierData.cases[i]
      await prisma.case.create({
        data: {
          dossierId: dossier.id,
          orderIndex: i + 1,
          caseNumber: caseData.caseNumber,
          visibleData: JSON.stringify(caseData.visibleData),
          correctDecision: caseData.correctDecision,
          failedRule: caseData.failedRule
        }
      })
    }
  }

  for (const reportData of reportSeed) {
    const report = await prisma.report.create({
      data: {
        name: reportData.name,
        description: reportData.description,
        orderIndex: reportData.orderIndex,
        timeLimit: 180,
        softwareName: reportData.softwareName
      }
    })

    for (let i = 0; i < reportData.cases.length; i++) {
      const caseData = reportData.cases[i]
      await prisma.reportCase.create({
        data: {
          reportId: report.id,
          orderIndex: i + 1,
          caseNumber: caseData.caseNumber,
          visibleData: JSON.stringify(caseData.visibleData)
        }
      })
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
