const STORAGE_KEYS = {
  students: "cp_students",
  timetable: "cp_timetable",
  attendance: "cp_attendance",
  queue: "cp_sync_queue",
  theme: "cp_theme",
  token: "cp_session_token",
};

const defaultStudents = [
  { id: "STU-101", name: "Samaira Lee", email: "sam@student.edu" },
  { id: "STU-108", name: "Robin Patel", email: "robin@student.edu" },
  { id: "STU-120", name: "Aria Gomez", email: "aria@student.edu" },
];

const defaultTimetable = [
  { periodId: "PER-01", subject: "Mathematics", startTime: "10:00", endTime: "10:45" },
  { periodId: "PER-02", subject: "Physics", startTime: "10:55", endTime: "11:40" },
  { periodId: "PER-03", subject: "Chemistry", startTime: "11:50", endTime: "12:35" },
  { periodId: "PER-04", subject: "Computer Science", startTime: "12:45", endTime: "13:30" },
  { periodId: "PER-05", subject: "English", startTime: "13:40", endTime: "14:25" },
  { periodId: "PER-06", subject: "History", startTime: "14:35", endTime: "15:20" },
];

const ACCESS_MAP = {
  guest: ["home"],
  student: ["home", "student"],
  teacher: ["home", "teacher"],
  admin: ["home", "admin", "analytics"],
};

const initialRoute = window.location.hash.replace("#", "") || "home";

const state = {
  currentUser: null,
  currentRoute: initialRoute,
  students: [],
  timetable: [],
  attendance: [],
  currentSession: null,
  sessionInterval: null,
  queue: [],
};

const selectors = {
  sections: document.querySelectorAll("[data-route-view]"),
  navPills: document.querySelectorAll(".nav-pill"),
  navButtons: document.querySelectorAll("[data-route]"),
  authTabs: document.querySelectorAll("[data-role-tab]"),
  authForms: document.querySelectorAll("[data-role-form]"),
  studentUpcoming: document.getElementById("studentUpcoming"),
  studentUpcomingTime: document.getElementById("studentUpcomingTime"),
  studentStreak: document.getElementById("studentStreak"),
  studentMonthly: document.getElementById("studentMonthly"),
  studentMonthlyTrend: document.getElementById("studentMonthlyTrend"),
  studentLiveSubject: document.getElementById("studentLiveSubject"),
  studentTimerLabel: document.getElementById("studentTimerLabel"),
  markPresentBtn: document.getElementById("markPresentBtn"),
  calendarGrid: document.getElementById("calendarGrid"),
  teacherTimetable: document.getElementById("teacherTimetable"),
  adminPeriodList: document.getElementById("adminPeriodList"),
  studentList: document.getElementById("studentList"),
  attendanceTableBody: document.getElementById("attendanceTableBody"),
  sessionStatus: document.getElementById("sessionStatus"),
  activePeriodLabel: document.getElementById("activePeriodLabel"),
  sessionTimer: document.getElementById("sessionTimer"),
  queueCount: document.getElementById("queueCount"),
  stopSessionBtn: document.getElementById("stopSessionBtn"),
  qrPreview: document.getElementById("qrPreview"),
  qrModalContent: document.getElementById("qrModalContent"),
  attendanceModal: document.getElementById("attendanceModal"),
  attendanceEditForm: document.getElementById("attendanceEditForm"),
  editStudentLabel: document.getElementById("editStudentLabel"),
  editPeriodLabel: document.getElementById("editPeriodLabel"),
  editStatus: document.getElementById("editStatus"),
  editNotes: document.getElementById("editNotes"),
  sessionIndicator: document.getElementById("sessionIndicator"),
  resetSessionBtn: document.getElementById("resetSessionBtn"),
  toastStack: document.getElementById("toastStack"),
  streakLeaderboard: document.getElementById("streakLeaderboard"),
  heatmapGrid: document.getElementById("heatmapGrid"),
};

