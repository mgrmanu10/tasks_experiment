-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "experimentTotalTimeMs" INTEGER,
    "experimentFinishedAt" DATETIME,
    "email" TEXT
);

-- CreateTable
CREATE TABLE "Dossier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "rules" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "timeLimit" INTEGER NOT NULL DEFAULT 180
);

-- CreateTable
CREATE TABLE "DossierCase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dossierId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "caseNumber" TEXT NOT NULL,
    "visibleData" TEXT NOT NULL,
    "correctDecision" TEXT NOT NULL,
    "failedRule" TEXT,
    CONSTRAINT "DossierCase_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "caseId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    CONSTRAINT "Attachment_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "DossierCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TaskSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "dossierId" TEXT,
    "currentCaseIndex" INTEGER NOT NULL DEFAULT 0,
    "remainingTime" INTEGER NOT NULL,
    "elapsedTime" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TaskSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TaskSession_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DossierCaseResponse" (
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DossierCaseResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DossierCaseResponse_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "DossierCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DossierCaseResponseBreachedRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "responseId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    CONSTRAINT "DossierCaseResponseBreachedRule_responseId_fkey" FOREIGN KEY ("responseId") REFERENCES "DossierCaseResponse" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NasaTlxSubmission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "dossierId" TEXT,
    "mentalDemand" INTEGER NOT NULL,
    "physicalDemand" INTEGER NOT NULL,
    "temporalDemand" INTEGER NOT NULL,
    "performance" INTEGER NOT NULL,
    "effort" INTEGER NOT NULL,
    "frustration" INTEGER NOT NULL,
    "mentalWeight" INTEGER NOT NULL,
    "physicalWeight" INTEGER NOT NULL,
    "temporalWeight" INTEGER NOT NULL,
    "performanceWeight" INTEGER NOT NULL,
    "effortWeight" INTEGER NOT NULL,
    "frustrationWeight" INTEGER NOT NULL,
    "overallWorkloadScore" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NasaTlxSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NasaTlxSubmission_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BaselineQuestionnaire" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "gender" TEXT NOT NULL,
    "study" TEXT NOT NULL,
    "work" TEXT NOT NULL,
    "computerUse" TEXT NOT NULL,
    "dominantHand" TEXT NOT NULL,
    "wearGlasses" TEXT NOT NULL,
    "drowsiness" TEXT NOT NULL,
    "hunger" TEXT NOT NULL,
    "timeSinceSmoke" TEXT NOT NULL,
    "timeSinceCaffeine" TEXT NOT NULL,
    "timeSinceAlcohol" TEXT NOT NULL,
    "timeSinceActivity" TEXT NOT NULL,
    "timeSinceStress" TEXT NOT NULL,
    "heartDisease" TEXT NOT NULL,
    "heartMedicine" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BaselineQuestionnaire_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EndQuestionnaire" (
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
    "comments" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EndQuestionnaire_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Dossier_name_key" ON "Dossier"("name");

-- CreateIndex
CREATE UNIQUE INDEX "TaskSession_userId_taskType_taskId_key" ON "TaskSession"("userId", "taskType", "taskId");

-- CreateIndex
CREATE UNIQUE INDEX "DossierCaseResponse_userId_caseId_key" ON "DossierCaseResponse"("userId", "caseId");

-- CreateIndex
CREATE UNIQUE INDEX "DossierCaseResponseBreachedRule_responseId_ruleId_key" ON "DossierCaseResponseBreachedRule"("responseId", "ruleId");

-- CreateIndex
CREATE UNIQUE INDEX "NasaTlxSubmission_userId_taskType_taskId_key" ON "NasaTlxSubmission"("userId", "taskType", "taskId");

-- CreateIndex
CREATE UNIQUE INDEX "BaselineQuestionnaire_userId_key" ON "BaselineQuestionnaire"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "EndQuestionnaire_userId_key" ON "EndQuestionnaire"("userId");
