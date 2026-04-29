const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const dossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' }
  });
  
  console.log('All Dossiers:');
  dossiers.forEach(d => {
    console.log(`Order ${d.orderIndex}: ${d.name}`);
    console.log(`  ID: ${d.id}`);
    console.log(`  ID length: ${d.id.length}`);
    console.log('');
  });
  
  // Check sessions for participant-001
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
  
  console.log('\nSessions with dossierId:');
  sessions.forEach(s => {
    console.log(`Dossier ${s.dossier.orderIndex}: ${s.dossier.name}`);
    console.log(`  Session dossierId: ${s.dossierId}`);
    console.log(`  Dossier id: ${s.dossier.id}`);
    console.log(`  Match: ${s.dossierId === s.dossier.id ? 'YES' : 'NO'}`);
    console.log('');
  });
}

main()
  .catch(console.error)
  .finally(async () => { 
    try {
      await prisma['$disconnect'](); 
    } catch(e) {} 
  });
