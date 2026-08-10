// ---------- State ----------
const DURATIONS = { work: 25 * 60, short: 5 * 60, long: 15 * 60 };
const STORAGE_KEY = "focusFlow.v1";

let state = loadState();
let mode = "work";
let secondsLeft = DURATIONS.work;
let timerId = null;
let running = false;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { tasks: [], selectedTaskId: null, streak: 0, lastCompletedDate: null, todayCount: 0, todayDate: null };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// Roll over "today count" and streak bookkeeping on load
(function rollover() {
  const t = todayStr();
  if (state.todayDate !== t) {
    state.todayDate = t;
    state.todayCount = 0;
    saveState();
  }
})();

// ---------- DOM ----------
const timeDisplay = document.getElementById("time-display");
const ringProgress = document.getElementById("ring-progress");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const skipBtn = document.getElementById("skip-btn");
const modeTabs = document.querySelectorAll(".mode-tab");
const streakCountEl = document.getElementById("streak-count");
const todayCountEl = document.getElementById("today-count");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const currentTaskLabel = document.getElementById("current-task-label");
const celebrateEl = document.getElementById("celebrate");
const ringCard = document.querySelector(".timer-card");

const CIRCUMFERENCE = 2 * Math.PI * 90;
ringProgress.style.strokeDasharray = CIRCUMFERENCE;

// ---------- Rendering ----------
function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

function renderTimer() {
  timeDisplay.textContent = formatTime(secondsLeft);
  const total = DURATIONS[mode];
  const fraction = 1 - secondsLeft / total;
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE * (1 - fraction);
  ringProgress.style.stroke = mode === "work" ? "var(--accent)" : "var(--green)";
  startBtn.textContent = running ? "Pause" : secondsLeft === total ? "Start" : "Resume";
}

function renderStats() {
  streakCountEl.textContent = state.streak;
  todayCountEl.textContent = state.todayCount;
}

function renderTasks() {
  taskList.innerHTML = "";
  state.tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "") + (task.id === state.selectedTaskId ? " selected" : "");
    li.dataset.id = task.id;

    const check = document.createElement("div");
    check.className = "task-check";
    check.textContent = "✓";
    check.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleTaskDone(task.id);
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const pomos = document.createElement("span");
    pomos.className = "task-pomos";
    pomos.textContent = task.pomodoros > 0 ? `🍅 ${task.pomodoros}` : "";

    const del = document.createElement("button");
    del.className = "task-delete";
    del.textContent = "✕";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteTask(task.id);
    });

    li.addEventListener("click", () => selectTask(task.id));

    li.append(check, text, pomos, del);
    taskList.appendChild(li);
  });

  const selected = state.tasks.find((t) => t.id === state.selectedTaskId);
  currentTaskLabel.textContent = selected ? selected.text : "No task selected";
}

function renderAll() {
  renderTimer();
  renderStats();
  renderTasks();
}

// ---------- Timer logic ----------
function tick() {
  secondsLeft--;
  if (secondsLeft <= 0) {
    completeSession();
    return;
  }
  renderTimer();
}

function startPause() {
  if (running) {
    pause();
  } else {
    start();
  }
}

function start() {
  running = true;
  timerId = setInterval(tick, 1000);
  renderTimer();
}

function pause() {
  running = false;
  clearInterval(timerId);
  renderTimer();
}

function reset() {
  pause();
  secondsLeft = DURATIONS[mode];
  renderTimer();
}

function switchMode(newMode) {
  mode = newMode;
  pause();
  secondsLeft = DURATIONS[mode];
  modeTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));
  renderTimer();
}

function skip() {
  completeSession(true);
}

function completeSession(skipped) {
  pause();
  const wasWork = mode === "work";

  if (!skipped && wasWork) {
    // credit the selected task
    const task = state.tasks.find((t) => t.id === state.selectedTaskId);
    if (task) task.pomodoros = (task.pomodoros || 0) + 1;

    const t = todayStr();
    if (state.todayDate !== t) {
      state.todayDate = t;
      state.todayCount = 0;
    }
    state.todayCount++;

    // streak: increment once per calendar day, first completion of the day
    if (state.lastCompletedDate !== t) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      state.streak = state.lastCompletedDate === yesterday ? state.streak + 1 : 1;
      state.lastCompletedDate = t;
    }

    saveState();
    celebrate();
  }

  // auto-advance mode
  if (!skipped) {
    if (wasWork) {
      switchMode(state.todayCount % 4 === 0 ? "long" : "short");
    } else {
      switchMode("work");
    }
  } else {
    // manual skip just resets current mode's clock without stats
    secondsLeft = DURATIONS[mode];
  }

  renderAll();
}

// ---------- Tasks ----------
function addTask(text) {
  const task = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, done: false, pomodoros: 0 };
  state.tasks.push(task);
  if (!state.selectedTaskId) state.selectedTaskId = task.id;
  saveState();
  renderTasks();
}

function toggleTaskDone(id) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveState();
  renderTasks();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  if (state.selectedTaskId === id) {
    state.selectedTaskId = state.tasks.length ? state.tasks[0].id : null;
  }
  saveState();
  renderTasks();
}

function selectTask(id) {
  state.selectedTaskId = id;
  saveState();
  renderTasks();
}

// ---------- Celebration ----------
function celebrate() {
  ringCard.classList.remove("pulse");
  void ringCard.offsetWidth;
  ringCard.classList.add("pulse");

  const colors = ["#e2725b", "#6b9080", "#f2c14e", "#5f7a9a", "#c77dbb"];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = 1.6 + Math.random() * 1.2 + "s";
    piece.style.animationDelay = Math.random() * 0.3 + "s";
    celebrateEl.appendChild(piece);
    setTimeout(() => piece.remove(), 3200);
  }

  if (document.title.indexOf("✅") === -1) {
    const original = document.title;
    document.title = "✅ Session done!";
    setTimeout(() => (document.title = original), 2500);
  }
}

// ---------- Events ----------
startBtn.addEventListener("click", startPause);
resetBtn.addEventListener("click", reset);
skipBtn.addEventListener("click", skip);

modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchMode(tab.dataset.mode));
});

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = taskInput.value.trim();
  if (!val) return;
  addTask(val);
  taskInput.value = "";
  taskInput.focus();
});

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && document.activeElement !== taskInput) {
    e.preventDefault();
    startPause();
  }
});

// ---------- Init ----------
renderAll();
document.title = "Focus Flow";
