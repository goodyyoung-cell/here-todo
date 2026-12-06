// 할 일 저장·수정 공용 로직 (chrome.storage.local)

const KEY = "tasks";

export async function loadTasks() {
  const data = await chrome.storage.local.get(KEY);
  return Array.isArray(data[KEY]) ? data[KEY] : [];
}

export async function saveTasks(tasks) {
  await chrome.storage.local.set({ [KEY]: tasks });
}

function newId() {
  return crypto.randomUUID();
}

export async function addTask(title) {
  const now = Date.now();
  const task = {
    id: newId(),
    title,
    done: false,
    doneAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const tasks = await loadTasks();
  tasks.unshift(task);
  await saveTasks(tasks);
  return task;
}

export async function updateTask(id, changes) {
  const tasks = await loadTasks();
  const task = tasks.find((t) => t.id === id);
  if (!task) return null;
  Object.assign(task, changes, { updatedAt: Date.now() });
  if ("done" in changes) task.doneAt = changes.done ? Date.now() : null;
  await saveTasks(tasks);
  return task;
}

export async function deleteTask(id) {
  const tasks = await loadTasks();
  await saveTasks(tasks.filter((t) => t.id !== id));
}

export function onTasksChanged(callback) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && KEY in changes) callback(changes[KEY].newValue || []);
  });
}