function loadInitialState() {
  state.students = JSON.parse(localStorage.getItem(STORAGE_KEYS.students)) || defaultStudents;
  state.timetable = JSON.parse(localStorage.getItem(STORAGE_KEYS.timetable)) || defaultTimetable;
  state.attendance = JSON.parse(localStorage.getItem(STORAGE_KEYS.attendance)) || [];
  state.queue = JSON.parse(localStorage.getItem(STORAGE_KEYS.queue)) || [];
  const persistedSession = localStorage.getItem(STORAGE_KEYS.token);
  if (persistedSession) {
    try {
      state.currentUser = JSON.parse(persistedSession);
    } catch {
      state.currentUser = null;
    }
  }
  const storedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (storedTheme === "dark") {
    document.body.classList.remove("theme-light");
    document.body.classList.add("theme-dark");
    document.getElementById("themeToggle").checked = true;
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(state.students));
  localStorage.setItem(STORAGE_KEYS.timetable, JSON.stringify(state.timetable));
  localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify(state.attendance));
}

function init() {
  loadInitialState();
  bindNav();
  bindAuth();
  bindThemeToggle();
  bindButtons();
  renderAll();
  watchConnectivity();
  updateRoute(state.currentRoute, true);
  refreshNavAccess();
}

function bindNav() {
  selectors.navButtons.forEach((btn) => {
    btn.addEventListener("click", () => updateRoute(btn.dataset.route));
  });
}

function getAllowedRoutes() {
  if (!state.currentUser) return ACCESS_MAP.guest;
  return ACCESS_MAP[state.currentUser.role] || ACCESS_MAP.guest;
}

function updateRoute(route, skipHash = false) {
  const allowedRoutes = getAllowedRoutes();
  if (!allowedRoutes.includes(route)) {
    const lockLabel = state.currentUser ? `${state.currentUser.role} portal` : "guest mode";
    showToast(`Route locked for ${lockLabel}.`, "warning");
    const fallback = allowedRoutes[0] || "home";
    if (route !== fallback) {
      updateRoute(fallback, skipHash);
    }
    return;
  }
  state.currentRoute = route;
  document.querySelectorAll("[data-route-view]").forEach((section) => {
    section.classList.toggle("hidden", section.dataset.routeView !== route);
  });
  selectors.navPills.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.route === route);
  });
  if (!skipHash) {
    if (route === "home") {
      history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    } else if (window.location.hash !== `#${route}`) {
      window.location.hash = route;
    }
  }
}

function bindAuth() {
  selectors.authTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      selectors.authTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.roleTab;
      selectors.authForms.forEach((form) => {
        form.classList.toggle("active", form.dataset.roleForm === target);
      });
    });
  });

  selectors.authForms.forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const role = form.dataset.roleForm;
      const registerInput = form.querySelector('input[name="register"]');
      const registerId = registerInput?.value.trim().toUpperCase();
      if (!registerId) {
        showToast("Enter register number.", "danger");
        return;
      }
      const profile =
        role === "student"
          ? state.students.find((student) => student.id.toUpperCase() === registerId) ||
            { id: registerId, name: registerId }
          : { id: registerId, name: `${role} ${registerId}` };
      state.currentUser = {
        role,
        registerId: profile.id,
        name: profile.name,
      };
      localStorage.setItem(STORAGE_KEYS.token, JSON.stringify(state.currentUser));
      refreshNavAccess();
      showToast(`Logged in as ${role}`, "success");
      if (role !== "home") updateRoute(role);
    });
  });
}

function bindThemeToggle() {
  document.getElementById("themeToggle").addEventListener("change", (event) => {
    if (event.target.checked) {
      document.body.classList.remove("theme-light");
      document.body.classList.add("theme-dark");
      localStorage.setItem(STORAGE_KEYS.theme, "dark");
    } else {
      document.body.classList.remove("theme-dark");
      document.body.classList.add("theme-light");
      localStorage.setItem(STORAGE_KEYS.theme, "light");
    }
  });
}

