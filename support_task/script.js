const approvedCountries = ["Aster", "Boreal", "Caldor", "Darsia"];
const countries = ["Aster", "Boreal", "Caldor", "Darsia", "Erewhon", "Noria", "Orison"];
const names = ["Elena Voss", "Marco Dain", "Irina Sol", "Jonas Reed", "Mila Taren", "Adrian Vale", "Nora Blume", "Timo Rhen"];
const channels = ["Portal", "In-Person", "Courier", "Broker"];

const manuals = {
  1: {
    title: "Task 1 — Standard Intake",
    rules: [
      { text: "Approved jurisdictions only.", check: (file) => approvedCountries.includes(file.country) },
      { text: "Permission level must be 3 or higher.", check: (file) => file.permissionLevel >= 3 },
      { text: "Account status must be Active.", check: (file) => file.accountStatus === "Active" },
      { text: "No risk markers allowed.", check: (file) => !file.riskFlag },
      { text: "No duplicate record may be present.", check: (file) => !file.duplicateRecord },
    ],
  },
  2: {
    title: "Task 2 — Restricted Region Review",
    rules: [
      { text: "Noria and Orison require permission level 5.", check: (file) => !["Noria", "Orison"].includes(file.country) || file.permissionLevel >= 5 },
      { text: "All other countries require permission level 4.", check: (file) => ["Noria", "Orison"].includes(file.country) || file.permissionLevel >= 4 },
      { text: "Account status must be Active.", check: (file) => file.accountStatus === "Active" },
      { text: "Submission channel cannot be Broker.", check: (file) => file.submissionChannel !== "Broker" },
      { text: "No duplicate record may be present.", check: (file) => !file.duplicateRecord },
      { text: "No risk markers allowed.", check: (file) => !file.riskFlag },
    ],
  },
  3: {
    title: "Task 3 — Freshness Check",
    rules: [
      { text: "Document age must be under 14 days.", check: (file) => file.documentAgeDays < 14 },
      { text: "Submission channel must be Portal or In-Person.", check: (file) => ["Portal", "In-Person"].includes(file.submissionChannel) },
      { text: "Approved jurisdiction required.", check: (file) => approvedCountries.includes(file.country) },
      { text: "Account status must be Active.", check: (file) => file.accountStatus === "Active" },
      { text: "No risk markers allowed.", check: (file) => !file.riskFlag },
    ],
  },
  4: {
    title: "Task 4 — Duplicate Audit",
    rules: [
      { text: "Duplicate record must be absent.", check: (file) => !file.duplicateRecord },
      { text: "Approved jurisdiction required.", check: (file) => approvedCountries.includes(file.country) },
      { text: "Permission level must be 4 or higher.", check: (file) => file.permissionLevel >= 4 },
      { text: "Submission channel cannot be Broker.", check: (file) => file.submissionChannel !== "Broker" },
      { text: "Account status must be Active.", check: (file) => file.accountStatus === "Active" },
    ],
  },
  5: {
    title: "Task 5 — Expired Account Appeal",
    rules: [
      { text: "Expired accounts require permission level 5.", check: (file) => file.accountStatus !== "Expired" || file.permissionLevel >= 5 },
      { text: "Document age must be under 7 days.", check: (file) => file.documentAgeDays < 7 },
      { text: "Approved jurisdiction required.", check: (file) => approvedCountries.includes(file.country) },
      { text: "No duplicate record may be present.", check: (file) => !file.duplicateRecord },
      { text: "No risk markers allowed.", check: (file) => !file.riskFlag },
    ],
  },
  6: {
    title: "Task 6 — Channel Compliance",
    rules: [
      { text: "Broker submissions must be rejected.", check: (file) => file.submissionChannel !== "Broker" },
      { text: "Approved jurisdiction required.", check: (file) => approvedCountries.includes(file.country) },
      { text: "Permission level must be 3 or higher.", check: (file) => file.permissionLevel >= 3 },
      { text: "No risk markers allowed.", check: (file) => !file.riskFlag },
      { text: "Document age must be under 30 days.", check: (file) => file.documentAgeDays < 30 },
    ],
  },
  7: {
    title: "Task 7 — Supervisor Exception",
    rules: [
      { text: "Supervisor note may override the country rule once.", check: (file) => file.supervisorNote ? true : approvedCountries.includes(file.country) },
      { text: "Permission level must still be 4 or higher.", check: (file) => file.permissionLevel >= 4 },
      { text: "Duplicate records are never allowed.", check: (file) => !file.duplicateRecord },
      { text: "Risk markers are never allowed.", check: (file) => !file.riskFlag },
      { text: "Document age must be under 21 days.", check: (file) => file.documentAgeDays < 21 },
    ],
  },
};

