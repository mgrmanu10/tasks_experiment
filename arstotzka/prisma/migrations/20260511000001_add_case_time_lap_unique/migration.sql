-- CreateIndex
CREATE UNIQUE INDEX "CaseTimeLap_userId_caseId_lapNumber_key" ON "CaseTimeLap"("userId", "caseId", "lapNumber");
