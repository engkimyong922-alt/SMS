// ==========================================
// 1. DATABASE - BROWSER LOCAL STORAGE
// ==========================================

const STORAGE_KEY = "eduManageData";

const defaultData = {
  students: [],
  teachers: [],
  courses: [],
  classes: [],
  attendance: {},
  settings: {
    schoolName: "My School",
    adminName: "Administrator",
  },
};

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(defaultData);

    const data = JSON.parse(saved);

    return {
      ...defaultData,
      ...data,
      students: Array.isArray(data.students) ? data.students : [],
      teachers: Array.isArray(data.teachers) ? data.teachers : [],
      courses: Array.isArray(data.courses) ? data.courses : [],
      classes: Array.isArray(data.classes) ? data.classes : [],
      attendance: data.attendance || {},
      settings: { ...defaultData.settings, ...data.settings },
    };
  } catch (error) {
    console.error("Could not load saved data:", error);
    return structuredClone(defaultData);
  }
}

let db = loadData();

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function makeId(prefix) {
  return (
    prefix +
    "-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

// ==========================================
// 2. GENERAL FUNCTIONS
// ==========================================

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2500);
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

document.getElementById("todayDate").textContent =
  new Date().toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

// ==========================================
// 3. PAGE NAVIGATION
// ==========================================

function openPage(pageName) {
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageName);

  if (!selectedPage) return;

  selectedPage.classList.add("active");

  document.querySelectorAll(".nav-link[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  document.getElementById("pageName").textContent =
    pageName.charAt(0).toUpperCase() + pageName.slice(1);

  document.querySelector(".sidebar").classList.remove("open");

  renderAll();
}

document.querySelectorAll(".nav-link[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-goto]").forEach((button) => {
  button.addEventListener("click", () => {
    openPage(button.dataset.goto);
  });
});

document.getElementById("menuToggle").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("open");
});

// ==========================================
// 4. DASHBOARD
// ==========================================

function renderDashboard() {
  document.getElementById("totalStudents").textContent = db.students.length;

  document.getElementById("totalTeachers").textContent = db.teachers.length;

  document.getElementById("totalCourses").textContent = db.courses.length;

  document.getElementById("totalClasses").textContent = db.classes.length;

  const recent = [...db.students].slice(-5).reverse();

  document.getElementById("recentStudents").innerHTML = recent.length
    ? recent
        .map(
          (student) => `
            <tr>
                <td>${escapeHTML(student.id)}</td>
                <td>${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.email)}</td>
                <td>${escapeHTML(student.className)}</td>
            </tr>
        `,
        )
        .join("")
    : `<tr><td colspan="4" class="empty-row">
            No students registered yet.
           </td></tr>`;

  const records = Object.values(db.attendance[getToday()] || {});

  const counts = {
    Present: 0,
    Absent: 0,
    Late: 0,
  };

  records.forEach((record) => {
    if (counts[record.status] !== undefined) {
      counts[record.status]++;
    }
  });

  document.getElementById("attendanceOverview").innerHTML = `
        <div>Present<strong>${counts.Present}</strong></div>
        <div>Absent<strong>${counts.Absent}</strong></div>
        <div>Late<strong>${counts.Late}</strong></div>
    `;
}

// ==========================================
// 5. CRUD CONFIGURATION
// ==========================================

const configurations = {
  students: {
    title: "Student",
    prefix: "STU",
    table: "studentTable",
    search: "studentSearch",
    fields: [
      { key: "name", label: "Full Name", required: true },
      {
        key: "gender",
        label: "Gender",
        type: "select",
        options: ["Male", "Female", "Other"],
        required: true,
      },
      { key: "dob", label: "Date of Birth", type: "date" },
      { key: "email", label: "Email", type: "email" },
      { key: "phone", label: "Phone Number" },
      { key: "address", label: "Address" },
      { key: "className", label: "Class" },
      { key: "enrollment", label: "Enrollment Date", type: "date" },
    ],
    columns: ["id", "name", "gender", "email", "phone", "className"],
  },

  teachers: {
    title: "Teacher",
    prefix: "TCH",
    table: "teachersTable",
    search: "teachersSearch",
    fields: [
      { key: "name", label: "Full Name", required: true },
      { key: "email", label: "Email", type: "email" },
      { key: "phone", label: "Phone Number" },
      { key: "subject", label: "Subject" },
    ],
    columns: ["id", "name", "email", "phone", "subject"],
  },

  courses: {
    title: "Course",
    prefix: "CRS",
    table: "coursesTable",
    fields: [
      { key: "name", label: "Course Name", required: true },
      { key: "code", label: "Course Code", required: true },
      { key: "duration", label: "Duration" },
    ],
    columns: ["id", "name", "code", "duration"],
  },

  classes: {
    title: "Class",
    prefix: "CLS",
    table: "classesTable",
    fields: [
      { key: "name", label: "Class Name", required: true },
      { key: "room", label: "Room Number" },
      { key: "year", label: "Academic Year" },
    ],
    columns: ["id", "name", "room", "year"],
  },
};

// ==========================================
// 6. ADD / EDIT FORM MODAL
// ==========================================

