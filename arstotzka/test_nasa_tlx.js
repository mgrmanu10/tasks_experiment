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
  
  console.log('Testing NASA-TLX submission for dossier 4...');
  
  // Get dossier 4
  const dossier4 = await prisma.dossier.findFirst({
    where: { orderIndex: 4 }
  });
  
  if (!dossier4) {
    console.log('Dossier 4 not found');
    return;
  }
  
  console.log('Dossier 4:', dossier4.name, '- ID:', dossier4.id);
  
  // Check if there's already a submission
  const existing = await prisma.nasaTlxSubmission.findUnique({
    where: {
      userId_taskType_taskId: {
        userId: user.id,
        taskType: 'DOSSIER',
        taskId: dossier4.id
      }
    }
  });
  
  console.log('Existing submission for dossier 4:', existing ? 'YES' : 'NO');
  
  if (!existing) {
    console.log('Attempting to create a test submission...');
    
    try {
      const submission = await prisma.nasaTlxSubmission.upsert({
        where: {
          userId_taskType_taskId: {
            userId: user.id,
            taskType: 'DOSSIER',
            taskId: dossier4.id
          }
        },
        update: {
          mentalDemand: 50,
          physicalDemand: 50,
          temporalDemand: 50,
          performance: 50,
          effort: 50,
          frustration: 50,
          mentalWeight: 3,
          physicalWeight: 2,
          temporalWeight: 3,
          performanceWeight: 2,
          effortWeight: 3,
          frustrationWeight: 2,
          overallWorkloadScore: 50
        },
        create: {
          userId: user.id,
          dossierId: dossier4.id,
          taskType: 'DOSSIER',
          taskId: dossier4.id,
          mentalDemand: 50,
          physicalDemand: 50,
          temporalDemand: 50,
          performance: 50,
          effort: 50,
          frustration: 50,
          mentalWeight: 3,
          physicalWeight: 2,
          temporalWeight: 3,
          performanceWeight: 2,
          effortWeight: 3,
          frustrationWeight: 2,
          overallWorkloadScore: 50
        }
      });
      
      console.log('Test submission created successfully!');
      console.log('Submission ID:', submission.id);
      
      // Now delete it to not affect real data
      await prisma.nasaTlxSubmission.delete({
        where: { id: submission.id }
      });
      console.log('Test submission deleted.');
      
    } catch (error) {
      console.error('Error creating test submission:', error.message);
      console.error('Full error:', error);
    }
  }
}

main()
  .catch(console.error)
  .finally(async () => { 
    try {
      await prisma['$disconnect'](); 
    } catch(e) {} 
  });
