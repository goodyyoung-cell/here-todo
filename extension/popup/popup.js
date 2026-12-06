import "../lib/match.js";
import {
  loadTasks, addTask, updateTask, deleteTask,
  loadSettings, setSiteHidden, onStorageChanged,
} from "../lib/tasks.js";

const M = globalThis.HereMatch;
const $ = (id) => document.getElementById(id);

const form = $("add-form");
const input = $("add-input");
const hint = $("add-hint");
const scopeSelect = $("scope");
const dueInput = $("due");
const starBtn = $("star");
const list = $("task-list");
const empty = $("empty");
const hiddenToggle = $("hidden-toggle");
const showChip = $("show-chip");
const tabButtons = [...document.querySelectorAll(".tabs button")];

// 현재 탭
const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
const tabUrl = activeTab?.url || "";
const curSite = M.siteOf(tabUrl);

let tasks = [];
let settings = { hiddenSites: [] };
let filter = null;     // "page" | "all" | "done"
let editingId = null;  // 수정 중에는 다시 그리지 않음
let newStarred = false;

// ── 입력 영역 ──────────────────────────────────────────

$("current").textContent = curSite ? `지금: ${curSite}` : "지금: 연결할 수 없는 페이지";
if (!curSite) {
  scopeSelect.value = "none";
  for (const opt of scopeSelect.options) opt.disabled = opt.value !== "none";
}

starBtn.addEventListener("click", () => {
  newStarred = !newStarred;
  starBtn.setAttribute("aria-pressed", String(newStarred));
  starBtn.textContent = newStarred ? "★" : "☆";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) {
    hint.hidden = false;
    input.focus();
    return;
  }
  hint.hidden = true;

  const task = await addTask({ title, starred: newStarred, due: dueInput.value || null, ...connection(scopeSelect.value) });

  input.value = "";
  dueInput.value = "";
  if (newStarred) starBtn.click();
  // 이 페이지 탭에 안 보이는 할 일이면 전체 탭으로
  if (filter === "page" && !M.matches(task, tabUrl)) setFilter("all");
});

input.addEventListener("input", () => {
  if (input.value.trim()) hint.hidden = true;
});

// 연결 범위 → 저장할 필드
function connection(scope, base = tabUrl) {
  const site = M.siteOf(base);
  if (scope === "none" || !site) return { scope: "none" };
  return { scope, site, pageUrl: M.cleanUrl(base) };
}

// ── 숨긴 사이트 다시 보기 ──────────────────────────────

showChip.addEventListener("change", () => {
  if (showChip.checked && curSite) setSiteHidden(curSite, false);
});

// ── 필터 탭 ────────────────────────────────────────────

for (const btn of tabButtons) btn.addEventListener("click", () => setFilter(btn.dataset.filter));

function setFilter(f) {
  filter = f;
  render();
}

function pageTasks() {
  return M.tasksForUrl(tasks, tabUrl);
}

function visibleTasks() {
  if (filter === "page") return M.sortTasks(pageTasks());
  if (filter === "done") return tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  return M.sortTasks(tasks.filter((t) => !t.done));
}

// ── 그리기 ─────────────────────────────────────────────

function render() {
  if (editingId) return;

  if (!filter) filter = pageTasks().length ? "page" : "all";
  const counts = {
    page: pageTasks().length,
    all: tasks.filter((t) => !t.done).length,
    done: tasks.filter((t) => t.done).length,
  };
  for (const btn of tabButtons) {
    btn.classList.toggle("active", btn.dataset.filter === filter);
    btn.querySelector("span").textContent = counts[btn.dataset.filter];
  }

  const hidden = !!curSite && settings.hiddenSites.includes(curSite);
  hiddenToggle.hidden = !hidden;
  showChip.checked = false;

  const items = visibleTasks();
  list.replaceChildren(...items.map(renderTask));
  empty.hidden = items.length > 0;
}

function linkLabel(task) {
  if (task.scope === "site") return task.site;
  if (task.scope === "page" && task.pageUrl) {
    const u = new URL(task.pageUrl);
    return task.site + (u.pathname === "/" ? "" : u.pathname) + u.search;
  }
  return null;
}

