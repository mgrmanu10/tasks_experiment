/**
 * One-shot backfill: recomputes per-case correctness booleans for every existing
 * DossierCaseResponse using `evaluateCaseCorrectness`. Idempotent — safe to re-run.
 *
 * IMPORTANT: Run only when no participants are submitting decisions. This script
 * and `submitCaseDecision` both write the same correctness columns; running while
 * the experiment is live can race and overwrite a fresh runtime computation with
 * a stale value derived from the read snapshot.
 */
import { PrismaClient } from '@prisma/client'
import { evaluateCaseCorrectness } from '../../src/app/dashboard/verdict'

const prisma = new PrismaClient()

async function main() {
  const responses = await prisma.dossierCaseResponse.findMany({
    select: {
      id: true,
      decision: true,
      breachedRules: { select: { ruleId: true } },
      case: { select: { correctDecision: true, failedRule: true } }
    }
  })

  console.log(`Backfilling correctness for ${responses.length} responses...`)

  let updated = 0
  let skipped = 0
  for (const r of responses) {
    if (r.decision !== 'APPROVE' && r.decision !== 'REJECT') {
      console.warn(`Skipping response ${r.id}: unexpected decision "${r.decision}"`)
      skipped++
      continue
    }
    const userDecision = r.decision
    if (r.case.correctDecision !== 'APPROVE' && r.case.correctDecision !== 'REJECT') {
      console.warn(`Skipping response ${r.id}: invalid correctDecision "${r.case.correctDecision}"`)
      skipped++
      continue
    }
    const correctness = evaluateCaseCorrectness({
      userDecision,
      userBreachedRuleIds: r.breachedRules.map(b => b.ruleId),
      correctDecision: r.case.correctDecision,
      failedRule: r.case.failedRule
    })

    await prisma.dossierCaseResponse.update({
      where: { id: r.id },
      data: {
        decisionCorrect: correctness.decisionCorrect,
        rulesCorrect: correctness.rulesCorrect,
        isCorrect: correctness.isCorrect
      }
    })
    updated++
  }

  console.log(`Done. Updated ${updated} rows. Skipped ${skipped}.`)
}

main()
  .catch(err => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