const modal = document.getElementById("modal");
const form = document.getElementById("recordForm");

let currentType = "";
let editingId = null;

function openForm(type, id = null) {
  currentType = type;
  editingId = id;

  const config = configurations[type];
  const record = id ? db[type].find((item) => item.id === id) : {};

  if (!config || (id && !record)) return;

  document.getElementById("modalTitle").textContent =
    `${id ? "Edit" : "Add"} ${config.title}`;

  document.getElementById("formFields").innerHTML = config.fields
    .map((field) => {
      const value = record[field.key] || "";
      const required = field.required ? "required" : "";
      const full = ["address"].includes(field.key) ? "full" : "";

      let control;

      if (field.type === "select") {
        control = `
                    <select name="${field.key}" ${required}>
                        <option value="">Select ${field.label}</option>
                        ${field.options
                          .map(
                            (option) => `
                            <option value="${escapeHTML(option)}"
                                ${value === option ? "selected" : ""}>
                                ${escapeHTML(option)}
                            </option>
                        `,
                          )
                          .join("")}
                    </select>
                `;
      } else {
        control = `
                    <input
                        type="${field.type || "text"}"
                        name="${field.key}"
                        value="${escapeHTML(value)}"
                        placeholder="Enter ${escapeHTML(field.label)}"
                        ${required}
                    >
                `;
      }

      return `
                <div class="form-field ${full}">
                    <label>${escapeHTML(field.label)}</label>
                    ${control}
                </div>
            `;
    })
    .join("");

  modal.classList.add("show");
}

function closeForm() {
  modal.classList.remove("show");
  form.reset();
  editingId = null;
}

document.getElementById("addStudentBtn").addEventListener("click", () => {
  openForm("students");
});

document.querySelectorAll("[data-add]").forEach((button) => {
  button.addEventListener("click", () => {
    openForm(button.dataset.add);
  });
});

document.getElementById("closeModal").addEventListener("click", closeForm);
document.getElementById("cancelModal").addEventListener("click", closeForm);

modal.addEventListener("click", (event) => {
  if (event.target === modal) closeForm();
});

// ==========================================
// 7. CREATE AND UPDATE RECORDS
// ==========================================

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const config = configurations[currentType];
  const formData = new FormData(form);
  const record = {};

  config.fields.forEach((field) => {
    record[field.key] = String(formData.get(field.key) || "").trim();
  });

  if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
    showToast("Please enter a valid email address.");
    return;
  }

  if (
    currentType === "students" &&
    record.className &&
    !db.classes.some((item) => item.name === record.className)
  ) {
    showToast("Please create this class first.");
    return;
  }

  if (editingId) {
    const index = db[currentType].findIndex((item) => item.id === editingId);

    if (index === -1) return;

    db[currentType][index] = {
      ...db[currentType][index],
      ...record,
    };

    showToast(`${config.title} updated successfully!`);
  } else {
    record.id = makeId(config.prefix);
    record.createdAt = new Date().toISOString();

    db[currentType].push(record);

    showToast(`${config.title} added successfully!`);
  }

  saveData();
  closeForm();
  renderAll();
});

// ==========================================
// 8. DISPLAY RECORDS
// ==========================================

function renderTable(type, searchText = "") {
  const config = configurations[type];
  const table = document.getElementById(config.table);

  if (!table) return;

  let records = [...db[type]];

  if (searchText) {
    records = records.filter((record) =>
      Object.values(record).some((value) =>
        String(value).toLowerCase().includes(searchText.toLowerCase()),
      ),
    );
  }

  if (type === "students") {
    const gender = document.getElementById("studentFilter").value;

    if (gender) {
      records = records.filter((student) => student.gender === gender);
    }
  }

  if (!records.length) {
    table.innerHTML = `
            <tr><td colspan="${config.columns.length + 1}"
                class="empty-row">No records found.</td></tr>
        `;
    return;
  }

  table.innerHTML = records
    .map(
      (record) => `
        <tr>
            ${config.columns
              .map(
                (column) => `
                <td>${escapeHTML(record[column])}</td>
            `,
              )
              .join("")}
            <td>
                <button class="action-btn edit-btn"
                    data-edit="${escapeHTML(record.id)}"
                    data-type="${type}">Edit</button>
                <button class="action-btn delete-btn"
                    data-delete="${escapeHTML(record.id)}"
                    data-type="${type}">Delete</button>
            </td>
        </tr>
    `,
    )
    .join("");
}

// ==========================================
// 9. EDIT AND DELETE
// ==========================================

document.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    openForm(editButton.dataset.type, editButton.dataset.edit);
  }

  if (deleteButton) {
    const type = deleteButton.dataset.type;
    const id = deleteButton.dataset.delete;

    const config = configurations[type];

    if (!confirm(`Are you sure you want to delete this ${config.title}?`)) {
      return;
    }

    db[type] = db[type].filter((item) => item.id !== id);

    if (type === "students") {
      Object.keys(db.attendance).forEach((date) => {
        delete db.attendance[date][id];
      });
    }

    saveData();
    renderAll();
    showToast(`${config.title} deleted successfully!`);
  }
});