function renderTask(task) {
  const li = document.createElement("li");
  li.className = "task" + (task.done ? " done" : "");

  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = task.done;
  check.title = task.done ? "미완료로 되돌리기" : "완료";
  check.addEventListener("change", () => updateTask(task.id, { done: check.checked }));

  const star = document.createElement("button");
  star.className = "star";
  star.textContent = task.starred ? "★" : "☆";
  star.setAttribute("aria-pressed", String(!!task.starred));
  star.title = task.starred ? "중요 해제" : "중요 표시";
  star.addEventListener("click", () => updateTask(task.id, { starred: !task.starred }));

  const body = document.createElement("div");
  body.className = "body";

  const title = document.createElement("div");
  title.className = "title";
  title.textContent = task.title;
  title.title = task.quote ? `원문: ${task.quote}\n(더블클릭해서 수정)` : "더블클릭해서 수정";
  title.addEventListener("dblclick", () => startEdit(li, task));
  body.append(title);

  const meta = document.createElement("div");
  meta.className = "meta";
  if (task.due) {
    const dday = document.createElement("span");
    dday.className = "dday" + (!task.done && M.daysUntil(task.due) < 0 ? " overdue" : "");
    dday.textContent = M.ddayLabel(task.due);
    dday.title = `마감 ${task.due}`;
    meta.append(dday);
  }
  const label = linkLabel(task);
  if (label) {
    const link = document.createElement("button");
    link.className = "link";
    link.textContent = (task.quote ? "❝ " : "🔗 ") + label;
    link.title = task.quote ? "원래 문장 위치로 이동" : "연결된 페이지 열기";
    link.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "openTask", id: task.id });
      window.close();
    });
    meta.append(link);
  }
  if (meta.childElementCount) body.append(meta);

  const actions = document.createElement("div");
  actions.className = "actions";
  const editBtn = document.createElement("button");
  editBtn.textContent = "수정";
  editBtn.addEventListener("click", () => startEdit(li, task));
  const delBtn = document.createElement("button");
  delBtn.textContent = "삭제";
  delBtn.addEventListener("click", () => deleteTask(task.id));
  actions.append(editBtn, delBtn);

  li.append(check, star, body, actions);
  return li;
}

// ── 수정 (제목·마감일·연결 범위) ───────────────────────

function startEdit(li, task) {
  if (editingId) return;
  editingId = task.id;

  const box = document.createElement("div");
  box.className = "edit";

  const titleField = document.createElement("input");
  titleField.type = "text";
  titleField.className = "edit-title";
  titleField.maxLength = 200;
  titleField.value = task.title;

  // 연결을 새로 걸 때는 원래 추가한 페이지, 없으면 현재 탭 기준
  const base = task.pageUrl || tabUrl;
  const canConnect = !!M.siteOf(base);

  const scopeField = document.createElement("select");
  for (const [value, text] of [["site", "사이트"], ["page", "이 페이지만"], ["none", "연결 없음"]]) {
    const opt = new Option(text, value);
    opt.disabled = value !== "none" && !canConnect;
    scopeField.append(opt);
  }
  scopeField.value = task.scope || "none";

  const dueField = document.createElement("input");
  dueField.type = "date";
  dueField.value = task.due || "";

  const saveBtn = document.createElement("button");
  saveBtn.textContent = "저장";
  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "취소";

  const row = document.createElement("div");
  row.className = "row";
  row.append("연결", scopeField, "마감", dueField, saveBtn, cancelBtn);
  box.append(titleField, row);

  li.replaceChildren(box);
  titleField.focus();
  titleField.select();

  let finished = false;
  const finish = async (save) => {
    if (finished) return;
    finished = true;
    editingId = null;
    const value = titleField.value.trim();
    if (save && value) {
      const changes = { title: value, due: dueField.value || null };
      if (scopeField.value !== (task.scope || "none")) Object.assign(changes, connection(scopeField.value, base));
      await updateTask(task.id, changes); // onChanged가 다시 그림
    } else {
      render();
    }
  };

  saveBtn.addEventListener("click", () => finish(true));
  cancelBtn.addEventListener("click", () => finish(false));
  box.addEventListener("keydown", (e) => {
    if (e.isComposing) return; // 한글 조합 중 Enter 무시
    if (e.key === "Enter") {
      e.preventDefault();
      finish(true);
    } else if (e.key === "Escape") {
      e.preventDefault(); // 팝업이 닫히지 않게
      finish(false);
    }
  });
}

// ── 시작 ───────────────────────────────────────────────

async function reload() {
  [tasks, settings] = await Promise.all([loadTasks(), loadSettings()]);
  render();
}

onStorageChanged(reload);
await reload();