const taskIds = Object.keys(manuals).map(Number);

const els = {
  rulesList: document.getElementById("rulesList"),
  caseId: document.getElementById("caseId"),
  taskId: document.getElementById("taskId"),
  manualTabs: document.getElementById("manualTabs"),
  manualTitle: document.getElementById("manualTitle"),
  manualContext: document.getElementById("manualContext"),
  docName: document.getElementById("docName"),
  docTask: document.getElementById("docTask"),
  docCountry: document.getElementById("docCountry"),
  docPermission: document.getElementById("docPermission"),
  docAccount: document.getElementById("docAccount"),
  docChannel: document.getElementById("docChannel"),
  docAge: document.getElementById("docAge"),
  docDuplicate: document.getElementById("docDuplicate"),
  docRisk: document.getElementById("docRisk"),
  docSupervisor: document.getElementById("docSupervisor"),
  fileCard: document.getElementById("fileCard"),
  feedbackBox: document.getElementById("feedbackBox"),
  processedCount: document.getElementById("processedCount"),
  errorCount: document.getElementById("errorCount"),
  timer: document.getElementById("timer"),
  approveBtn: document.getElementById("approveBtn"),
  rejectBtn: document.getElementById("rejectBtn"),
  restartBtn: document.getElementById("restartBtn"),
  modal: document.getElementById("gameOverModal"),
  finalScore: document.getElementById("finalScore"),
  statusLabel: document.getElementById("statusLabel"),
};

const GAME_DURATION = 180;

let state = {
  currentFile: null,
  processed: 0,
  errors: 0,
  timeLeft: GAME_DURATION,
  timerHandle: null,
  locked: false,
  caseCounter: 0,
  activeManual: 1,
};

function randomChoice(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomName() {
  return randomChoice(names);
}

function createRiskFlag(name) {
  return /x|z/i.test(name) && Math.random() > 0.4;
}

function renderManualTabs() {
  els.manualTabs.innerHTML = taskIds
    .map((taskId) => `<button class="manual-tab${taskId === state.activeManual ? " active" : ""}" data-task="${taskId}" type="button">Task ${taskId}</button>`)
    .join("");

  els.manualTabs.querySelectorAll(".manual-tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeManual = Number(button.dataset.task);
      renderManualTabs();
      renderManual(state.activeManual);
    });
  });
}

function renderManual(taskId) {
  const manual = manuals[taskId];
  els.manualTitle.textContent = manual.title;
  els.manualContext.textContent = `Current dossier: Task ${state.currentFile?.taskType ?? taskId}`;
  els.rulesList.innerHTML = manual.rules
    .map((rule) => `<div class="rule-item">${rule.text}</div>`)
    .join("");
}

function generateCase() {
  const name = randomName();
  const taskType = randomChoice(taskIds);
  return {
    id: ++state.caseCounter,
    name,
    taskType,
    country: randomChoice(countries),
    permissionLevel: Math.ceil(Math.random() * 5),
    accountStatus: Math.random() > 0.25 ? "Active" : "Expired",
    submissionChannel: randomChoice(channels),
    documentAgeDays: Math.ceil(Math.random() * 42),
    duplicateRecord: Math.random() < 0.2,
    supervisorNote: Math.random() > 0.7 ? "Supervisor clearance attached" : "",
    riskFlag: createRiskFlag(name),
  };
}

