const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const MOCK_USERNAME = 'participant-mock';

const nasaTlxValues = [
  { mental: 70, physical: 20, temporal: 60, performance: 40, effort: 75, frustration: 30, mw: 5, pw: 1, tw: 3, perfW: 2, ew: 4, fw: 0 },
  { mental: 55, physical: 15, temporal: 45, performance: 35, effort: 60, frustration: 25, mw: 4, pw: 1, tw: 3, perfW: 3, ew: 3, fw: 1 },
  { mental: 80, physical: 10, temporal: 70, performance: 50, effort: 85, frustration: 40, mw: 5, pw: 0, tw: 4, perfW: 2, ew: 3, fw: 1 },
  { mental: 65, physical: 25, temporal: 55, performance: 30, effort: 70, frustration: 35, mw: 4, pw: 2, tw: 3, perfW: 2, ew: 3, fw: 1 },
  { mental: 45, physical: 30, temporal: 50, performance: 20, effort: 55, frustration: 20, mw: 3, pw: 2, tw: 4, perfW: 2, ew: 3, fw: 1 },
  { mental: 90, physical: 15, temporal: 80, performance: 55, effort: 90, frustration: 50, mw: 5, pw: 1, tw: 4, perfW: 1, ew: 3, fw: 1 },
  { mental: 60, physical: 20, temporal: 45, performance: 35, effort: 65, frustration: 30, mw: 4, pw: 2, tw: 3, perfW: 2, ew: 3, fw: 1 },
  { mental: 75, physical: 10, temporal: 65, performance: 45, effort: 80, frustration: 35, mw: 5, pw: 1, tw: 4, perfW: 2, ew: 2, fw: 1 },
  { mental: 50, physical: 25, temporal: 40, performance: 25, effort: 50, frustration: 20, mw: 3, pw: 2, tw: 3, perfW: 3, ew: 2, fw: 2 },
  { mental: 85, physical: 20, temporal: 75, performance: 50, effort: 85, frustration: 45, mw: 5, pw: 1, tw: 4, perfW: 1, ew: 3, fw: 1 },
  { mental: 40, physical: 35, temporal: 35, performance: 20, effort: 45, frustration: 15, mw: 2, pw: 3, tw: 3, perfW: 2, ew: 3, fw: 2 },
];

