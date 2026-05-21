const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  const user = await prisma.user.findUnique({
    where: { username: 'participant-006' },
    include: { baselineQuestionnaire: true }
  })

  if (!user) {
    console.error('User participant-006 not found')
    process.exit(1)
  }

  console.log('User:', { id: user.id, username: user.username, experimentFinishedAt: user.experimentFinishedAt, experimentTotalTimeMs: user.experimentTotalTimeMs })

  const sessions = await prisma.taskSession.findMany({
    where: { userId: user.id }
  })
  const completed = sessions.filter(s => s.status === 'COMPLETED')
  console.log('Sessions:', sessions.length, 'total,', completed.length, 'completed')

  const tlxCount = await prisma.nasaTlxSubmission.count({
    where: { userId: user.id, taskType: 'DOSSIER' }
  })
  console.log('NASA-TLX submissions:', tlxCount)

  const allDossiers = await prisma.dossier.findMany()
  const dossiers = allDossiers.filter(d => d.name !== 'B_T_Identities')
  console.log('Dossiers expected:', dossiers.length)

  let totalTimeMs = 0
  if (user.baselineQuestionnaire) {
    totalTimeMs = Date.now() - user.baselineQuestionnaire.createdAt.getTime()
  } else {
    totalTimeMs = sessions.reduce((sum, s) => sum + (s.elapsedTime || 0), 0) * 1000
  }

  console.log('Computed total time:', totalTimeMs, 'ms (', Math.floor(totalTimeMs / 60000), 'minutes)')

  if (user.experimentFinishedAt && user.experimentTotalTimeMs && user.experimentTotalTimeMs > 0) {
    console.log('Experiment already marked as finished with valid time. Nothing to do.')
    process.exit(0)
  }

  const updateData = {}
  if (!user.experimentFinishedAt) updateData.experimentFinishedAt = new Date()
  if (!user.experimentTotalTimeMs || user.experimentTotalTimeMs === 0) updateData.experimentTotalTimeMs = totalTimeMs

  console.log('Updating:', updateData)

  await prisma.user.update({
    where: { id: user.id },
    data: updateData
  })

  console.log('Fixed:', Object.keys(updateData).join(', '))
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