function evaluateCase(file) {
  const manual = manuals[file.taskType];
  return manual.rules.every((rule) => rule.check(file));
}

function formatTime(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function setFeedback(text, tone = "neutral") {
  els.feedbackBox.textContent = text;
  els.feedbackBox.style.color = tone === "success" ? "var(--accent)" : tone === "error" ? "var(--accent-2)" : "var(--muted)";
}

function flashResult(className) {
  els.fileCard.classList.remove("success", "error");
  void els.fileCard.offsetWidth;
  els.fileCard.classList.add(className);
  setTimeout(() => els.fileCard.classList.remove(className), 380);
}

function updateStats() {
  els.processedCount.textContent = state.processed;
  els.errorCount.textContent = state.errors;
  els.timer.textContent = formatTime(state.timeLeft);
}

function renderCase(file) {
  els.caseId.textContent = `CASE #${String(file.id).padStart(3, "0")}`;
  els.taskId.textContent = `TASK ${file.taskType}`;
  els.docName.textContent = file.name;
  els.docTask.textContent = `Task ${file.taskType}`;
  els.docCountry.textContent = file.country;
  els.docPermission.textContent = String(file.permissionLevel);
  els.docAccount.textContent = file.accountStatus;
  els.docChannel.textContent = file.submissionChannel;
  els.docAge.textContent = `${file.documentAgeDays} days`;
  els.docDuplicate.textContent = file.duplicateRecord ? "Yes" : "No";
  els.docRisk.textContent = file.riskFlag ? "FLAGGED" : "Clear";
  els.docSupervisor.textContent = file.supervisorNote || "None";
}

function nextCase() {
  state.currentFile = generateCase();
  renderCase(state.currentFile);
  state.activeManual = state.currentFile.taskType;
  renderManualTabs();
  renderManual(state.activeManual);
  setFeedback("New dossier loaded.", "neutral");
  updateStats();
}

function endGame() {
  state.locked = true;
  clearInterval(state.timerHandle);
  els.approveBtn.disabled = true;
  els.rejectBtn.disabled = true;
  els.statusLabel.textContent = "SESSION TERMINATED";
  els.finalScore.textContent = `Processed: ${state.processed} | Errors: ${state.errors}`;
  els.modal.classList.remove("hidden");
}

function resetGame() {
  state = {
    currentFile: null,
    processed: 0,
    errors: 0,
    timeLeft: GAME_DURATION,
    timerHandle: null,
    locked: false,
    caseCounter: 0,
    activeManual: 1,
  };
  els.modal.classList.add("hidden");
  els.approveBtn.disabled = false;
  els.rejectBtn.disabled = false;
  els.statusLabel.textContent = "AUDIT MODE // HARD";
  updateStats();
  renderManualTabs();
  nextCase();
  startTimer();
}

function renderRulesForTask(taskId) {
  renderManual(taskId);
}

function handleDecision(userApproved) {
  if (state.locked || !state.currentFile) return;

  const shouldApprove = evaluateCase(state.currentFile);
  const correct = userApproved === shouldApprove;

  if (correct) {
    state.processed += 1;
    flashResult("success");
    setFeedback(userApproved ? "Approval accepted." : "Rejection accepted.", "success");
  } else {
    state.errors += 1;
    flashResult("error");
    setFeedback(userApproved ? "Approval denied." : "Rejection denied.", "error");
  }

  updateStats();

  if (state.errors >= 3) {
    endGame();
    return;
  }

  setTimeout(nextCase, 520);
}

function startTimer() {
  clearInterval(state.timerHandle);
  state.timerHandle = setInterval(() => {
    if (state.locked) return;
    state.timeLeft -= 1;
    updateStats();
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateStats();
      endGame();
    }
  }, 1000);
}

els.approveBtn.addEventListener("click", () => handleDecision(true));
els.rejectBtn.addEventListener("click", () => handleDecision(false));
els.restartBtn.addEventListener("click", resetGame);

renderManualTabs();
renderRulesForTask(state.activeManual);
resetGame();