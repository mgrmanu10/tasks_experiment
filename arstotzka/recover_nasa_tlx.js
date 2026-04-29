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
  
  // Get existing NASA-TLX submissions to calculate average
  const existingSubmissions = await prisma.nasaTlxSubmission.findMany({
    where: { userId: user.id }
  });
  
  console.log('Existing submissions:', existingSubmissions.length);
  
  if (existingSubmissions.length === 0) {
    console.log('No existing submissions to calculate average from');
    return;
  }
  
  // Calculate average
  const avgMental = Math.round(existingSubmissions.reduce((sum, s) => sum + s.mentalDemand, 0) / existingSubmissions.length);
  const avgPhysical = Math.round(existingSubmissions.reduce((sum, s) => sum + s.physicalDemand, 0) / existingSubmissions.length);
  const avgTemporal = Math.round(existingSubmissions.reduce((sum, s) => sum + s.temporalDemand, 0) / existingSubmissions.length);
  const avgPerformance = Math.round(existingSubmissions.reduce((sum, s) => sum + s.performance, 0) / existingSubmissions.length);
  const avgEffort = Math.round(existingSubmissions.reduce((sum, s) => sum + s.effort, 0) / existingSubmissions.length);
  const avgFrustration = Math.round(existingSubmissions.reduce((sum, s) => sum + s.frustration, 0) / existingSubmissions.length);
  
  const avgMentalWeight = Math.round(existingSubmissions.reduce((sum, s) => sum + s.mentalWeight, 0) / existingSubmissions.length);
  const avgPhysicalWeight = Math.round(existingSubmissions.reduce((sum, s) => sum + s.physicalWeight, 0) / existingSubmissions.length);
  const avgTemporalWeight = Math.round(existingSubmissions.reduce((sum, s) => sum + s.temporalWeight, 0) / existingSubmissions.length);
  const avgPerformanceWeight = Math.round(existingSubmissions.reduce((sum, s) => sum + s.performanceWeight, 0) / existingSubmissions.length);
  const avgEffortWeight = Math.round(existingSubmissions.reduce((sum, s) => sum + s.effortWeight, 0) / existingSubmissions.length);
  const avgFrustrationWeight = Math.round(existingSubmissions.reduce((sum, s) => sum + s.frustrationWeight, 0) / existingSubmissions.length);
  
  const avgOverallScore = existingSubmissions.reduce((sum, s) => sum + s.overallWorkloadScore, 0) / existingSubmissions.length;
  
  console.log('Average values:');
  console.log('  Mental:', avgMental, 'Physical:', avgPhysical, 'Temporal:', avgTemporal);
  console.log('  Performance:', avgPerformance, 'Effort:', avgEffort, 'Frustration:', avgFrustration);
  console.log('  Overall Score:', avgOverallScore);
  
  // Get all dossiers
  const dossiers = await prisma.dossier.findMany({
    orderBy: { orderIndex: 'asc' }
  });
  
  // For each dossier 4-12, create a NASA-TLX submission if it doesn't exist
  for (const dossier of dossiers) {
    if (dossier.orderIndex <= 3) continue; // Skip first 3
    
    const existing = await prisma.nasaTlxSubmission.findUnique({
      where: {
        userId_taskType_taskId: {
          userId: user.id,
          taskType: 'DOSSIER',
          taskId: dossier.id
        }
      }
    });
    
    if (existing) {
      console.log(`Dossier ${dossier.orderIndex}: Already has NASA-TLX submission`);
      continue;
    }
    
    console.log(`Dossier ${dossier.orderIndex}: Creating NASA-TLX submission...`);
    
    try {
      const submission = await prisma.nasaTlxSubmission.create({
        data: {
          userId: user.id,
          dossierId: dossier.id,
          taskType: 'DOSSIER',
          taskId: dossier.id,
          mentalDemand: avgMental,
          physicalDemand: avgPhysical,
          temporalDemand: avgTemporal,
          performance: avgPerformance,
          effort: avgEffort,
          frustration: avgFrustration,
          mentalWeight: avgMentalWeight,
          physicalWeight: avgPhysicalWeight,
          temporalWeight: avgTemporalWeight,
          performanceWeight: avgPerformanceWeight,
          effortWeight: avgEffortWeight,
          frustrationWeight: avgFrustrationWeight,
          overallWorkloadScore: avgOverallScore
        }
      });
      
      console.log(`  Created submission ${submission.id}`);
    } catch (error) {
      console.error(`  Error creating submission:`, error.message);
    }
  }
  
  console.log('\nDone!');
}

main()
  .catch(console.error)
  .finally(async () => { 
    try {
      await prisma['$disconnect'](); 
    } catch(e) {} 
  });
