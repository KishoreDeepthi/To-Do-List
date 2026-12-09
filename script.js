(() => {
  "use strict";

  const STORAGE_KEY = "tasknest.tasks.v1";

  // ---- DOM references ----
  const form = document.getElementById("taskForm");
  const input = document.getElementById("taskInput");
  const errorMsg = document.getElementById("errorMsg");
  const list = document.getElementById("taskList");
  const emptyState = document.getElementById("emptyState");
  const counter = document.getElementById("counter");
  const clearBtn = document.getElementById("clearCompleted");
  const filterBtns = document.querySelectorAll(".filter");
  const dateLabel = document.getElementById("dateLabel");

  // ---- State ----
  let tasks = loadTasks();
  let currentFilter = "all";

  // ---- Storage ----
  function loadTasks() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      showError("Could not save tasks (storage unavailable).");
    }
  }

  // ---- Helpers ----
  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.hidden = !msg;
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ---- Actions ----
  function addTask(text) {
    tasks.unshift({ id: uid(), text, completed: false });
    commit();
  }

  function toggleTask(id) {
    const t = tasks.find(t => t.id === id);
    if (t) t.completed = !t.completed;
    commit();
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    commit();
  }

  function updateTask(id, text) {
    const t = tasks.find(t => t.id === id);
    if (t && text.trim()) t.text = text.trim();
    commit();
  }

  function clearCompleted() {
    tasks = tasks.filter(t => !t.completed);
    commit();
  }

  function commit() {
    saveTasks();
    render();
  }

  // ---- Rendering ----
  function visibleTasks() {
    if (currentFilter === "active") return tasks.filter(t => !t.completed);
    if (currentFilter === "completed") return tasks.filter(t => t.completed);
    return tasks;
  }

  function render() {
    list.innerHTML = "";
    const shown = visibleTasks();

    shown.forEach(task => list.appendChild(createTaskElement(task)));

    const remaining = tasks.filter(t => !t.completed).length;
    counter.textContent = `${remaining} task${remaining === 1 ? "" : "s"} left`;
    clearBtn.hidden = !tasks.some(t => t.completed);

    if (shown.length === 0) {
      emptyState.hidden = false;
      emptyState.textContent =
        tasks.length === 0 ? "No tasks yet. Add your first one above!"
        : currentFilter === "active" ? "Nothing active. Nice work!"
        : "No completed tasks yet.";
    } else {
      emptyState.hidden = true;
    }
  }

  function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = "task" + (task.completed ? " completed" : "");
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Mark task complete");
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text; // textContent prevents HTML injection
    span.title = "Double-click to edit";
    span.addEventListener("dblclick", () => startEdit(li, task));

    const actions = document.createElement("div");
    actions.className = "actions";

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn";
    editBtn.textContent = "✏️";
    editBtn.setAttribute("aria-label", "Edit task");
    editBtn.addEventListener("click", () => startEdit(li, task));

    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn delete";
    delBtn.textContent = "🗑️";
    delBtn.setAttribute("aria-label", "Delete task");
    delBtn.addEventListener("click", () => deleteTask(task.id));

    actions.append(editBtn, delBtn);
    li.append(checkbox, span, actions);
    return li;
  }

  function startEdit(li, task) {
    const span = li.querySelector(".task-text");
    if (!span) return;

    const editor = document.createElement("input");
    editor.type = "text";
    editor.className = "edit-input";
    editor.value = task.text;
    editor.maxLength = 120;
    li.replaceChild(editor, span);
    editor.focus();
    editor.select();

    let done = false;
    const finish = save => {
      if (done) return;
      done = true;
      save ? updateTask(task.id, editor.value) : render();
    };

    editor.addEventListener("keydown", e => {
      if (e.key === "Enter") finish(true);
      if (e.key === "Escape") finish(false);
    });
    editor.addEventListener("blur", () => finish(true));
  }

  // ---- Events ----
  form.addEventListener("submit", e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) {
      showError("Please enter a task before adding.");
      return;
    }
    showError("");
    addTask(text);
    input.value = "";
    input.focus();
  });

  input.addEventListener("input", () => showError(""));

  filterBtns.forEach(btn =>
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.toggle("active", b === btn));
      render();
    })
  );

  clearBtn.addEventListener("click", clearCompleted);

  // ---- Init ----
  dateLabel.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric"
  });
  render();
})();