function bindButtons() {
  document.getElementById("syncNowBtn").addEventListener("click", flushQueue);
  document.getElementById("geoCheckBtn").addEventListener("click", runGeoCheck);
  document.getElementById("qrModalTrigger").addEventListener("click", () => toggleModal(true));
  document.querySelectorAll("[data-close-modal]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const parentModal = btn.closest(".modal");
      if (parentModal) toggleModal(false, parentModal.id);
    })
  );
  selectors.markPresentBtn.addEventListener("click", markPresent);
  selectors.stopSessionBtn.addEventListener("click", () => {
    showToast("Session stopped.", "info");
    stopSession();
  });
  document.getElementById("studentForm").addEventListener("submit", addStudent);
  document.getElementById("periodForm").addEventListener("submit", addPeriod);
  document.getElementById("manualCorrectionForm").addEventListener("submit", manualCorrection);
  document.getElementById("timetableCsv").addEventListener("change", parseCsv);
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
  document.getElementById("exportPdfBtn").addEventListener("click", exportPdf);
  document.getElementById("sessionDuration").addEventListener("input", updateQrPayload);
  selectors.attendanceEditForm.addEventListener("submit", saveAttendanceEdit);
  if (selectors.resetSessionBtn) {
    selectors.resetSessionBtn.addEventListener("click", resetSession);
  }
  window.addEventListener("hashchange", () =>
    updateRoute(window.location.hash.replace("#", "") || "home", true)
  );
}

function toggleModal(open, modalId = "qrModal") {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.setAttribute("aria-hidden", String(!open));
}

function renderAll() {
  renderTimetable();
  renderAdminLists();
  renderStudentDashboard();
  renderAttendanceTable();
  renderCalendar();
  renderAnalytics();
  updateQueueBadge();
  updateQrPayload();
  refreshNavAccess();
}

function renderTimetable() {
  selectors.teacherTimetable.innerHTML = state.timetable
    .map(
      (period) => `
        <tr>
          <td>${period.periodId}</td>
          <td>${period.subject}</td>
          <td>${period.startTime} – ${period.endTime}</td>
          <td>
            <button class="btn soft" data-period="${period.periodId}">
              Start window
            </button>
          </td>
        </tr>
      `
    )
    .join("");

  selectors.teacherTimetable.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const duration = parseInt(document.getElementById("sessionDuration").value, 10) || 10;
      startSession(btn.dataset.period, duration);
    });
    btn.disabled = state.currentUser?.role !== "teacher";
  });
}

function renderAdminLists() {
  selectors.adminPeriodList.innerHTML = state.timetable
    .map(
      (p) => `
        <li>
          <span>${p.periodId} · ${p.subject}</span>
          <button class="pill-remove" data-remove-period="${p.periodId}" aria-label="Remove ${p.subject}">
            &times;
          </button>
        </li>
      `
    )
    .join("");
  selectors.studentList.innerHTML = state.students
    .map(
      (s) => `
        <li>
          <span>${s.id} · ${s.name}</span>
          <button class="pill-remove" data-remove-student="${s.id}" aria-label="Remove ${s.name}">
            &times;
          </button>
        </li>
      `
    )
    .join("");

  selectors.adminPeriodList.querySelectorAll("[data-remove-period]").forEach((btn) => {
    btn.addEventListener("click", () => removePeriod(btn.dataset.removePeriod));
  });
  selectors.studentList.querySelectorAll("[data-remove-student]").forEach((btn) => {
    btn.addEventListener("click", () => removeStudent(btn.dataset.removeStudent));
  });
}

function getUpcomingPeriod() {
  const now = new Date();
  const today = state.timetable.map((period) => {
    const start = new Date();
    const [h, m] = period.startTime.split(":").map(Number);
    start.setHours(h, m, 0, 0);
    return { ...period, start };
  });
  return today.find((period) => period.start > now) || today[0];
}

function renderStudentDashboard() {
  const nextPeriod = getUpcomingPeriod();
  if (nextPeriod) {
    selectors.studentUpcoming.textContent = nextPeriod.subject;
    selectors.studentUpcomingTime.textContent = `${nextPeriod.startTime} (${nextPeriod.periodId})`;
  }
  const targetStudentId =
    state.currentUser?.role === "student" ? state.currentUser.registerId : defaultStudents[0].id;
  const streak = calculateStreak(targetStudentId);
  selectors.studentStreak.textContent = `${streak} days`;
  const monthlyRate = calculateMonthlyRate(targetStudentId);
  selectors.studentMonthly.textContent = `${monthlyRate}%`;
  selectors.studentMonthlyTrend.textContent =
    monthlyRate >= 90 ? "On track" : monthlyRate >= 75 ? "Slight dip · review" : "Low! We’ll notify.";
  if (state.currentUser?.role === "student" && state.currentRoute === "student" && monthlyRate < 75) {
    notifyLowAttendance(targetStudentId, monthlyRate);
  }
  selectors.markPresentBtn.disabled = !state.currentSession || state.currentUser?.role !== "student";
}

