const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({
    where: { username: 'participant-001' }
  });
  
  if (!user) {
    console.log('User not found');
    return;
  }
  
  console.log('User:', user.username, '- ID:', user.id);
  
  const submissions = await prisma.nasaTlxSubmission.findMany({
    where: { userId: user.id },
    include: { dossier: true },
    orderBy: { createdAt: 'asc' }
  });
  
  console.log('\nNASA-TLX Submissions found:', submissions.length);
  console.log('\nDetails:');
  
  submissions.forEach((s, i) => {
    console.log(`\n[${i + 1}] Dossier: ${s.dossier?.name || 'N/A'} (ID: ${s.dossierId})`);
    console.log(`    TaskType: ${s.taskType}, TaskId: ${s.taskId}`);
    console.log(`    Overall Score: ${s.overallWorkloadScore}`);
    console.log(`    Created: ${s.createdAt}`);
  });
  
  // Also check all dossiers and their completion status
  console.log('\n\nAll Dossiers and their NASA-TLX status:');
  const dossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' }
  });
  
  for (const d of dossiers) {
    const submission = submissions.find(s => s.dossierId === d.id);
    const session = await prisma.taskSession.findFirst({
      where: { userId: user.id, dossierId: d.id }
    });
    console.log(`Dossier ${d.orderIndex}: ${d.name}`);
    console.log(`    Session Status: ${session?.status || 'N/A'}`);
    console.log(`    NASA-TLX: ${submission ? 'SAVED' : 'NOT SAVED'}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
