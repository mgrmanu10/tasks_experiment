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
  
  const sessions = await prisma.taskSession.findMany({
    where: { userId: user.id },
    orderBy: { dossier: { orderIndex: 'asc' } },
    include: { dossier: true }
  });
  
  console.log('Sessions for participant-001:');
  sessions.forEach(s => {
    console.log(`Dossier ${s.dossier.orderIndex} - ${s.dossier.name}`);
    console.log(`  Status: ${s.status}`);
    console.log(`  Session ID: ${s.id}`);
    console.log(`  Dossier ID: ${s.dossierId}`);
    console.log('');
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.disconnect());