function renderCalendar() {
  const days = 30;
  const calendarCells = [];
  const attendanceMap = {};
  state.attendance.forEach((record) => {
    const day = new Date(record.timestamp).getDate();
    attendanceMap[day] = record.status;
  });
  for (let i = 1; i <= days; i += 1) {
    const status = attendanceMap[i] || "";
    calendarCells.push(
      `<div class="calendar-cell ${status.toLowerCase()}">${i}</div>`
    );
  }
  selectors.calendarGrid.innerHTML = calendarCells.join("");
}

function renderAttendanceTable() {
  const latest = state.attendance
    .map((record, index) => ({ record, index }))
    .slice(-50)
    .reverse();
  selectors.attendanceTableBody.innerHTML = latest
    .map(
      ({ record, index }) => `
        <tr>
          <td>${new Date(record.timestamp).toLocaleDateString()}</td>
          <td>${record.periodId}</td>
          <td>${record.studentName} (${record.studentId})</td>
          <td>${record.status}</td>
          <td>${record.notes || ""}</td>
          <td>
            <button class="btn link" data-edit-attendance="${index}">Edit</button>
          </td>
        </tr>
      `
    )
    .join("");
  selectors.attendanceTableBody.querySelectorAll("[data-edit-attendance]").forEach((btn) => {
    btn.addEventListener("click", () => openAttendanceModal(Number(btn.dataset.editAttendance)));
  });
}

function renderAnalytics() {
  renderLeaderboard();
  renderHeatmap();
  renderMonthlyChart();
}

function renderLeaderboard() {
  const leaderboardData = state.students.map((student) => ({
    name: student.name,
    streak: calculateStreak(student.id),
  }));
  leaderboardData.sort((a, b) => b.streak - a.streak);
  selectors.streakLeaderboard.innerHTML = leaderboardData
    .map((entry) => `<li>${entry.name} — ${entry.streak} days</li>`)
    .join("");
}

function renderHeatmap() {
  const subjects = [...new Set(state.timetable.map((p) => p.subject))];
  selectors.heatmapGrid.innerHTML = subjects
    .map((subject) => {
      const entries = state.attendance.filter((record) => record.subject === subject);
      const absences = entries.filter((r) => r.status !== "Present").length;
      const severity = Math.min(absences / 5, 1);
      const alpha = (0.2 + severity * 0.6).toFixed(2);
      return `<div class="heatmap-cell" style="background: rgba(239,68,68,${alpha})">${subject}<br/><small>${absences} absences</small></div>`;
    })
    .join("");
}