async function main() {
  console.log(`=== CREATING MOCK PARTICIPANT: ${MOCK_USERNAME} ===\n`);

  const dossiers = await prisma.dossier.findMany({ orderBy: { orderIndex: 'asc' } });
  console.log(`Found ${dossiers.length} dossiers`);

  if (dossiers.length === 0) {
    console.log('No dossiers in DB. Run seed first.');
    return;
  }

  let user = await prisma.user.findUnique({ where: { username: MOCK_USERNAME } });
  if (user) {
    console.log(`User ${MOCK_USERNAME} already exists (${user.id}). Cleaning old data...`);
    await prisma.dossierCaseResponse.deleteMany({ where: { userId: user.id } });
    await prisma.taskSession.deleteMany({ where: { userId: user.id } });
    await prisma.nasaTlxSubmission.deleteMany({ where: { userId: user.id } });
    await prisma.baselineQuestionnaire.deleteMany({ where: { userId: user.id } });
    await prisma.endQuestionnaire.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }

  // Create user
  user = await prisma.user.create({
    data: { username: MOCK_USERNAME }
  });
  console.log(`Created user: ${user.id}\n`);

  // Baseline questionnaire
  await prisma.baselineQuestionnaire.create({
    data: {
      userId: user.id,
      age: 28,
      gender: 'Male',
      study: 'Ph.D.',
      work: 'Full-time researcher',
      computerUse: 'Very frequently',
      dominantHand: 'Right',
      wearGlasses: 'No',
      drowsiness: 'Alert',
      hunger: 'Satisfied',
      timeSinceSmoke: 'Never',
      timeSinceCaffeine: '< 2 hours',
      timeSinceAlcohol: 'Never',
      timeSinceActivity: '> 4 hours',
      timeSinceStress: '> 4 hours',
      heartDisease: 'No',
      heartMedicine: 'No',
    }
  });
  console.log('Created baseline questionnaire');

  const lastDossier = dossiers[dossiers.length - 1];

  // For each dossier: create session + decisions (skip last dossier)
  for (const dossier of dossiers) {
    if (dossier.id === lastDossier.id) {
      const cases = await prisma.dossierCase.findMany({
        where: { dossierId: dossier.id },
        orderBy: { orderIndex: 'asc' }
      });

      const totalCases = cases.length;
      const timeSpentSoFar = Math.floor(Math.random() * 60) + 100;
      const remainingTime = Math.max(15, (dossier.timeLimit || 180) - timeSpentSoFar);

      let rulesCount = 0;
      try {
        const parsed = JSON.parse(dossier.rules || '[]');
        rulesCount = Array.isArray(parsed) ? parsed.length : 0;
      } catch {}

      await prisma.taskSession.create({
        data: {
          userId: user.id,
          taskType: 'DOSSIER',
          taskId: dossier.id,
          dossierId: dossier.id,
          currentCaseIndex: totalCases - 1,
          remainingTime: remainingTime,
          elapsedTime: timeSpentSoFar,
          status: 'IN_PROGRESS',
        }
      });
      console.log(`  Dossier ${dossier.orderIndex}: session IN_PROGRESS, ${totalCases - 1}/${totalCases} cases completed, 1 remaining`);

      const completedCases = cases.slice(0, totalCases - 1);
      for (const dossierCase of completedCases) {
        const decision = dossierCase.correctDecision;
        const isCorrect = Math.random() > 0.3;
        const actualDecision = isCorrect ? decision : (decision === 'APPROVE' ? 'REJECT' : 'APPROVE');
        const isActuallyCorrect = actualDecision === decision;

        await prisma.dossierCaseResponse.create({
          data: {
            userId: user.id,
            caseId: dossierCase.id,
            decision: actualDecision,
            verdictMode: actualDecision === 'APPROVE' ? 'NO_RULES_BREACHED' : 'ONE_OR_MORE_RULES_WERE_BREACHED',
            timeSpent: 8 + Math.floor(Math.random() * 25),
            likert_scale_case_10: Math.floor(Math.random() * 9) + 1, // mental effort, 1 to 9
            decisionCorrect: isActuallyCorrect,
            rulesCorrect: isActuallyCorrect,
            isCorrect: isActuallyCorrect,
            correctRulesCount: isActuallyCorrect ? rulesCount : 0,
            totalRulesCount: rulesCount,
            caseAccuracy: isActuallyCorrect ? 1.0 : 0.0,
            casePerformance: isActuallyCorrect ? Number((10 / (8 + Math.floor(Math.random() * 25))).toFixed(4)) : 0.0,
            interruptionFlag: false,
          }
        });
      }
      continue;
    }

    const cases = await prisma.dossierCase.findMany({
      where: { dossierId: dossier.id },
      orderBy: { orderIndex: 'asc' }
    });

    const totalCases = cases.length;
    await prisma.taskSession.create({
      data: {
        userId: user.id,
        taskType: 'DOSSIER',
        taskId: dossier.id,
        dossierId: dossier.id,
        currentCaseIndex: totalCases - 1,
        remainingTime: Math.floor(Math.random() * 60) + 10,
        elapsedTime: 120 + Math.floor(Math.random() * 60),
        status: 'COMPLETED',
      }
    });
    console.log(`  Dossier ${dossier.orderIndex}: session COMPLETED, ${totalCases} cases`);

    for (const dossierCase of cases) {
      const decision = dossierCase.correctDecision;
      const isCorrect = Math.random() > 0.3;
      const actualDecision = isCorrect ? decision : (decision === 'APPROVE' ? 'REJECT' : 'APPROVE');
      const isActuallyCorrect = actualDecision === decision;

      await prisma.dossierCaseResponse.create({
        data: {
          userId: user.id,
          caseId: dossierCase.id,
          decision: actualDecision,
          timeSpent: 8 + Math.floor(Math.random() * 25),
          likert_scale_case_10: Math.floor(Math.random() * 9) + 1, // mental effort, 1 to 9
          decisionCorrect: isActuallyCorrect && isCorrect,
          rulesCorrect: isActuallyCorrect,
          isCorrect: isActuallyCorrect,
        }
      });
    }
  }
  console.log('');

  // NASA-TLX for all dossiers EXCEPT the last one
  let tlxCreated = 0;
  for (let i = 0; i < dossiers.length; i++) {
    const d = dossiers[i];
    if (d.id === lastDossier.id) {
      console.log(`  Dossier ${d.orderIndex}: SKIPPED NASA-TLX (last dossier)`);
      continue;
    }
    const v = nasaTlxValues[i];
    if (!v) {
      console.log(`  Dossier ${d.orderIndex}: SKIPPED NASA-TLX (no value at index ${i})`);
      continue;
    }
    const ratings = { mental: v.mental, physical: v.physical, temporal: v.temporal, performance: v.performance, effort: v.effort, frustration: v.frustration };
    const weights = { mental: v.mw, physical: v.pw, temporal: v.tw, performance: v.perfW, effort: v.ew, frustration: v.fw };
    const weightSum = Object.values(weights).reduce((a, b) => a + b, 0);
    const overallScore = Object.keys(ratings).reduce((sum, k) => sum + ratings[k] * weights[k], 0) / weightSum;
    await prisma.nasaTlxSubmission.create({
      data: {
        userId: user.id,
        dossierId: d.id,
        taskType: 'DOSSIER',
        taskId: d.id,
        mentalDemand: v.mental,
        physicalDemand: v.physical,
        temporalDemand: v.temporal,
        performance: v.performance,
        effort: v.effort,
        frustration: v.frustration,
        mentalWeight: v.mw,
        physicalWeight: v.pw,
        temporalWeight: v.tw,
        performanceWeight: v.perfW,
        effortWeight: v.ew,
        frustrationWeight: v.fw,
        overallWorkloadScore: overallScore,
      }
    });
    tlxCreated++;
  }
  console.log(`Created ${tlxCreated}/${dossiers.length - 1} NASA-TLX submissions\n`);



  console.log('\n=== DONE ===');
  console.log(`Username: ${MOCK_USERNAME}`);
  console.log(`Total dossiers: ${dossiers.length}`);
  console.log(`Dossiers COMPLETED (with NASA-TLX): ${tlxCreated}`);
  console.log(`Last dossier IN_PROGRESS: ${lastDossier.orderIndex} (${lastDossier.name}) — 1 case remaining`);
  console.log('\nLogin with username "participant-mock" to test.');
}

main()
  .catch(console.error)
  .finally(async () => {
    try { await prisma['$disconnect'](); } catch(e) {}
  });