// ==========================================
// 10. SEARCH
// ==========================================

document.getElementById("studentSearch").addEventListener("input", (event) => {
  renderTable("students", event.target.value);
});

document.getElementById("studentFilter").addEventListener("change", () => {
  renderTable("students", document.getElementById("studentSearch").value);
});

document.getElementById("teachersSearch").addEventListener("input", (event) => {
  renderTable("teachers", event.target.value);
});

// ==========================================
// 11. ATTENDANCE MANAGEMENT
// ==========================================

const attendanceDate = document.getElementById("attendanceDate");
attendanceDate.value = getToday();

function renderAttendance() {
  const date = attendanceDate.value;
  const records = db.attendance[date] || {};

  const table = document.getElementById("attendanceTable");

  if (!db.students.length) {
    table.innerHTML = `
            <tr><td colspan="4" class="empty-row">
                Add students before recording attendance.
            </td></tr>
        `;
    return;
  }

  table.innerHTML = db.students
    .map((student) => {
      const currentStatus = records[student.id]?.status || "Present";

      return `
            <tr>
                <td>${escapeHTML(student.id)}</td>
                <td>${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.className)}</td>
                <td>
                    <select data-attendance="${escapeHTML(student.id)}">
                        ${["Present", "Absent", "Late"]
                          .map(
                            (status) => `
                            <option value="${status}"
                                ${currentStatus === status ? "selected" : ""}>
                                ${status}
                            </option>
                        `,
                          )
                          .join("")}
                    </select>
                </td>
            </tr>
        `;
    })
    .join("");
}

attendanceDate.addEventListener("change", renderAttendance);

document.getElementById("saveAttendance").addEventListener("click", () => {
  const date = attendanceDate.value;

  if (!date) {
    showToast("Please select an attendance date.");
    return;
  }

  const records = {};

  document.querySelectorAll("[data-attendance]").forEach((select) => {
    const studentId = select.dataset.attendance;

    records[studentId] = {
      status: select.value,
    };
  });

  db.attendance[date] = records;

  saveData();
  renderAll();
  showToast("Attendance saved successfully!");
});

// ==========================================
// 12. REPORTS AND CSV EXPORT
// ==========================================

function renderReports() {
  const records = Object.values(db.attendance[getToday()] || {});

  const counts = {
    Present: 0,
    Absent: 0,
    Late: 0,
  };

  records.forEach((record) => {
    if (counts[record.status] !== undefined) {
      counts[record.status]++;
    }
  });

  document.getElementById("reportStudents").textContent = db.students.length;

  document.getElementById("reportPresent").textContent = counts.Present;

  document.getElementById("reportAbsent").textContent = counts.Absent;

  document.getElementById("reportLate").textContent = counts.Late;

  document.getElementById("reportSummary").textContent =
    `The system currently has ${db.students.length} students, ` +
    `${db.teachers.length} teachers, ${db.courses.length} courses, ` +
    `and ${db.classes.length} classes.`;
}

document.getElementById("exportReport").addEventListener("click", () => {
  const columns = [
    "id",
    "name",
    "gender",
    "dob",
    "email",
    "phone",
    "address",
    "className",
    "enrollment",
  ];

  const rows = db.students.map((student) =>
    columns
      .map((column) => `"${String(student[column] || "").replace(/"/g, '""')}"`)
      .join(","),
  );

  const csv = [columns.join(","), ...rows].join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "student-report.csv";
  link.click();

  URL.revokeObjectURL(url);
  showToast("Student report exported!");
});

// ==========================================
// 13. SETTINGS
// ==========================================

function renderSettings() {
  document.getElementById("schoolName").value = db.settings.schoolName;

  document.getElementById("adminName").value = db.settings.adminName;

  document.querySelector(".admin-profile strong").textContent =
    db.settings.adminName;
}

document.getElementById("saveSettings").addEventListener("click", () => {
  db.settings.schoolName = document.getElementById("schoolName").value.trim();

  db.settings.adminName = document.getElementById("adminName").value.trim();

  saveData();
  renderSettings();

  showToast("Settings saved successfully!");
});

document.getElementById("clearData").addEventListener("click", () => {
  if (
    !confirm(
      "This will permanently clear all saved application data in this browser. Continue?",
    )
  ) {
    return;
  }

  db = structuredClone(defaultData);
  saveData();
  renderAll();

  document.getElementById("studentSearch").value = "";
  document.getElementById("studentFilter").value = "";
  document.getElementById("teachersSearch").value = "";

  showToast("Application data cleared.");
});

// ==========================================
// 14. RENDER EVERYTHING
// ==========================================

function renderAll() {
  renderDashboard();

  Object.keys(configurations).forEach((type) => {
    const search =
      type === "students"
        ? document.getElementById("studentSearch").value
        : type === "teachers"
          ? document.getElementById("teachersSearch").value
          : "";

    renderTable(type, search);
  });

  renderAttendance();
  renderReports();
  renderSettings();
}

// ==========================================
// 15. START APPLICATION
// ==========================================

renderAll();
