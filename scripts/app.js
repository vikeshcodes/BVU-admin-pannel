const API_BASE_URL = window.BVU_CONFIG.API_BASE_URL;
const tokenKey = "bvu_admin_token";

const state = {
  token: localStorage.getItem(tokenKey) || "",
  user: null,
  subjects: []
};

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date(value))
    : "Never logged in";

const request = async (path, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
};

const showToast = (message) => {
  const stack = document.getElementById("toast-stack");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
};

const setToken = (token) => {
  state.token = token;
  if (token) {
    localStorage.setItem(tokenKey, token);
  } else {
    localStorage.removeItem(tokenKey);
  }
};

const renderAdminProfile = () => {
  const element = document.getElementById("admin-profile-chip");
  if (!element || !state.user) {
    return;
  }

  element.innerHTML = `
    <strong>${state.user.name || "Admin"}</strong>
    <span>${(state.user.role || "admin").toUpperCase()} • ${state.user.email || state.user.mobile || "No contact"}</span>
    <span>${state.user.prn}</span>
  `;
};

const renderStats = (data) => {
  const totals = data.totals || {};
  document.getElementById("analytics-stats").innerHTML = [
    ["Users", totals.users || 0],
    ["Notes", totals.notes || 0],
    ["Assignments", totals.assignments || 0],
    ["Pending approvals", totals.pendingApprovals || 0]
  ]
    .map(
      ([label, value]) => `
        <article class="stat">
          <span>${label}</span>
          <strong>${value}</strong>
        </article>
      `
    )
    .join("");
};

