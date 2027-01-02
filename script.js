
/* =========================================================
   SMART ATTENDANCE SYSTEM V4.0
   Hutatma Rajguru Mahavidyalaya
   HTML + CSS + JavaScript
   ========================================================= */

(() => {
  "use strict";

  /* -------------------- HELPERS -------------------- */

  const $ = id => document.getElementById(id);

  const today = () => new Date().toISOString().slice(0, 10);

  const monthNow = () => today().slice(0, 7);

  const STORAGE = {
    users: "smartAttendanceUsers",
    students: "smartAttendanceStudents",
    records: "smartAttendanceRecords",
    theme: "smartAttendanceTheme",
    active: "smartAttendanceActiveUser"
  };

  const load = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  };

  const save = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  let users = load(STORAGE.users, []);
  let students = load(STORAGE.students, []);
  let records = load(STORAGE.records, {});
  let currentUser = null;
  let chart = null;
  let attendanceDraft = {};
  let selectedCalendarDate = today();

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const toast = message => {
    const element = $("toast");
    if (!element) return;

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
      element.classList.remove("show");
    }, 3000);
  };

  const dateLabel = date => {
    if (!date) return "";
    return new Date(date + "T00:00:00").toLocaleDateString(
      "en-IN",
      { day: "numeric", month: "short", year: "numeric" }
    );
  };

  const persistData = () => {
    save(STORAGE.students, students);
    save(STORAGE.records, records);
  };

  const isAdmin = () => currentUser?.role === "admin";
  const isTeacher = () => currentUser?.role === "teacher";
  const canManage = () => isAdmin() || isTeacher();

  /* -------------------- PASSWORD HASH -------------------- */

  async function hashPassword(password) {
    // This is only a basic browser-side demo.
    // It is NOT a replacement for secure server authentication.
    if (!crypto?.subtle) {
      throw new Error("Secure browser hashing is unavailable. Use HTTPS.");
    }

    const data = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hash))
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  /* -------------------- AUTHENTICATION -------------------- */

  function showAuth() {
    $("authScreen")?.classList.remove("hidden");
    $("appShell")?.classList.add("hidden");
  }

  function showApp() {
    $("authScreen")?.classList.add("hidden");
    $("appShell")?.classList.remove("hidden");
  }

  function authTab(mode) {
    const login = mode === "login";

    $("loginForm")?.classList.toggle("hidden", !login);
    $("signupForm")?.classList.toggle("hidden", login);

    $("loginTab")?.classList.toggle("active", login);
    $("signupTab")?.classList.toggle("active", !login);

    $("authTitle").textContent = login
      ? "Welcome Back!"
      : "Create Your Account";

    $("authSubtitle").textContent = login
      ? "Login to access your attendance dashboard."
      : "Register to start using Smart Attendance.";
  }

  $("loginTab")?.addEventListener("click", () => authTab("login"));
  $("signupTab")?.addEventListener("click", () => authTab("signup"));

  $("signupForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const name = $("signupName").value.trim();
    const username = $("signupUsername").value.trim().toLowerCase();
    const password = $("signupPassword").value;
    const confirm = $("signupConfirmPassword").value;
    const requestedRole = $("signupRole").value;

    const message = $("signupMessage");
    message.textContent = "";

    if (name.length < 2) {
      message.textContent = "Please enter your full name.";
      return;
    }

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      message.textContent =
        "Username must be 3–30 characters and use letters, numbers, dots, _ or -.";
      return;
    }

    if (password.length < 6) {
      message.textContent = "Password must contain at least 6 characters.";
      return;
    }

    if (password !== confirm) {
      message.textContent = "Passwords do not match.";
      return;
    }

    if (users.some(user => user.username === username)) {
      message.textContent = "This username is already registered.";
      return;
    }

    try {
      const role = users.length === 0
        ? "admin"
        : requestedRole;

      const user = {
        id: crypto.randomUUID(),
        name,
        username,
        passwordHash: await hashPassword(password),
        role,
        createdAt: new Date().toISOString()
      };

      users.push(user);
      save(STORAGE.users, users);

      $("signupForm").reset();

      $("loginUsername").value = username;
      $("loginMessage").textContent =
        role === "admin"
          ? "First account created as Admin. Please log in."
          : "Account created successfully. Please log in.";

      authTab("login");
      toast("Account created successfully!");

    } catch (error) {
      message.textContent = error.message || "Unable to create account.";
    }
  });

  $("loginForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const username = $("loginUsername").value.trim().toLowerCase();
    const password = $("loginPassword").value;
    const message = $("loginMessage");

    message.textContent = "";

    try {
      const passwordHash = await hashPassword(password);

      const user = users.find(item =>
        item.username === username &&
        item.passwordHash === passwordHash
      );

      if (!user) {
        message.textContent = "Incorrect username or password.";
        return;
      }

      currentUser = user;

      const session = JSON.stringify({ id: user.id });

      if ($("rememberLogin").checked) {
        localStorage.setItem(STORAGE.active, session);
        sessionStorage.removeItem(STORAGE.active);
      } else {
        sessionStorage.setItem(STORAGE.active, session);
        localStorage.removeItem(STORAGE.active);
      }

      startApplication();

    } catch (error) {
      message.textContent = error.message || "Login failed.";
    }
  });

  function logout() {
    currentUser = null;

    localStorage.removeItem(STORAGE.active);
    sessionStorage.removeItem(STORAGE.active);

    $("loginForm")?.reset();
    $("signupForm")?.reset();

    showAuth();
    authTab("login");

    toast("You have logged out.");
  }

  $("logoutBtn")?.addEventListener("click", logout);
  $("profileLogoutBtn")?.addEventListener("click", logout);

  function restoreSession() {
    const saved =
      sessionStorage.getItem(STORAGE.active) ||
      localStorage.getItem(STORAGE.active);

    if (!saved) return false;

    try {
      const session = JSON.parse(saved);
      currentUser = users.find(user => user.id === session.id) || null;
      return !!currentUser;
    } catch {
      return false;
    }
  }

  /* -------------------- USER PROFILE -------------------- */

  function updateProfile() {
    if (!currentUser) return;

    const name = currentUser.name;
    const role = currentUser.role;

    $("headerUserName").textContent = name;
    $("headerUserRole").textContent = role.toUpperCase();
    $("headerAvatar").textContent = name.charAt(0).toUpperCase();

    $("welcomeUserName").textContent = name;

    $("profileAvatar").textContent = name.charAt(0).toUpperCase();
    $("profileName").textContent = name;
    $("profileUsername").textContent = "@" + currentUser.username;

    $("profileFullName").textContent = name;
    $("profileUsernameValue").textContent = currentUser.username;
    $("profileRole").textContent = role.toUpperCase();
    $("profileRoleValue").textContent = role.toUpperCase();
  }

  /* -------------------- ROLE PERMISSIONS -------------------- */

  function applyPermissions() {
    document.querySelectorAll("[data-role]").forEach(element => {
      const allowed = element.dataset.role.split(",").map(x => x.trim());
      element.classList.toggle("hidden", !allowed.includes(currentUser.role));
    });

    document.querySelectorAll("[data-go]").forEach(element => {
      const target = element.dataset.go;

      if (!canManage() &&
          ["students", "attendance", "backup"].includes(target)) {
        element.classList.add("hidden");
      } else {
        element.classList.remove("hidden");
      }
    });

    if (!canManage()) {
      showView("dashboard");
    }
  }

  /* -------------------- NAVIGATION -------------------- */

  const viewNames = {
    dashboard: "Dashboard",
    students: "Students",
    attendance: "Take Attendance",
    calendar: "Attendance Calendar",
    reports: "Reports & Analytics",
    backup: "Backup & Settings",
    profile: "My Profile"
  };

  function showView(name) {
    if (!viewNames[name]) return;

    if (!canManage() &&
        ["students", "attendance", "backup"].includes(name)) {
      toast("You do not have permission to open this section.");
      return;
    }

    document.querySelectorAll(".view").forEach(view => {
      view.classList.remove("active");
    });

    $(name + "View")?.classList.add("active");

    document.querySelectorAll("[data-view]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.view === name
      );
    });

    $("pageTitle").textContent = viewNames[name];

    if (name === "dashboard") renderDashboard();
    if (name === "students") renderStudents();
    if (name === "attendance") renderAttendance();
    if (name === "calendar") renderCalendar();
    if (name === "reports") renderReports();
    if (name === "profile") updateProfile();

    $("sidebar")?.classList.remove("open");
  }

  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
      showView(button.dataset.view);
    });
  });

  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
      showView(button.dataset.go);
    });
  });

  $("userProfileBtn")?.addEventListener("click", () => {
    showView("profile");
  });

  $("menuBtn")?.addEventListener("click", () => {
    $("sidebar")?.classList.toggle("open");
  });

  /* -------------------- STUDENT MANAGEMENT -------------------- */

  function renderStudents() {
    const query = $("studentSearch").value.toLowerCase();

    const filtered = students.filter(student =>
      String(student.roll).includes(query) ||
      student.name.toLowerCase().includes(query)
    );

    $("studentCount").textContent = students.length;

    $("studentsRows").innerHTML = filtered.length
      ? filtered.map(student => `
        <tr>
          <td>${escapeHTML(student.roll)}</td>
          <td>${escapeHTML(student.name)}</td>
          <td>${escapeHTML(student.parent || "-")}</td>
          <td>${escapeHTML(student.contact || "-")}</td>
          <td>
            <button class="action-btn" data-edit="${student.id}">
              Edit
            </button>
            <button class="action-btn danger" data-delete="${student.id}">
              Delete
            </button>
          </td>
        </tr>
      `).join("")
      : `<tr><td colspan="5" class="empty">No students found.</td></tr>`;

    renderReportStudentOptions();
  }

  $("studentSearch")?.addEventListener("input", renderStudents);

  function openStudentForm(student = null) {
    $("studentFormPanel").classList.remove("hidden");

    $("studentFormTitle").textContent = student
      ? "Edit Student"
      : "Add New Student";

    $("editStudentId").value = student?.id || "";
    $("rollInput").value = student?.roll || "";
    $("nameInput").value = student?.name || "";
    $("parentInput").value = student?.parent || "";
    $("contactInput").value = student?.contact || "";
  }

  function closeStudentForm() {
    $("studentForm").reset();
    $("editStudentId").value = "";
    $("studentFormPanel").classList.add("hidden");
  }

  $("showStudentForm")?.addEventListener("click", () => {
    openStudentForm();
  });

  $("closeStudentForm")?.addEventListener("click", closeStudentForm);
  $("cancelStudent")?.addEventListener("click", closeStudentForm);

  $("studentForm")?.addEventListener("submit", event => {
    event.preventDefault();

    if (!canManage()) return;

    const id = $("editStudentId").value;
    const roll = Number($("rollInput").value);
    const name = $("nameInput").value.trim();

    if (!Number.isInteger(roll) || roll < 1 || !name) {
      toast("Enter a valid roll number and name.");
      return;
    }

    const duplicate = students.find(student =>
      Number(student.roll) === roll && student.id !== id
    );

    if (duplicate) {
      toast("This roll number already exists.");
      return;
    }

    const studentData = {
      id: id || crypto.randomUUID(),
      roll,
      name,
      parent: $("parentInput").value.trim(),
      contact: $("contactInput").value.trim()
    };

    if (id) {
      students = students.map(student =>
        student.id === id ? studentData : student
      );
      toast("Student updated successfully.");
    } else {
      students.push(studentData);
      toast("Student added successfully.");
    }

    students.sort((a, b) => a.roll - b.roll);
    persistData();
    closeStudentForm();
    renderStudents();
    renderDashboard();
  });

  $("studentsRows")?.addEventListener("click", event => {
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;

    if (editId) {
      const student = students.find(item => item.id === editId);
      if (student) openStudentForm(student);
    }

    if (deleteId) {
      const student = students.find(item => item.id === deleteId);
      if (!student) return;

      if (!confirm(`Delete ${student.name}? Their saved attendance entries will also be removed.`)) {
        return;
      }

      students = students.filter(item => item.id !== deleteId);

      Object.keys(records).forEach(date => {
        delete records[date][deleteId];
      });

      persistData();
      renderStudents();
      renderDashboard();
      toast("Student deleted.");
    }
  });

  /* -------------------- ATTENDANCE -------------------- */

  function getDay(date) {
    return records[date] || {};
  }

  function countDay(date) {
    const day = getDay(date);
    const values = students.map(student => day[student.id] || "unmarked");

    return {
      present: values.filter(x => x === "present").length,
      absent: values.filter(x => x === "absent").length,
      leave: values.filter(x => x === "leave").length,
      unmarked: values.filter(x => x === "unmarked").length
    };
  }

  function renderAttendance() {
    const date = $("attendanceDate").value || today();
    $("attendanceDate").value = date;

    const saved = getDay(date);
    attendanceDraft = {};

    students.forEach(student => {
      attendanceDraft[student.id] =
        saved[student.id] || "unmarked";
    });

    renderAttendanceRows();
  }

  function renderAttendanceRows() {
    const rows = $("attendanceRows");

    if (!students.length) {
      rows.innerHTML =
        `<tr><td colspan="5" class="empty">Add students before taking attendance.</td></tr>`;
      updateAttendanceSummary();
      return;
    }

    rows.innerHTML = students.map(student => {
      const status = attendanceDraft[student.id] || "unmarked";

      return `
        <tr>
          <td>${escapeHTML(student.roll)}</td>
          <td>${escapeHTML(student.name)}</td>
          <td colspan="3">
            <select class="status-select"
              data-status="${student.id}"
              aria-label="Attendance for ${escapeHTML(student.name)}">
              <option value="unmarked" ${status === "unmarked" ? "selected" : ""}>Not Marked</option>
              <option value="present" ${status === "present" ? "selected" : ""}>Present</option>
              <option value="absent" ${status === "absent" ? "selected" : ""}>Absent</option>
              <option value="leave" ${status === "leave" ? "selected" : ""}>Leave</option>
            </select>
          </td>
        </tr>
      `;
    }).join("");

    updateAttendanceSummary();
  }

  function updateAttendanceSummary() {
    const values = Object.values(attendanceDraft);

    $("markPresent").textContent =
      values.filter(x => x === "present").length;

    $("markAbsent").textContent =
      values.filter(x => x === "absent").length;

    $("markLeave").textContent =
      values.filter(x => x === "leave").length;

    $("markUnmarked").textContent =
      values.filter(x => x === "unmarked").length;
  }

  $("attendanceRows")?.addEventListener("change", event => {
    const id = event.target.dataset.status;
    if (!id) return;

    attendanceDraft[id] = event.target.value;
    updateAttendanceSummary();
  });

  function setAllAttendance(status) {
    students.forEach(student => {
      attendanceDraft[student.id] = status;
    });

    renderAttendanceRows();
  }

  $("allPresent")?.addEventListener("click", () => {
    setAllAttendance("present");
  });

  $("allAbsent")?.addEventListener("click", () => {
    setAllAttendance("absent");
  });

  $("attendanceDate")?.addEventListener("change", renderAttendance);

  $("saveAttendance")?.addEventListener("click", () => {
    if (!canManage()) return;

    const date = $("attendanceDate").value;

    if (!date || date > today()) {
      toast("Choose a valid date.");
      return;
    }

    if (!students.length) {
      toast("Add students first.");
      return;
    }

    records[date] = { ...attendanceDraft };
    persistData();

    $("saveMessage").textContent =
      "Attendance saved successfully for " + dateLabel(date);

    toast("Attendance saved successfully.");

    renderDashboard();
    renderCalendar();
  });

  /* -------------------- DASHBOARD -------------------- */

  function renderDashboard() {
    const date = today();
    const counts = countDay(date);
    const marked = counts.present + counts.absent + counts.leave;
    const rate = marked
      ? Math.round(counts.present / marked * 100)
      : 0;

    $("todayLabel").textContent = dateLabel(date);
    $("chartDate").textContent = dateLabel(date);

    $("totalStudents").textContent = students.length;
    $("presentToday").textContent = counts.present;
    $("absentToday").textContent = counts.absent;
    $("rateToday").textContent = rate + "%";
    $("presentSub").textContent = counts.leave + " on leave";

    $("chartEmpty").style.display = marked ? "none" : "grid";

    renderChart(counts);
    renderRecentRows();
  }

  function renderChart(counts) {
    const canvas = $("overviewChart");
    if (!canvas || !window.Chart) return;

    if (chart) chart.destroy();

    chart = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: ["Present", "Absent", "Leave", "Unmarked"],
        datasets: [{
          data: [
            counts.present,
            counts.absent,
            counts.leave,
            counts.unmarked
          ],
          backgroundColor: ["#16a34a", "#ef4444", "#f59e0b", "#94a3b8"],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" }
        }
      }
    });
  }

  function renderRecentRows() {
    const dates = Object.keys(records).sort().reverse().slice(0, 7);

    $("recentRows").innerHTML = dates.length
      ? dates.map(date => {
        const c = countDay(date);
        return `
          <tr>
            <td>${dateLabel(date)}</td>
            <td>${c.present}</td>
            <td>${c.absent}</td>
            <td>${c.leave}</td>
            <td>${c.unmarked}</td>
          </tr>
        `;
      }).join("")
      : `<tr><td colspan="5" class="empty">No attendance saved yet.</td></tr>`;
  }

  /* -------------------- CALENDAR -------------------- */

  $("calendarMonth").value = monthNow();

  $("calendarMonth")?.addEventListener("change", renderCalendar);

  function renderCalendar() {
    const month = $("calendarMonth").value || monthNow();
    const [year, monthNumber] = month.split("-").map(Number);

    const firstDay = new Date(year, monthNumber - 1, 1).getDay();
    const days = new Date(year, monthNumber, 0).getDate();

    const headings = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = headings.map(day =>
      `<div class="calendar-heading">${day}</div>`
    ).join("");

    for (let i = 0; i < firstDay; i++) {
      html += `<div class="calendar-day empty-day"></div>`;
    }

    for (let day = 1; day <= days; day++) {
      const date =
        `${year}-${String(monthNumber).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      const hasRecord = !!records[date];

      html += `
        <button type="button"
          class="calendar-day ${hasRecord ? "has-record" : ""} ${date === selectedCalendarDate ? "selected" : ""}"
          data-calendar-date="${date}">
          <span class="calendar-date">${day}</span>
          ${hasRecord ? '<i class="legend-dot present-dot"></i>' : ""}
        </button>
      `;
    }

    $("calendarGrid").innerHTML = html;
    showCalendarDetail(selectedCalendarDate);
  }

  $("calendarGrid")?.addEventListener("click", event => {
    const button = event.target.closest("[data-calendar-date]");
    if (!button) return;

    selectedCalendarDate = button.dataset.calendarDate;
    renderCalendar();
  });

  function showCalendarDetail(date) {
    const day = getDay(date);
    const hasRecord = Object.keys(day).length > 0;

    if (!hasRecord) {
      $("calendarDetail").textContent =
        `${dateLabel(date)}: No attendance record saved.`;
      return;
    }

    const c = countDay(date);

    $("calendarDetail").textContent =
      `${dateLabel(date)} — Present: ${c.present}, Absent: ${c.absent}, Leave: ${c.leave}, Unmarked: ${c.unmarked}`;
  }

  /* -------------------- REPORTS -------------------- */

  function renderReportStudentOptions() {
    const select = $("reportStudent");
    if (!select) return;

    const current = select.value || "all";

    select.innerHTML =
      `<option value="all">All Students</option>` +
      students.map(student =>
        `<option value="${student.id}">${escapeHTML(student.roll)} - ${escapeHTML(student.name)}</option>`
      ).join("");

    select.value = students.some(s => s.id === current)
      ? current
      : "all";
  }

  function getReportData() {
    const from = $("reportFrom").value || "0000-01-01";
    const to = $("reportTo").value || "9999-12-31";
    const selected = $("reportStudent").value || "all";

    const dates = Object.keys(records)
      .filter(date => date >= from && date <= to)
      .sort();

    const selectedStudents = selected === "all"
      ? students
      : students.filter(student => student.id === selected);

    return selectedStudents.map(student => {
      let present = 0;
      let absent = 0;
      let leave = 0;

      dates.forEach(date => {
        const status = records[date]?.[student.id];

        if (status === "present") present++;
        if (status === "absent") absent++;
        if (status === "leave") leave++;
      });

      const marked = present + absent + leave;

      return {
        roll: student.roll,
        name: student.name,
        present,
        absent,
        leave,
        marked,
        rate: marked ? Math.round(present / marked * 100) : 0
      };
    });
  }

  function renderReports() {
    const data = getReportData();

    const sessions = Object.keys(records).filter(date => {
      const from = $("reportFrom").value || "0000-01-01";
      const to = $("reportTo").value || "9999-12-31";
      return date >= from && date <= to;
    });

    const totals = data.reduce((sum, item) => {
      sum.present += item.present;
      sum.absent += item.absent;
      sum.leave += item.leave;
      return sum;
    }, { present: 0, absent: 0, leave: 0 });

    const marked = totals.present + totals.absent + totals.leave;
    const rate = marked
      ? Math.round(totals.present / marked * 100)
      : 0;

    $("reportSessions").textContent = sessions.length;
    $("reportPresent").textContent = totals.present;
    $("reportAbsent").textContent = totals.absent;
    $("reportRate").textContent = rate + "%";

    $("reportRows").innerHTML = data.length
      ? data.map(item => `
        <tr>
          <td>${escapeHTML(item.roll)}</td>
          <td>${escapeHTML(item.name)}</td>
          <td>${item.present}</td>
          <td>${item.absent}</td>
          <td>${item.leave}</td>
          <td>${item.rate}%</td>
        </tr>
      `).join("")
      : `<tr><td colspan="6" class="empty">No report data available.</td></tr>`;
  }

  $("applyReport")?.addEventListener("click", renderReports);

  function renderReportStudentOptionsAndRows() {
    renderReportStudentOptions();
    renderReports();
  }

  /* -------------------- EXPORT CSV -------------------- */

  function exportCSV() {
    const data = getReportData();

    const rows = [
      ["Roll", "Student", "Present", "Absent", "Leave", "Attendance %"],
      ...data.map(item => [
        item.roll, item.name, item.present,
        item.absent, item.leave, item.rate + "%"
      ])
    ];

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")
    ).join("\n");

    downloadFile(
      "\uFEFF" + csv,
      "attendance-report.csv",
      "text/csv;charset=utf-8"
    );
  }

  $("exportCsv")?.addEventListener("click", exportCSV);

  /* -------------------- EXPORT EXCEL -------------------- */

  $("exportExcel")?.addEventListener("click", () => {
    const data = getReportData();

    if (!window.XLSX) {
      toast("Excel library is not available. Check your internet connection.");
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(data.map(item => ({
      Roll: item.roll,
      Student: item.name,
      Present: item.present,
      Absent: item.absent,
      Leave: item.leave,
      "Attendance %": item.rate + "%"
    })));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");
    XLSX.writeFile(workbook, "attendance-report.xlsx");

    toast("Excel report downloaded.");
  });

  /* -------------------- EXPORT PDF -------------------- */

  $("exportPdf")?.addEventListener("click", () => {
    const data = getReportData();

    if (!window.jspdf?.jsPDF) {
      toast("PDF library is not available. Check your internet connection.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    pdf.setFontSize(16);
    pdf.text("Smart Attendance System", 14, 18);

    pdf.setFontSize(10);
    pdf.text("Hutatma Rajguru Mahavidyalaya", 14, 25);
    pdf.text("11th Standard | Science | Division C", 14, 31);

    pdf.autoTable({
      startY: 38,
      head: [[
        "Roll", "Student", "Present",
        "Absent", "Leave", "Attendance %"
      ]],
      body: data.map(item => [
        item.roll, item.name, item.present,
        item.absent, item.leave, item.rate + "%"
      ])
    });

    pdf.save("attendance-report.pdf");
    toast("PDF report downloaded.");
  });

  /* -------------------- FILE DOWNLOAD -------------------- */

  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
  }

  /* -------------------- BACKUP -------------------- */

  $("downloadBackup")?.addEventListener("click", () => {
    if (!isAdmin()) {
      toast("Only Admin can create backups.");
      return;
    }

    const backup = {
      app: "Smart Attendance System",
      version: "4.0",
      createdAt: new Date().toISOString(),
      students,
      records
    };

    downloadFile(
      JSON.stringify(backup, null, 2),
      "smart-attendance-backup.json",
      "application/json"
    );

    toast("Backup downloaded.");
  });

  $("restoreFile")?.addEventListener("change", async event => {
    if (!isAdmin()) {
      toast("Only Admin can restore backups.");
      event.target.value = "";
      return;
    }

    const file = event.target.files[0];
    if (!file) return;

    try {
      const backup = JSON.parse(await file.text());

      if (!Array.isArray(backup.students) ||
          !backup.records ||
          typeof backup.records !== "object" ||
          Array.isArray(backup.records)) {
        throw new Error("Invalid backup file.");
      }

      const validStudents = backup.students.every(student =>
        student &&
        typeof student.id === "string" &&
        Number.isFinite(Number(student.roll)) &&
        typeof student.name === "string"
      );

      if (!validStudents) {
        throw new Error("Student data is invalid.");
      }

      if (!confirm("Restore this backup? Current student and attendance data will be replaced.")) {
        event.target.value = "";
        return;
      }

      students = backup.students;
      records = backup.records;

      persistData();
      renderDashboard();
      renderStudents();
      renderAttendance();
      renderReports();

      toast("Backup restored successfully.");

    } catch (error) {
      toast(error.message || "Unable to restore backup.");
    }

    event.target.value = "";
  });

  /* -------------------- CLEAR DATA -------------------- */

  $("clearData")?.addEventListener("click", () => {
    if (!isAdmin()) {
      toast("Only Admin can clear app data.");
      return;
    }

    if (!confirm("Delete all students and attendance records? This cannot be undone.")) {
      return;
    }

    students = [];
    records = {};

    persistData();

    renderDashboard();
    renderStudents();
    renderAttendance();
    renderCalendar();
    renderReports();

    toast("Student and attendance data cleared.");
  });

  /* -------------------- THEME -------------------- */

  function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");
    localStorage.setItem(STORAGE.theme, theme);

    const icon = theme === "dark" ? "☀" : "☾";
    $("themeBtn").textContent = icon;
  }

  function toggleTheme() {
    const isDark = document.body.classList.contains("dark");
    applyTheme(isDark ? "light" : "dark");
  }

  $("themeBtn")?.addEventListener("click", toggleTheme);
  $("settingsTheme")?.addEventListener("click", toggleTheme);

  /* -------------------- APPLICATION START -------------------- */

  function startApplication() {
    showApp();

    updateProfile();
    applyPermissions();

    $("attendanceDate").value = today();
    $("calendarMonth").value = monthNow();

    renderDashboard();
    renderStudents();
    renderAttendance();
    renderCalendar();
    renderReportStudentOptionsAndRows();

    showView("dashboard");
  }

  /* -------------------- INITIALIZATION -------------------- */

  function initialize() {
    applyTheme(load(STORAGE.theme, "light"));

    if (restoreSession()) {
      startApplication();
    } else {
      showAuth();
      authTab("login");
    }
  }

  initialize();

})();
