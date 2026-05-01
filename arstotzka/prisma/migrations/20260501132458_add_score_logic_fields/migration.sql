-- CreateTable
CREATE TABLE "DossierCaseRuleResponse" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "responseId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "userMark" TEXT NOT NULL,
    "correctMark" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "DossierCaseRuleResponse_responseId_fkey" FOREIGN KEY ("responseId") REFERENCES "DossierCaseResponse" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_DossierCaseResponse" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "verdictMode" TEXT,
    "timeSpent" INTEGER NOT NULL,
    "likert_scale_case_10" INTEGER,
    "interruptionFlag" BOOLEAN NOT NULL DEFAULT false,
    "decisionCorrect" BOOLEAN NOT NULL DEFAULT false,
    "rulesCorrect" BOOLEAN NOT NULL DEFAULT false,
    "isCorrect" BOOLEAN NOT NULL DEFAULT false,
    "correctRulesCount" INTEGER NOT NULL DEFAULT 0,
    "totalRulesCount" INTEGER NOT NULL DEFAULT 0,
    "caseAccuracy" REAL NOT NULL DEFAULT 0,
    "casePerformance" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DossierCaseResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DossierCaseResponse_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "DossierCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_DossierCaseResponse" ("caseId", "createdAt", "decision", "decisionCorrect", "id", "interruptionFlag", "isCorrect", "likert_scale_case_10", "rulesCorrect", "timeSpent", "userId", "verdictMode") SELECT "caseId", "createdAt", "decision", "decisionCorrect", "id", "interruptionFlag", "isCorrect", "likert_scale_case_10", "rulesCorrect", "timeSpent", "userId", "verdictMode" FROM "DossierCaseResponse";
DROP TABLE "DossierCaseResponse";
ALTER TABLE "new_DossierCaseResponse" RENAME TO "DossierCaseResponse";
CREATE UNIQUE INDEX "DossierCaseResponse_userId_caseId_key" ON "DossierCaseResponse"("userId", "caseId");
CREATE TABLE "new_EndQuestionnaire" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "participantNumber" TEXT NOT NULL,
    "expertiseFrequency" TEXT NOT NULL,
    "willingnessRepetitiveTasks" INTEGER NOT NULL,
    "willingnessDifferentTasks" INTEGER NOT NULL,
    "learningImprovement" TEXT NOT NULL,
    "stressSelfFeeling" INTEGER NOT NULL,
    "taskDelegatedPreference" TEXT NOT NULL,
    "stressfulFeature" TEXT NOT NULL,
    "internalControl1" TEXT NOT NULL,
    "internalControl2" TEXT NOT NULL,
    "internalControl3" TEXT NOT NULL,
    "internalControl4" TEXT NOT NULL,
    "internalControl5" TEXT NOT NULL,
    "internalControl6" TEXT NOT NULL,
    "internalControl7" TEXT NOT NULL,
    "internalControl8" TEXT NOT NULL,
    "internalControl9" TEXT NOT NULL,
    "internalControl10" TEXT NOT NULL,
    "internalControl11" TEXT NOT NULL,
    "internalControl12" TEXT NOT NULL,
    "internalControl13" TEXT NOT NULL,
    "internalControl14" TEXT NOT NULL,
    "internalControl15" TEXT NOT NULL,
    "internalControl16" TEXT NOT NULL,
    "internalControl17" TEXT NOT NULL,
    "internalControl18" TEXT NOT NULL,
    "internalControl19" TEXT NOT NULL,
    "internalControl20" TEXT NOT NULL,
    "internalControl21" TEXT NOT NULL,
    "internalControl22" TEXT NOT NULL,
    "internalControl23" TEXT NOT NULL,
    "internalControl24" TEXT NOT NULL,
    "internalControl25" TEXT NOT NULL,
    "internalControl26" TEXT NOT NULL,
    "internalControl27" TEXT NOT NULL,
    "internalControl28" TEXT NOT NULL,
    "internalControlScore" INTEGER NOT NULL,
    "comments" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EndQuestionnaire_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_EndQuestionnaire" ("comments", "createdAt", "date", "expertiseFrequency", "id", "internalControl1", "internalControl10", "internalControl11", "internalControl12", "internalControl13", "internalControl14", "internalControl15", "internalControl16", "internalControl17", "internalControl18", "internalControl19", "internalControl2", "internalControl20", "internalControl21", "internalControl22", "internalControl23", "internalControl24", "internalControl25", "internalControl26", "internalControl27", "internalControl28", "internalControl3", "internalControl4", "internalControl5", "internalControl6", "internalControl7", "internalControl8", "internalControl9", "internalControlScore", "learningImprovement", "participantNumber", "stressSelfFeeling", "stressfulFeature", "taskDelegatedPreference", "time", "userId", "willingnessDifferentTasks", "willingnessRepetitiveTasks") SELECT "comments", "createdAt", "date", "expertiseFrequency", "id", "internalControl1", "internalControl10", "internalControl11", "internalControl12", "internalControl13", "internalControl14", "internalControl15", "internalControl16", "internalControl17", "internalControl18", "internalControl19", "internalControl2", "internalControl20", "internalControl21", "internalControl22", "internalControl23", "internalControl24", "internalControl25", "internalControl26", "internalControl27", "internalControl28", "internalControl3", "internalControl4", "internalControl5", "internalControl6", "internalControl7", "internalControl8", "internalControl9", "internalControlScore", "learningImprovement", "participantNumber", "stressSelfFeeling", "stressfulFeature", "taskDelegatedPreference", "time", "userId", "willingnessDifferentTasks", "willingnessRepetitiveTasks" FROM "EndQuestionnaire";
DROP TABLE "EndQuestionnaire";
ALTER TABLE "new_EndQuestionnaire" RENAME TO "EndQuestionnaire";
CREATE UNIQUE INDEX "EndQuestionnaire_userId_key" ON "EndQuestionnaire"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "DossierCaseRuleResponse_responseId_ruleId_key" ON "DossierCaseRuleResponse"("responseId", "ruleId");