const renderAccessRequests = (requests) => {
  document.getElementById("access-requests").innerHTML = requests.length
    ? requests
        .map(
          (request) => `
            <article class="list-item">
              <div>
                <p class="item-title">${request.prn} • ${request.name || "Unknown student"}</p>
                <p class="muted">${request.email || request.mobile || "No contact supplied"} • Semester ${request.semester || "-"}</p>
                <p class="muted">Requested ${formatDate(request.updatedAt || request.createdAt)}</p>
              </div>
              <form class="inline-form" data-review-id="${request._id}">
                <input type="text" name="name" placeholder="Verified name" />
                <input type="tel" name="mobile" placeholder="Verified mobile" />
                <input type="email" name="email" placeholder="Verified email" />
                <input type="number" name="semester" min="1" max="8" placeholder="Sem" />
                <button class="button button--ghost" name="decision" value="approved">Approve</button>
                <button class="button button--ghost" name="decision" value="rejected">Reject</button>
              </form>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No pending access requests.</p>`;
};

const renderUsers = (users) => {
  document.getElementById("user-list").innerHTML = users.length
    ? users
        .map(
          (user) => `
            <article class="list-item">
              <div>
                <p class="item-title">${user.name}</p>
                <p class="muted">${user.prn} • ${user.email || user.mobile || "No contact"} • ${user.role}</p>
                <p class="muted">Last login: ${formatDate(user.lastLoginAt)}</p>
              </div>
              <select data-role-user="${user._id}">
                <option value="student" ${user.role === "student" ? "selected" : ""}>Student</option>
                <option value="cr" ${user.role === "cr" ? "selected" : ""}>CR</option>
                <option value="admin" ${user.role === "admin" ? "selected" : ""}>Admin</option>
              </select>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No users found.</p>`;
};

const renderSubjects = (subjects) => {
  document.getElementById("subject-list").innerHTML = subjects.length
    ? subjects
        .map(
          (subject) => `
            <article class="list-item">
              <div>
                <p class="item-title">${subject.name}</p>
                <p class="muted">${subject.code || "No code"} • Semester ${subject.semester} • ${subject.department}</p>
              </div>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No subjects added yet.</p>`;
};

const populateSubjectInputs = (subjects) => {
  state.subjects = subjects;
  const options = ['<option value="">Select subject</option>']
    .concat(
      subjects.map(
        (subject) =>
          `<option value="${subject._id}">${subject.name} • Sem ${subject.semester}${subject.code ? ` • ${subject.code}` : ""}</option>`
      )
    )
    .join("");

  ["admin-note-subject", "admin-assignment-subject", "admin-practical-subject"].forEach((id) => {
    const element = document.getElementById(id);
    if (element) {
      element.innerHTML = options;
    }
  });
};

const renderRecentNotes = (notes) => {
  document.getElementById("admin-note-list").innerHTML = notes.length
    ? notes
        .map(
          (note) => `
            <article class="list-item">
              <div>
                <p class="item-title">${note.title}</p>
                <p class="muted">${note.subjectId?.name || "Subject"} • ${note.unit || "General"} • ${note.verificationStatus || "unverified"}</p>
                <p class="muted">${note.originalFilename || "PDF note"} • ${formatDate(note.createdAt)}</p>
              </div>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No notes published yet.</p>`;
};

const renderRecentAcademicItems = (items) => {
  document.getElementById("admin-assignment-list").innerHTML = items.length
    ? items
        .map(
          (item) => `
            <article class="list-item">
              <div>
                <p class="item-title">${item.title}</p>
                <p class="muted">${item.subjectId?.name || "Subject"} • ${item.type} • ${item.unit || "General"}</p>
                <p class="muted">Due ${formatDate(item.dueDate)}${item.originalFilename ? ` • ${item.originalFilename}` : ""}</p>
              </div>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No assignments or practicals published yet.</p>`;
};

const renderNoteVerificationQueue = (notes) => {
  document.getElementById("note-verification-list").innerHTML = notes.length
    ? notes
        .map(
          (note) => `
            <article class="list-item">
              <div>
                <p class="item-title">${note.title}</p>
                <p class="muted">${note.subjectId?.name || "Subject"} • ${note.unit || "General"} • uploaded by ${note.uploadedBy?.name || "Unknown user"}</p>
                <p class="muted">${note.originalFilename || "PDF note"} • ${formatDate(note.createdAt)}</p>
              </div>
              <div class="inline-actions">
                <button class="button button--ghost" data-note-action="verify" data-note-id="${note._id}">Verify</button>
                <button class="button button--ghost" data-note-action="mark-inappropriate" data-note-id="${note._id}">Mark inappropriate</button>
              </div>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No notes waiting for verification.</p>`;
};

const renderFlaggedNotes = (notes) => {
  document.getElementById("flagged-note-list").innerHTML = notes.length
    ? notes
        .map(
          (note) => `
            <article class="list-item">
              <div>
                <p class="item-title">${note.title}</p>
                <p class="muted">${note.subjectId?.name || "Subject"} • ${note.unit || "General"} • ${note.flagCount || 0} flags</p>
                <p class="muted">Uploaded by ${note.uploadedBy?.name || "Unknown user"} • last flagged ${formatDate(note.lastFlaggedAt)}</p>
              </div>
              <div class="inline-actions">
                <button class="button button--ghost" data-note-action="clear-flags" data-note-id="${note._id}">Clear flags</button>
                <button class="button button--ghost" data-note-action="mark-inappropriate" data-note-id="${note._id}">Mark inappropriate</button>
              </div>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No flagged notes.</p>`;
};

const renderAdminNotifications = (notifications) => {
  document.getElementById("admin-notification-list").innerHTML = notifications.length
    ? notifications
        .map(
          (notification) => `
            <article class="list-item">
              <div>
                <p class="item-title">${notification.message}</p>
                <p class="muted">${notification.type} • ${formatDate(notification.createdAt)}</p>
              </div>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No admin inbox notifications.</p>`;
};

const bindConsoleNavigation = () => {
  document.querySelectorAll(".admin-nav .nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".admin-nav .nav-item").forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      const target = document.getElementById(button.dataset.target);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
};

const loadConsole = async () => {
  const [me, analytics, accessRequests, users, subjects, notes, assignments, practicals, noteModeration, notifications] = await Promise.all([
    request("/auth/me"),
    request("/analytics/overview"),
    request("/admin/access-requests"),
    request("/admin/users"),
    request("/subjects"),
    request("/notes"),
    request("/assignments?type=assignment"),
    request("/assignments?type=practical"),
    request("/admin/notes/moderation"),
    request("/notifications")
  ]);

  if (me.data.role !== "admin") {
    throw new Error("Admin access required");
  }

  state.user = me.data;
  document.getElementById("admin-login").classList.add("is-hidden");
  document.getElementById("console").classList.remove("is-hidden");
  renderAdminProfile();
  renderStats(analytics.data);
  renderAccessRequests(accessRequests.data.filter((item) => item.status === "pending"));
  renderUsers(users.data);
  renderSubjects(subjects.data || []);
  populateSubjectInputs(subjects.data || []);
  renderRecentNotes((notes.data || []).slice(0, 8));
  renderRecentAcademicItems([...(assignments.data || []), ...(practicals.data || [])].sort((left, right) => {
    return new Date(right.createdAt || right.dueDate) - new Date(left.createdAt || left.dueDate);
  }).slice(0, 10));
  renderNoteVerificationQueue(noteModeration.data.verificationQueue || []);
  renderFlaggedNotes(noteModeration.data.flaggedNotes || []);
  renderAdminNotifications(
    (notifications.data || []).filter((notification) => notification.type === "moderation").slice(0, 20)
  );
};

document.getElementById("admin-login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const response = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries()))
    });
    setToken(response.data.token);
    await loadConsole();
    showToast("Admin session started");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("registry-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
  payload.semester = Number(payload.semester);
  try {
    await request("/admin/prn-registry", { method: "POST", body: JSON.stringify(payload) });
    event.currentTarget.reset();
    await loadConsole();
    showToast("PRN registry entry added");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("subject-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
  payload.semester = Number(payload.semester);

  if (!payload.code) {
    delete payload.code;
  }

  try {
    await request("/subjects", { method: "POST", body: JSON.stringify(payload) });
    event.currentTarget.reset();
    event.currentTarget.department.value = "ECE";
    await loadConsole();
    showToast("Subject added");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("admin-note-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = new FormData(event.currentTarget);

  try {
    await request("/notes", { method: "POST", body: payload });
    event.currentTarget.reset();
    await loadConsole();
    showToast("Note published from admin panel");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("admin-assignment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = new FormData(event.currentTarget);
  payload.set("dueDate", new Date(payload.get("dueDate")).toISOString());

  try {
    await request("/assignments", { method: "POST", body: payload });
    event.currentTarget.reset();
    await loadConsole();
    showToast("Assignment published from admin panel");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("admin-practical-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = new FormData(event.currentTarget);
  payload.set("dueDate", new Date(payload.get("dueDate")).toISOString());

  try {
    await request("/assignments", { method: "POST", body: payload });
    event.currentTarget.reset();
    await loadConsole();
    showToast("Practical published from admin panel");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("managed-user-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
  payload.semester = Number(payload.semester);

  try {
    await request("/admin/users", { method: "POST", body: JSON.stringify(payload) });
    event.currentTarget.reset();
    await loadConsole();
    showToast("Approved user profile created");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("access-requests").addEventListener("click", async (event) => {
  if (!event.target.name || event.target.name !== "decision") {
    return;
  }

  event.preventDefault();
  const form = event.target.closest("form");
  const payload = Object.fromEntries(new FormData(form).entries());
  payload.decision = event.target.value;
  if (payload.semester) {
    payload.semester = Number(payload.semester);
  } else {
    delete payload.semester;
  }

  try {
    await request(`/admin/access-requests/${form.dataset.reviewId}/review`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
    await loadConsole();
    showToast(`Request ${payload.decision}`);
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("user-list").addEventListener("change", async (event) => {
  const userId = event.target.dataset.roleUser;
  if (!userId) {
    return;
  }

  try {
    await request(`/admin/users/${userId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role: event.target.value })
    });
    showToast("Role updated");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("note-verification-list").addEventListener("click", async (event) => {
  const noteId = event.target.dataset.noteId;
  const action = event.target.dataset.noteAction;
  if (!noteId || !action) {
    return;
  }

  try {
    await request(`/admin/notes/${noteId}/moderate`, {
      method: "PATCH",
      body: JSON.stringify({ action })
    });
    await loadConsole();
    showToast("Note moderation updated");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("flagged-note-list").addEventListener("click", async (event) => {
  const noteId = event.target.dataset.noteId;
  const action = event.target.dataset.noteAction;
  if (!noteId || !action) {
    return;
  }

  try {
    await request(`/admin/notes/${noteId}/moderate`, {
      method: "PATCH",
      body: JSON.stringify({ action })
    });
    await loadConsole();
    showToast("Flag review updated");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("admin-refresh").addEventListener("click", async () => {
  try {
    await loadConsole();
    showToast("Console refreshed");
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById("admin-logout").addEventListener("click", () => {
  setToken("");
  window.location.reload();
});

if (state.token) {
  loadConsole().catch(() => setToken(""));
}

bindConsoleNavigation();
