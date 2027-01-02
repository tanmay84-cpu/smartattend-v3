
/* =========================================================
   SMART ATTENDANCE SYSTEM V5.0
   PROFESSIONAL NO LOGIN EDITION
   Hutatma Rajguru Mahavidyalaya
   ========================================================= */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const today = () => {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  };

  const monthNow = () => today().slice(0, 7);

  const STORAGE = {
    students: "smartAttendanceStudents",
    records: "smartAttendanceRecords",
    theme: "smartAttendanceTheme",
    settings: "smartAttendanceSettings"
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

  let students = load(STORAGE.students, []);
  let records = load(STORAGE.records, {});
  let settings = load(STORAGE.settings, {
    college: "Hutatma Rajguru Mahavidyalaya",
    standard: "11th Standard",
    stream: "Science",
    division: "C"
  });

  let chart = null;
  let attendanceDraft = {};
  let selectedCalendarDate = today();

  /* ---------------- HELPERS ---------------- */

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  function toast(message) {
    const element = $("toast");
    if (!element) return;

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
      element.classList.remove("show");
    }, 3000);
  }

  function dateLabel(date) {
    if (!date) return "";

    return new Date(date + "T00:00:00")
      .toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
  }

  function persistData() {
    save(STORAGE.students, students);
    save(STORAGE.records, records);
  }

  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------------- APPLICATION START ---------------- */

  function showApp() {
    $("authScreen")?.classList.add("hidden");
    $("appShell")?.classList.remove("hidden");
  }

  function startApplication() {
    showApp();

    if ($("attendanceDate")) {
      $("attendanceDate").value = today();
    }

    if ($("calendarMonth")) {
      $("calendarMonth").value = monthNow();
    }

    renderDashboard();
    renderStudents();
    renderAttendance();
    renderCalendar();
    renderReportStudentOptions();
    renderReports();

    showView("dashboard");
  }

  /* ---------------- NAVIGATION ---------------- */

  const viewNames = {
    dashboard: "Dashboard",
    students: "Students",
    attendance: "Take Attendance",
    calendar: "Attendance Calendar",
    reports: "Reports & Analytics",
    backup: "Backup & Settings",
    profile: "Settings"
  };

  function showView(name) {
    if (!viewNames[name]) return;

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

    if ($("pageTitle")) {
      $("pageTitle").textContent = viewNames[name];
    }

    if (name === "dashboard") renderDashboard();
    if (name === "students") renderStudents();
    if (name === "attendance") renderAttendance();
    if (name === "calendar") renderCalendar();
    if (name === "reports") renderReports();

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

  $("menuBtn")?.addEventListener("click", () => {
    $("sidebar")?.classList.toggle("open");
  });

  /* ---------------- STUDENT MANAGEMENT ---------------- */

  function renderStudents() {
    const query = ($("studentSearch")?.value || "").toLowerCase();

    const filtered = students.filter(student =>
      String(student.roll).includes(query) ||
      student.name.toLowerCase().includes(query)
    );

    if ($("studentCount")) {
      $("studentCount").textContent = students.length;
    }

    if ($("studentsRows")) {
      $("studentsRows").innerHTML = filtered.length
        ? filtered.map(student => `
          <tr>
            <td>${escapeHTML(student.roll)}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(student.parent || "-")}</td>
            <td>${escapeHTML(student.contact || "-")}</td>
            <td>
              <button class="action-btn" data-edit="${escapeHTML(student.id)}">Edit</button>
              <button class="action-btn danger" data-delete="${escapeHTML(student.id)}">Delete</button>
            </td>
          </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty">No students found.</td></tr>`;
    }

    renderReportStudentOptions();
  }

  $("studentSearch")?.addEventListener("input", renderStudents);

  function openStudentForm(student = null) {
    $("studentFormPanel")?.classList.remove("hidden");

    if ($("studentFormTitle")) {
      $("studentFormTitle").textContent =
        student ? "Edit Student" : "Add New Student";
    }

    $("editStudentId").value = student?.id || "";
    $("rollInput").value = student?.roll || "";
    $("nameInput").value = student?.name || "";
    $("parentInput").value = student?.parent || "";
    $("contactInput").value = student?.contact || "";
  }

  function closeStudentForm() {
    $("studentForm")?.reset();
    $("editStudentId").value = "";
    $("studentFormPanel")?.classList.add("hidden");
  }

  $("showStudentForm")?.addEventListener("click", () => openStudentForm());
  $("closeStudentForm")?.addEventListener("click", closeStudentForm);
  $("cancelStudent")?.addEventListener("click", closeStudentForm);

  $("studentForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const id = $("editStudentId").value;
    const roll = Number($("rollInput").value);
    const name = $("nameInput").value.trim();

    if (!Number.isInteger(roll) || roll < 1 || !name) {
      toast("Enter a valid roll number and name.");
      return;
    }

    if (students.some(s =>
      Number(s.roll) === roll && s.id !== id
    )) {
      toast("This roll number already exists.");
      return;
    }

    const student = {
      id: id || crypto.randomUUID(),
      roll,
      name,
      parent: $("parentInput").value.trim(),
      contact: $("contactInput").value.trim()
    };

    if (id) {
      students = students.map(s => s.id === id ? student : s);
      toast("Student updated.");
    } else {
      students.push(student);
      toast("Student added.");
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
      const student = students.find(s => s.id === editId);
      if (student) openStudentForm(student);
    }

    if (deleteId) {
      const student = students.find(s => s.id === deleteId);
      if (!student) return;

      if (!confirm(`Delete ${student.name} and their attendance records?`)) {
        return;
      }

      students = students.filter(s => s.id !== deleteId);

      Object.keys(records).forEach(date => {
        delete records[date][deleteId];
      });

      persistData();
      renderStudents();
      renderDashboard();
      renderCalendar();

      toast("Student deleted.");
    }
  });

  /* ---------------- ATTENDANCE ---------------- */

  function getDay(date) {
    return records[date] || {};
  }

  function countDay(date) {
    const day = getDay(date);
    const values = students.map(s => day[s.id] || "unmarked");

    return {
      present: values.filter(x => x === "present").length,
      absent: values.filter(x => x === "absent").length,
      leave: values.filter(x => x === "leave").length,
      unmarked: values.filter(x => x === "unmarked").length
    };
  }

  function renderAttendance() {
    const date = $("attendanceDate")?.value || today();

    if ($("attendanceDate")) {
      $("attendanceDate").value = date;
    }

    const saved = getDay(date);
    attendanceDraft = {};

    students.forEach(student => {
      attendanceDraft[student.id] =
        saved[student.id] || "unmarked";
    });

    renderAttendanceRows();
  }

  function renderAttendanceRows() {
    if (!$("attendanceRows")) return;

    if (!students.length) {
      $("attendanceRows").innerHTML =
        `<tr><td colspan="5" class="empty">Add students first.</td></tr>`;
      updateAttendanceSummary();
      return;
    }

    $("attendanceRows").innerHTML = students.map(student => {
      const status = attendanceDraft[student.id] || "unmarked";

      return `
        <tr>
          <td>${escapeHTML(student.roll)}</td>
          <td>${escapeHTML(student.name)}</td>
          <td colspan="3">
            <select class="status-select" data-status="${escapeHTML(student.id)}">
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

    if ($("markPresent")) {
      $("markPresent").textContent =
        values.filter(x => x === "present").length;
    }

    if ($("markAbsent")) {
      $("markAbsent").textContent =
        values.filter(x => x === "absent").length;
    }

    if ($("markLeave")) {
      $("markLeave").textContent =
        values.filter(x => x === "leave").length;
    }

    if ($("markUnmarked")) {
      $("markUnmarked").textContent =
        values.filter(x => x === "unmarked").length;
    }
  }

  $("attendanceRows")?.addEventListener("change", event => {
    const id = event.target.dataset.status;
    if (!id) return;

    attendanceDraft[id] = event.target.value;
    updateAttendanceSummary();
  });

  function setAllAttendance(status) {
    students.forEach(s => {
      attendanceDraft[s.id] = status;
    });

    renderAttendanceRows();
  }

  $("allPresent")?.addEventListener("click", () => setAllAttendance("present"));
  $("allAbsent")?.addEventListener("click", () => setAllAttendance("absent"));
  $("attendanceDate")?.addEventListener("change", renderAttendance);

  $("saveAttendance")?.addEventListener("click", () => {
    const date = $("attendanceDate").value;

    if (!date || date > today()) {
      toast("Choose a valid date.");
      return;
    }

    if (!students.length) {
      toast("Add students first.");
      return;
    }

    if (Object.values(attendanceDraft).includes("unmarked")) {
      if (!confirm("Some students are unmarked. Save anyway?")) return;
    }

    records[date] = { ...attendanceDraft };

    persistData();

    if ($("saveMessage")) {
      $("saveMessage").textContent =
        "Attendance saved for " + dateLabel(date);
    }

    toast("Attendance saved.");
    renderDashboard();
    renderCalendar();
  });

  /* ---------------- DASHBOARD ---------------- */

  function renderDashboard() {
    const counts = countDay(today());
    const marked = counts.present + counts.absent + counts.leave;
    const rate = marked
      ? Math.round(counts.present / marked * 100)
      : 0;

    const values = {
      todayLabel: dateLabel(today()),
      chartDate: dateLabel(today()),
      totalStudents: students.length,
      presentToday: counts.present,
      absentToday: counts.absent,
      rateToday: rate + "%",
      presentSub: counts.leave + " on leave"
    };

    Object.entries(values).forEach(([id, value]) => {
      if ($(id)) $(id).textContent = value;
    });

    if ($("chartEmpty")) {
      $("chartEmpty").style.display = marked ? "none" : "grid";
    }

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
          backgroundColor: [
            "#16a34a", "#ef4444", "#f59e0b", "#94a3b8"
          ],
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
    if (!$("recentRows")) return;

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

  /* ---------------- CALENDAR ---------------- */

  if ($("calendarMonth")) {
    $("calendarMonth").value = monthNow();
  }

  $("calendarMonth")?.addEventListener("change", renderCalendar);

  function renderCalendar() {
    if (!$("calendarGrid")) return;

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
    if (!$("calendarDetail")) return;

    if (!Object.keys(getDay(date)).length) {
      $("calendarDetail").textContent =
        `${dateLabel(date)}: No attendance record saved.`;
      return;
    }

    const c = countDay(date);

    $("calendarDetail").textContent =
      `${dateLabel(date)} — Present: ${c.present}, Absent: ${c.absent}, Leave: ${c.leave}, Unmarked: ${c.unmarked}`;
  }

  /* ---------------- REPORTS ---------------- */

  function renderReportStudentOptions() {
    const select = $("reportStudent");
    if (!select) return;

    const current = select.value || "all";

    select.innerHTML =
      `<option value="all">All Students</option>` +
      students.map(s =>
        `<option value="${escapeHTML(s.id)}">${escapeHTML(s.roll)} - ${escapeHTML(s.name)}</option>`
      ).join("");

    select.value = students.some(s => s.id === current)
      ? current
      : "all";
  }

  function getReportData() {
    const from = $("reportFrom")?.value || "0000-01-01";
    const to = $("reportTo")?.value || "9999-12-31";
    const selected = $("reportStudent")?.value || "all";

    const dates = Object.keys(records)
      .filter(date => date >= from && date <= to)
      .sort();

    const selectedStudents = selected === "all"
      ? students
      : students.filter(s => s.id === selected);

    return selectedStudents.map(student => {
      let present = 0, absent = 0, leave = 0;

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
    if (!$("reportRows")) return;

    const data = getReportData();

    const from = $("reportFrom")?.value || "0000-01-01";
    const to = $("reportTo")?.value || "9999-12-31";

    const sessions = Object.keys(records)
      .filter(date => date >= from && date <= to);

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

    if ($("reportSessions")) $("reportSessions").textContent = sessions.length;
    if ($("reportPresent")) $("reportPresent").textContent = totals.present;
    if ($("reportAbsent")) $("reportAbsent").textContent = totals.absent;
    if ($("reportRate")) $("reportRate").textContent = rate + "%";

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
  $("reportStudent")?.addEventListener("change", renderReports);
  $("reportFrom")?.addEventListener("change", renderReports);
  $("reportTo")?.addEventListener("change", renderReports);

  /* ---------------- CSV EXPORT ---------------- */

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

    toast("CSV downloaded.");
  }

  $("exportCsv")?.addEventListener("click", exportCSV);

  /* ---------------- EXCEL EXPORT ---------------- */

  $("exportExcel")?.addEventListener("click", () => {
    if (!window.XLSX) {
      toast("Excel library unavailable.");
      return;
    }

    const data = getReportData();

    const worksheet = XLSX.utils.json_to_sheet(data.map(item => ({
      Roll: item.roll,
      Student: item.name,
      Present: item.present,
      Absent: item.absent,
      Leave: item.leave,
      "Attendance %": item.rate + "%"
    })));

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook, worksheet, "Attendance"
    );

    XLSX.writeFile(workbook, "attendance-report.xlsx");
    toast("Excel downloaded.");
  });

  /* ---------------- PDF EXPORT ---------------- */

  $("exportPdf")?.addEventListener("click", () => {
    if (!window.jspdf?.jsPDF) {
      toast("PDF library unavailable.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    const data = getReportData();

    pdf.setFontSize(16);
    pdf.text("Smart Attendance System", 14, 18);

    pdf.setFontSize(10);
    pdf.text(settings.college, 14, 25);
    pdf.text(
      `${settings.standard} | ${settings.stream} | Division ${settings.division}`,
      14, 31
    );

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
    toast("PDF downloaded.");
  });

  /* ---------------- PRINT REPORT ---------------- */

  $("printReport")?.addEventListener("click", () => {
    window.print();
  });

  /* ---------------- BACKUP ---------------- */

  $("downloadBackup")?.addEventListener("click", () => {
    const backup = {
      app: "Smart Attendance System",
      version: "5.0",
      createdAt: new Date().toISOString(),
      settings,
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

      const valid = backup.students.every(s =>
        s && typeof s.id === "string" &&
        Number.isFinite(Number(s.roll)) &&
        typeof s.name === "string"
      );

      if (!valid) throw new Error("Invalid student data.");

      if (!confirm("Replace current data with this backup?")) return;

      students = backup.students;
      records = backup.records;

      if (backup.settings) settings = backup.settings;

      persistData();
      save(STORAGE.settings, settings);

      renderDashboard();
      renderStudents();
      renderAttendance();
      renderCalendar();
      renderReports();

      toast("Backup restored.");

    } catch (error) {
      toast(error.message || "Restore failed.");
    } finally {
      event.target.value = "";
    }
  });

  /* ---------------- CLEAR DATA ---------------- */

  $("clearData")?.addEventListener("click", () => {
    if (!confirm("Delete all students and attendance records?")) return;

    students = [];
    records = {};

    persistData();

    renderDashboard();
    renderStudents();
    renderAttendance();
    renderCalendar();
    renderReports();

    toast("All attendance data cleared.");
  });

  /* ---------------- THEME ---------------- */

  function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");

    localStorage.setItem(STORAGE.theme, theme);

    if ($("themeBtn")) {
      $("themeBtn").textContent =
        theme === "dark" ? "☀" : "☾";
    }
  }

  function toggleTheme() {
    applyTheme(
      document.body.classList.contains("dark")
        ? "light"
        : "dark"
    );
  }

  $("themeBtn")?.addEventListener("click", toggleTheme);
  $("settingsTheme")?.addEventListener("click", toggleTheme);

  /* ---------------- AUTO SAVE / STORAGE STATUS ---------------- */

  window.addEventListener("beforeunload", persistData);

  window.addEventListener("storage", event => {
    if (
      event.key === STORAGE.students ||
      event.key === STORAGE.records
    ) {
      students = load(STORAGE.students, []);
      records = load(STORAGE.records, {});

      renderDashboard();
      renderStudents();
      renderAttendance();
      renderCalendar();
      renderReports();
    }
  });

  /* ---------------- INITIALIZE ---------------- */

  function initialize() {
    applyTheme(load(STORAGE.theme, "light"));
    startApplication();
  }

  initialize();

})();