function renderMonthlyChart() {
  const canvas = document.getElementById("monthlyChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const values = months.map((_, i) => 60 + Math.round(Math.random() * 35 - i * 2));
  const maxVal = 100;
  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height - 20);
  ctx.lineTo(canvas.width, canvas.height - 20);
  ctx.stroke();
  ctx.strokeStyle = "rgba(37,99,235,0.5)";
  ctx.beginPath();
  values.forEach((val, idx) => {
    const x = (idx / (values.length - 1)) * canvas.width;
    const y = canvas.height - (val / maxVal) * (canvas.height - 40) - 20;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = "rgba(37,99,235,0.15)";
  ctx.lineTo(canvas.width, canvas.height - 20);
  ctx.lineTo(0, canvas.height - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "12px Inter";
  months.forEach((month, idx) => {
    const x = (idx / (months.length - 1)) * canvas.width;
    ctx.fillText(month, x, canvas.height - 5);
  });
}

function updateQueueBadge() {
  state.queue = JSON.parse(localStorage.getItem(STORAGE_KEYS.queue)) || [];
  selectors.queueCount.textContent = state.queue.length;
}

function calculateStreak(studentId) {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 10; i += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dayRecords = state.attendance.filter(
      (record) =>
        record.studentId === studentId &&
        new Date(record.timestamp).toDateString() === date.toDateString()
    );
    if (dayRecords.some((r) => r.status === "Present")) streak += 1;
    else break;
  }
  return streak;
}

function calculateMonthlyRate(studentId) {
  const month = new Date().getMonth();
  const monthlyRecords = state.attendance.filter(
    (record) => new Date(record.timestamp).getMonth() === month && record.studentId === studentId
  );
  if (!monthlyRecords.length) return 0;
  const presents = monthlyRecords.filter((r) => r.status === "Present").length;
  return Math.round((presents / monthlyRecords.length) * 100);
}

function notifyLowAttendance(studentId, rate) {
  showToast(`Student ${studentId} is at ${rate}% this month.`, "warning");
}

function startSession(periodId, duration) {
  if (state.currentUser?.role !== "teacher") {
    showToast("Only teachers can start attendance.", "danger");
    return;
  }
  const period = state.timetable.find((p) => p.periodId === periodId);
  if (!period) return;
  const expiresAt = Date.now() + duration * 60 * 1000;
  state.currentSession = {
    ...period,
    duration,
    expiresAt,
    teacherId: state.currentUser?.registerId || "teacher@classpulse",
  };
  selectors.sessionStatus.textContent = "Live";
  selectors.activePeriodLabel.textContent = `${period.subject} (${period.periodId})`;
  selectors.studentLiveSubject.textContent = period.subject;
  selectors.studentTimerLabel.textContent = `${duration} min window`;
  selectors.markPresentBtn.disabled = false;
  selectors.stopSessionBtn.disabled = false;
  updateQrPayload();
  showToast(`Attendance window open for ${period.subject}`, "success");
  if (state.sessionInterval) clearInterval(state.sessionInterval);
  state.sessionInterval = setInterval(runSessionTimer, 1000);
  runSessionTimer();
}

function runSessionTimer() {
  if (!state.currentSession) return;
  const remaining = state.currentSession.expiresAt - Date.now();
  if (remaining <= 0) {
    stopSession();
    return;
  }
  const minutes = String(Math.floor(remaining / 60000)).padStart(2, "0");
  const seconds = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");
  selectors.sessionTimer.textContent = `${minutes}:${seconds}`;
  selectors.studentTimerLabel.textContent = `${minutes}:${seconds} remaining`;
}

function stopSession() {
  selectors.sessionStatus.textContent = "Idle";
  selectors.activePeriodLabel.textContent = "None";
  selectors.sessionTimer.textContent = "00:00";
  selectors.studentLiveSubject.textContent = "Waiting for teacher...";
  selectors.studentTimerLabel.textContent = "--:--";
  selectors.markPresentBtn.disabled = true;
  selectors.stopSessionBtn.disabled = true;
  state.currentSession = null;
  if (state.sessionInterval) clearInterval(state.sessionInterval);
}

function markPresent() {
  if (!state.currentSession) {
    showToast("No live window found.", "danger");
    return;
  }
  if (state.currentUser?.role !== "student") {
    showToast("Login as student to mark present.", "warning");
    return;
  }
  const student =
    state.students.find((s) => s.id === state.currentUser.registerId) || defaultStudents[0];
  const payload = {
    date: new Date().toISOString().split("T")[0],
    periodId: state.currentSession.periodId,
    subject: state.currentSession.subject,
    studentId: student.id,
    studentName: student.name,
    status: "Present",
    timestamp: new Date().toISOString(),
    teacherId: state.currentSession.teacherId,
    notes: "Self check-in",
    client_info: {
      ua: navigator.userAgent,
      platform: navigator.platform,
    },
  };
  state.attendance.push(payload);
  persistState();
  renderAttendanceTable();
  renderCalendar();
  renderAnalytics();
  queueForSync(payload);
  showToast("Attendance recorded • syncing...", "success");
  selectors.markPresentBtn.disabled = true;
}

function manualCorrection(event) {
  event.preventDefault();
  if (!["teacher", "admin"].includes(state.currentUser?.role)) {
    showToast("Only staff can modify attendance.", "danger");
    return;
  }
  const formData = new FormData(event.target);
  const studentId = (formData.get("studentId") || "").trim().toUpperCase();
  const periodId = (formData.get("periodId") || "").trim().toUpperCase();
  const payload = {
    date: new Date().toISOString().split("T")[0],
    periodId,
    subject: state.timetable.find((p) => p.periodId === periodId)?.subject || "TBD",
    studentId,
    studentName: state.students.find((s) => s.id === studentId)?.name || "Unknown",
    status: formData.get("status"),
    timestamp: new Date().toISOString(),
    teacherId: state.currentUser?.registerId || "staff@classpulse",
    notes: "Manual correction",
  };
  state.attendance.push(payload);
  persistState();
  renderAttendanceTable();
  renderCalendar();
  renderAnalytics();
  queueForSync(payload);
  showToast("Correction applied and queued.", "success");
  event.target.reset();
}

function openAttendanceModal(recordIndex) {
  const record = state.attendance[recordIndex];
  if (!record) return;
  selectors.attendanceModal.dataset.index = recordIndex;
  selectors.editStudentLabel.textContent = `${record.studentName} (${record.studentId})`;
  selectors.editPeriodLabel.textContent = `${record.periodId} · ${record.subject}`;
  selectors.editStatus.value = record.status;
  selectors.editNotes.value = record.notes || "";
  toggleModal(true, "attendanceModal");
}

function saveAttendanceEdit(event) {
  event.preventDefault();
  const targetIndex = Number(selectors.attendanceModal.dataset.index);
  const record = state.attendance[targetIndex];
  if (!record) return;
  const updatedRecord = {
    ...record,
    status: selectors.editStatus.value,
    notes: selectors.editNotes.value,
    editedAt: new Date().toISOString(),
  };
  state.attendance[targetIndex] = updatedRecord;
  persistState();
  renderAttendanceTable();
  renderCalendar();
  renderAnalytics();
  queueForSync({
    ...updatedRecord,
    timestamp: updatedRecord.editedAt,
    notes: `${selectors.editNotes.value || ""} (Admin edit)`,
  });
  toggleModal(false, "attendanceModal");
  showToast("Attendance updated.", "success");
}

function addStudent(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const registerId = (formData.get("id") || "").trim().toUpperCase();
  const newStudent = {
    id: registerId,
    name: formData.get("name"),
    email: formData.get("email"),
  };
  state.students.push(newStudent);
  persistState();
  renderAdminLists();
  showToast(`Student ${newStudent.name} added.`, "success");
  event.target.reset();
}

function removeStudent(studentId) {
  state.students = state.students.filter((student) => student.id !== studentId);
  persistState();
  renderAdminLists();
  showToast(`Student ${studentId} removed.`, "info");
}

function addPeriod(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const periodId = (formData.get("periodId") || "").trim().toUpperCase();
  const newPeriod = {
    periodId,
    subject: formData.get("subject"),
    startTime: formData.get("startTime") || "10:00",
    endTime: formData.get("endTime") || "10:45",
  };
  state.timetable.push(newPeriod);
  persistState();
  renderTimetable();
  renderAdminLists();
  showToast(`Period ${newPeriod.subject} added.`, "success");
  event.target.reset();
}

function removePeriod(periodId) {
  state.timetable = state.timetable.filter((period) => period.periodId !== periodId);
  persistState();
  renderTimetable();
  renderAdminLists();
  showToast(`Period ${periodId} removed.`, "info");
}

function parseCsv(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const rows = e.target.result.split("\n").slice(1);
    rows.forEach((row) => {
      const [periodId, subject, startTime, endTime] = row.split(",");
      if (periodId && subject) {
        state.timetable.push({
          periodId: periodId.trim().toUpperCase(),
          subject: subject.trim(),
          startTime: startTime?.trim() || "10:00",
          endTime: endTime?.trim() || "10:45",
        });
      }
    });
    persistState();
    renderTimetable();
    renderAdminLists();
    showToast("Timetable CSV imported.", "success");
  };
  reader.readAsText(file);
}

function exportCsv() {
  const header = "Date,PeriodID,Subject,StudentID,StudentName,Status,Timestamp,TeacherID,Notes\n";
  const rows = state.attendance
    .map((record) =>
      [
        record.date,
        record.periodId,
        record.subject,
        record.studentId,
        record.studentName,
        record.status,
        record.timestamp,
        record.teacherId,
        record.notes,
      ].join(",")
    )
    .join("\n");
  downloadFile("classpulse-attendance.csv", header + rows);
}

function exportPdf() {
  const snapshot = state.attendance.slice(-20);
  if (!snapshot.length) {
    showToast("No attendance to export.", "info");
    return;
  }
  const win = window.open("", "_blank");
  if (!win) {
    showToast("Popup blocked • allow popups for PDF export.", "danger");
    return;
  }
  const rows = snapshot
    .map(
      (record) => `
        <tr>
          <td>${record.date}</td>
          <td>${record.periodId}</td>
          <td>${record.studentName}</td>
          <td>${record.status}</td>
          <td>${record.notes || ""}</td>
        </tr>`
    )
    .join("");
  win.document.write(`
    <html>
      <head>
        <title>ClassPulse Attendance Export</title>
        <style>
          body { font-family: 'Inter', sans-serif; padding: 24px; color: #0f172a; }
          h1 { margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #cbd5f5; padding: 8px; text-align: left; font-size: 14px; }
          th { background: #eff6ff; }
        </style>
      </head>
      <body>
        <h1>ClassPulse Attendance Snapshot</h1>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Period</th>
              <th>Student</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

function downloadFile(filename, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function queueForSync(payload) {
  ClassPulseSheets.queue(payload).finally(() => updateQueueBadge());
  updateQueueBadge();
}

async function flushQueue() {
  updateQueueBadge();
  if (!state.queue.length) {
    showToast("Queue empty", "info");
    return;
  }
  try {
    await ClassPulseSheets.flush();
    updateQueueBadge();
    showToast("Queue synced to Sheets.", "success");
  } catch (error) {
    showToast("Sync failed, will retry.", "danger");
    console.error(error);
  }
}

function updateQrPayload() {
  const payload = state.currentSession
    ? `ClassPulse|${state.currentSession.periodId}|${state.currentSession.subject}|${state.currentSession.teacherId}`
    : "No live session";
  selectors.qrPreview.textContent = payload;
  selectors.qrModalContent.textContent = payload;
}

function runGeoCheck() {
  if (!navigator.geolocation) {
    fetch("https://ipapi.co/json/")
      .then((response) => response.json())
      .then((data) => showToast(`IP check: ${data.city}, ${data.country_name}`, "info"))
      .catch(() => showToast("Geo lookup failed.", "danger"));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const coords = `${position.coords.latitude.toFixed(3)}, ${position.coords.longitude.toFixed(3)}`;
      showToast(`Geo check OK: ${coords}`, "success");
    },
    () => showToast("Location denied.", "danger")
  );
}

function watchConnectivity() {
  window.addEventListener("offline", () => showToast("Offline mode · queueing", "warning"));
  window.addEventListener("online", () => {
    showToast("Back online · syncing queue", "success");
    flushQueue();
  });
}

function showToast(message, variant = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${variant}`;
  toast.textContent = message;
  selectors.toastStack.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

function refreshNavAccess() {
  const allowedRoutes = getAllowedRoutes();
  selectors.navPills.forEach((btn) => {
    const permitted = allowedRoutes.includes(btn.dataset.route);
    btn.disabled = !permitted;
    btn.classList.toggle("locked", !permitted);
  });
  if (selectors.sessionIndicator) {
    selectors.sessionIndicator.textContent = state.currentUser
      ? `${state.currentUser.role.toUpperCase()} · ${state.currentUser.registerId}`
      : "Guest mode";
  }
  if (selectors.resetSessionBtn) {
    selectors.resetSessionBtn.classList.toggle("hidden", !state.currentUser);
  }
}

function resetSession() {
  stopSession();
  state.currentUser = null;
  localStorage.removeItem(STORAGE_KEYS.token);
  refreshNavAccess();
  updateRoute("home");
  showToast("Session reset.", "info");
}

document.addEventListener("DOMContentLoaded", () => {
  ClassPulseSheets.configure({
    endpoint: "https://script.google.com/macros/s/YOUR_APPS_SCRIPT_ID/exec",
    fallback: (payload) => console.log("Queued for retry", payload),
  });
  init();
});

