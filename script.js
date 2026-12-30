const STORAGE_KEY = "tms_tasks_v1";

const state = {
  tasks: loadTasks(),
  editingId: null,
  search: "",
  status: "ALL",
  priority: "ALL"
};

const els = {
  openAddBtn: document.getElementById("openAddBtn"),
  formPanel: document.getElementById("formPanel"),
  formTitle: document.getElementById("formTitle"),
  taskForm: document.getElementById("taskForm"),
  cancelFormBtn: document.getElementById("cancelFormBtn"),
  titleInput: document.getElementById("titleInput"),
  titleError: document.getElementById("titleError"),
  descInput: document.getElementById("descInput"),
  dueDateInput: document.getElementById("dueDateInput"),
  priorityInput: document.getElementById("priorityInput"),
  statusInput: document.getElementById("statusInput"),
  searchInput: document.getElementById("searchInput"),
  statusFilter: document.getElementById("statusFilter"),
  priorityFilter: document.getElementById("priorityFilter"),
  clearFiltersBtn: document.getElementById("clearFiltersBtn"),
  taskList: document.getElementById("taskList"),
  feedbackBanner: document.getElementById("feedbackBanner"),
  countAll: document.getElementById("countAll"),
  countTodo: document.getElementById("countTodo"),
  countProgress: document.getElementById("countProgress"),
  countDone: document.getElementById("countDone")
};

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function setFeedback(msg) {
  els.feedbackBanner.textContent = msg;
}

function openForm(task = null) {
  state.editingId = task ? task.id : null;
  els.formTitle.textContent = task ? "Edit Task" : "Add Task";
  els.titleInput.value = task ? task.title : "";
  els.descInput.value = task ? task.description : "";
  els.dueDateInput.value = task ? task.dueDate : "";
  els.priorityInput.value = task ? task.priority : "Medium";
  els.statusInput.value = task ? task.status : "To Do";
  els.titleError.textContent = "";
  els.formPanel.classList.remove("hidden");
  els.titleInput.focus();
}

function closeForm() {
  state.editingId = null;
  els.taskForm.reset();
  els.titleError.textContent = "";
  els.formPanel.classList.add("hidden");
}

function updateStats() {
  els.countAll.textContent = state.tasks.length;
  els.countTodo.textContent = state.tasks.filter(t => t.status === "To Do").length;
  els.countProgress.textContent = state.tasks.filter(t => t.status === "In Progress").length;
  els.countDone.textContent = state.tasks.filter(t => t.status === "Completed").length;
}

function getFilteredTasks() {
  const q = state.search.trim().toLowerCase();
  return state.tasks.filter(task => {
    const matchesSearch = !q || task.title.toLowerCase().includes(q);
    const matchesStatus = state.status === "ALL" || task.status === state.status;
    const matchesPriority = state.priority === "ALL" || task.priority === state.priority;
    return matchesSearch && matchesStatus && matchesPriority;
  });
}

function render() {
  updateStats();
  const visible = getFilteredTasks();

  if (visible.length === 0) {
    els.taskList.innerHTML = `
      <div class="empty-state">
        <p>No tasks match the current view.</p>
        <button type="button" class="btn btn-primary" id="emptyAddBtn">Create your first task</button>
      </div>
    `;
    document.getElementById("emptyAddBtn")?.addEventListener("click", () => openForm());
    return;
  }

  els.taskList.innerHTML = visible.map(task => `
    <article class="task-card" data-id="${task.id}">
      <div>
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
        <div class="badges">
          <span class="badge">Priority: ${task.priority}</span>
          <span class="badge">Status: ${task.status}</span>
          ${task.dueDate ? `<span class="badge">Due: ${task.dueDate}</span>` : ""}
        </div>
      </div>
      <div class="task-actions">
        <select class="status-select" data-id="${task.id}" aria-label="Change status">
          <option value="To Do" ${task.status === "To Do" ? "selected" : ""}>To Do</option>
          <option value="In Progress" ${task.status === "In Progress" ? "selected" : ""}>In Progress</option>
          <option value="Completed" ${task.status === "Completed" ? "selected" : ""}>Completed</option>
        </select>
        <button type="button" class="btn edit-btn" data-id="${task.id}">Edit</button>
        <button type="button" class="btn btn-danger delete-btn" data-id="${task.id}">Delete</button>
      </div>
    </article>
  `).join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

els.openAddBtn.addEventListener("click", () => openForm());
els.cancelFormBtn.addEventListener("click", closeForm);

els.taskForm.addEventListener("submit", e => {
  e.preventDefault();
  const title = els.titleInput.value.trim();
  if (!title) {
    els.titleError.textContent = "Task title is required.";
    els.titleInput.focus();
    return;
  }

  const payload = {
    title,
    description: els.descInput.value.trim(),
    dueDate: els.dueDateInput.value,
    priority: els.priorityInput.value,
    status: els.statusInput.value
  };

  if (state.editingId) {
    state.tasks = state.tasks.map(t => t.id === state.editingId ? { ...t, ...payload } : t);
    setFeedback("Task updated and saved.");
  } else {
    state.tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), ...payload });
    setFeedback("Task added and saved.");
  }

  saveTasks();
  closeForm();
  render();
});

els.searchInput.addEventListener("input", e => {
  state.search = e.target.value;
  render();
});

els.statusFilter.addEventListener("change", e => {
  state.status = e.target.value;
  render();
});

els.priorityFilter.addEventListener("change", e => {
  state.priority = e.target.value;
  render();
});

els.clearFiltersBtn.addEventListener("click", () => {
  state.search = "";
  state.status = "ALL";
  state.priority = "ALL";
  els.searchInput.value = "";
  els.statusFilter.value = "ALL";
  els.priorityFilter.value = "ALL";
  render();
  setFeedback("Filters cleared.");
});

els.taskList.addEventListener("change", e => {
  if (!e.target.classList.contains("status-select")) return;
  const id = e.target.dataset.id;
  state.tasks = state.tasks.map(t => t.id === id ? { ...t, status: e.target.value } : t);
  saveTasks();
  render();
  setFeedback("Task status updated.");
});

els.taskList.addEventListener("click", e => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains("edit-btn")) {
    const task = state.tasks.find(t => t.id === id);
    if (task) openForm(task);
  } else if (e.target.classList.contains("delete-btn")) {
    const confirmed = window.confirm("Are you sure you want to delete this task?");
    if (!confirmed) return;
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveTasks();
    render();
    setFeedback("Task deleted.");
  }
});

render();
