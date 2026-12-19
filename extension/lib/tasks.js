// 할 일·설정 저장 공용 로직 (chrome.storage.local) — popup, background에서 사용

const KEY = "tasks";
const SETTINGS_KEY = "settings";
const DEFAULT_SETTINGS = { hiddenSites: [], onboarded: false };

export async function loadTasks() {
  const data = await chrome.storage.local.get(KEY);
  return Array.isArray(data[KEY]) ? data[KEY] : [];
}

export async function saveTasks(tasks) {
  await chrome.storage.local.set({ [KEY]: tasks });
}

// fields: title(필수), starred, due, scope, site, pageUrl, quote, sourceUrl
export async function addTask(fields) {
  const now = Date.now();
  const task = {
    id: crypto.randomUUID(),
    title: "",
    done: false,
    doneAt: null,
    createdAt: now,
    updatedAt: now,
    starred: false,
    due: null,          // "YYYY-MM-DD"
    scope: "none",      // "site" | "page" | "none"
    site: null,         // 정규화된 호스트 (www. 제외)
    pageUrl: null,      // 추가한 페이지 URL (해시·추적 파라미터 제외)
    quote: null,        // 우클릭으로 만든 경우 원문
    sourceUrl: null,    // 원래 문장으로 돌아가는 Text Fragment URL
    ...fields,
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

// 되돌리기: 지운 할 일을 원래 위치에 다시 넣음
export async function restoreTask(task, index) {
  const tasks = await loadTasks();
  if (tasks.some((t) => t.id === task.id)) return;
  tasks.splice(Math.min(index, tasks.length), 0, task);
  await saveTasks(tasks);
}

export async function deleteDoneTasks() {
  const tasks = await loadTasks();
  await saveTasks(tasks.filter((t) => !t.done));
}

export async function loadSettings() {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...data[SETTINGS_KEY] };
}

export async function saveSettings(patch) {
  const settings = await loadSettings();
  await chrome.storage.local.set({ [SETTINGS_KEY]: { ...settings, ...patch } });
}

export async function setSiteHidden(site, hidden) {
  const settings = await loadSettings();
  const others = settings.hiddenSites.filter((s) => s !== site);
  settings.hiddenSites = hidden ? [...others, site] : others;
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

// tasks 또는 settings가 바뀌면 호출
export function onStorageChanged(callback) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (KEY in changes || SETTINGS_KEY in changes)) callback();
  });
}
