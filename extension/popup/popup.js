import "../lib/match.js";
import { CATEGORIES, categoryOf, categoryById, autoCategory } from "../lib/category.js";
import {
  loadTasks, addTask, updateTask, deleteTask, restoreTask, deleteDoneTasks,
  loadSettings, saveSettings, setSiteHidden, onStorageChanged,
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
const bulk = $("bulk");
const bulkBtn = $("bulk-delete");
const toast = $("toast");
const confirmDialog = $("confirm");
const tabButtons = [...document.querySelectorAll(".tabs button")];

const DONE_DELAY = 1500;  // 체크 후 완료 탭으로 넘어가기까지
const UNDO_TIME = 5000;   // 되돌리기 토스트 표시 시간

// 현재 탭
const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
const tabUrl = activeTab?.url || "";
const curSite = M.siteOf(tabUrl);

let tasks = [];
let settings = { hiddenSites: [], onboarded: true };
let filter = null;            // "page" | "all" | "cat" | "done"
let selectedCat = null;       // 분류 탭에서 연 타일 (null이면 타일 목록)
let editingId = null;         // 수정 중에는 다시 그리지 않음
let newStarred = false;
const leaving = new Map();    // 방금 완료한 할 일 id → 타이머 (1.5초간 목록에 남김)

// ── 머리글·첫 실행 안내 ────────────────────────────────

const isMac = navigator.userAgent.includes("Mac");
$("shortcut-key").textContent = isMac ? "⌘+Shift+Y" : "Ctrl+Shift+Y";

const greetSite = $("greet-site");
if (curSite) {
  greetSite.textContent = curSite;
  greetSite.classList.toggle("long", curSite.length > 20);
} else {
  $("greet-line").textContent = "이 페이지에는";
  greetSite.textContent = "연결할 수 없어요";
  $("current-note").hidden = false;
  scopeSelect.value = "none";
  for (const opt of scopeSelect.options) opt.disabled = opt.value !== "none";
}

// 연결 범위·마감일이 정해지면 알약 버튼을 강조
function syncPills() {
  scopeSelect.parentElement.classList.toggle("on", scopeSelect.value !== "none");
  dueInput.parentElement.classList.toggle("on", !!dueInput.value);
}
scopeSelect.addEventListener("change", syncPills);
dueInput.addEventListener("change", syncPills);
syncPills();

$("onboarding-close").addEventListener("click", () => {
  $("onboarding").hidden = true;
  saveSettings({ onboarded: true });
  input.focus();
});

// ── 추가 ───────────────────────────────────────────────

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
  syncPills();
  if (newStarred) starBtn.click();
  // 이 페이지 탭에 안 보이는 할 일이면 전체 탭으로
  if (filter === "page" && !M.matches(task, tabUrl)) setFilter("all");
  input.focus();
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
  selectedCat = null;
  render();
}

// 미완료 + 방금 완료해서 1.5초간 남겨 둔 것
const isOpen = (t) => !t.done || leaving.has(t.id);

function visibleTasks() {
  if (filter === "page") return curSite ? M.sortTasks(tasks.filter((t) => isOpen(t) && M.matches(t, tabUrl))) : [];
  if (filter === "done") return tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  if (filter === "cat") return M.sortTasks(tasks.filter((t) => isOpen(t) && categoryOf(t).id === selectedCat));
  return M.sortTasks(tasks.filter(isOpen));
}

const EMPTY_TEXT = {
  page: "이 페이지에 꽂아둔 할 일이 없어요.\n위에 입력해 보세요.",
  pageNoConnect: "이 페이지에는 할 일을 꽂을 수 없어요.\n'전체' 탭에서 모든 할 일을 볼 수 있어요.",
  all: "아직 할 일이 없어요.\n위에 입력하거나, 페이지 문장을 우클릭해서 추가해 보세요.",
  done: "완료한 할 일이 없어요.\n체크한 할 일이 여기에 모여요.",
  cat: "분류할 할 일이 없어요.\n할 일을 추가하면 제목과 사이트를 보고 자동으로 나눠 드려요.",
  catEmpty: "이 분류의 할 일을 모두 마쳤어요.",
};

// ── 분류 탭: 타일 목록 ↔ 한 분류의 할 일 목록 ─────────

function renderCategoryTiles() {
  const open = tasks.filter((t) => !t.done);
  const groups = CATEGORIES
    .map((c) => ({ c, items: M.sortTasks(open.filter((t) => categoryOf(t).id === c.id)) }))
    .filter((g) => g.items.length);
  return groups.map(({ c, items }) => {
    const li = document.createElement("li");
    li.className = "tile";
    const btn = document.createElement("button");
    btn.title = `${c.label} 할 일 보기`;
    btn.addEventListener("click", () => {
      selectedCat = c.id;
      render();
    });
    const icon = document.createElement("span");
    icon.className = "tile-icon";
    icon.textContent = c.icon;
    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = c.label;
    const count = document.createElement("span");
    count.className = "tile-count";
    count.textContent = `${items.length}개`;
    const top = document.createElement("span");
    top.className = "tile-top";
    top.textContent = items[0].title;
    btn.append(icon, name, count, top);
    li.append(btn);
    return li;
  });
}

function categoryHeader() {
  const c = categoryById(selectedCat);
  const li = document.createElement("li");
  li.className = "cat-head";
  const back = document.createElement("button");
  back.textContent = "←";
  back.title = "분류 목록으로";
  back.addEventListener("click", () => {
    selectedCat = null;
    render();
  });
  const name = document.createElement("span");
  name.textContent = `${c.icon} ${c.label}`;
  li.append(back, name);
  return li;
}

// ── 그리기 ─────────────────────────────────────────────

function render() {
  if (editingId) return;

  if (!filter) filter = curSite && M.tasksForUrl(tasks, tabUrl).length ? "page" : "all";
  const doneCount = tasks.filter((t) => t.done).length;
  const counts = {
    page: M.tasksForUrl(tasks, tabUrl).length,
    all: tasks.filter((t) => !t.done).length,
    done: doneCount,
  };
  for (const btn of tabButtons) {
    btn.classList.toggle("active", btn.dataset.filter === filter);
    btn.querySelector(".count").textContent = counts[btn.dataset.filter] ?? "";
  }
  $("stat-open").textContent = counts.all;
  $("stat-done").textContent = doneCount;

  $("onboarding").hidden = !!settings.onboarded;
  hiddenToggle.hidden = !(curSite && settings.hiddenSites.includes(curSite));
  showChip.checked = false;

  list.classList.toggle("grid", filter === "cat" && !selectedCat);
  if (filter === "cat" && !selectedCat) {
    const tiles = renderCategoryTiles();
    list.replaceChildren(...tiles);
    empty.hidden = tiles.length > 0;
    empty.textContent = EMPTY_TEXT.cat;
  } else {
    const items = visibleTasks();
    list.replaceChildren(...(filter === "cat" ? [categoryHeader()] : []), ...items.map(renderTask));
    empty.hidden = items.length > 0;
    empty.textContent = filter === "page" && !curSite ? EMPTY_TEXT.pageNoConnect
      : filter === "cat" ? EMPTY_TEXT.catEmpty : EMPTY_TEXT[filter];
  }

  bulk.hidden = !(filter === "done" && doneCount > 0);
  bulkBtn.textContent = `완료 ${doneCount}개 모두 삭제`;
}

const SCOPE_TEXT = { site: "사이트 전체", page: "이 페이지", none: "연결 없음" };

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
  li.className = "task" + (task.done ? " done" : "") + (leaving.has(task.id) ? " leaving" : "");

  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = task.done;
  check.title = task.done ? "다시 하기 (미완료로)" : "완료";
  check.addEventListener("change", () => toggleDone(task, check.checked));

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

  // 둘째 줄: 연결된 곳 · 범위
  const meta = document.createElement("div");
  meta.className = "meta";
  const label = linkLabel(task);
  if (label) {
    const link = document.createElement("button");
    link.className = "link";
    link.textContent = (task.quote ? "❝ " : "") + label;
    link.title = task.quote ? "원래 문장 위치로 이동" : "연결된 페이지 열기";
    link.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "openTask", id: task.id });
      window.close();
    });
    meta.append(link);
  }
  const scope = document.createElement("span");
  scope.className = "scope";
  scope.textContent = (label ? "· " : "") + SCOPE_TEXT[task.scope || "none"];
  const cat = categoryOf(task);
  const catTag = document.createElement("span");
  catTag.className = "cat-tag";
  catTag.textContent = `${cat.icon} ${cat.label}`;
  catTag.title = task.category ? "직접 고른 분류" : "자동 분류 (수정 ✎에서 바꿀 수 있어요)";
  meta.append(scope);
  if (filter !== "cat") meta.append(catTag); // 분류 목록 안에서는 같은 표시가 반복되므로 생략
  body.append(meta);

  // 오른쪽: D-day / 별표·수정·삭제
  const right = document.createElement("div");
  right.className = "right";
  if (task.due) {
    const n = M.daysUntil(task.due);
    const dday = document.createElement("span");
    dday.className = "dday" + (!task.done && n < 0 ? " overdue" : n > 3 ? " far" : "");
    dday.textContent = M.ddayLabel(task.due);
    dday.title = `마감 ${task.due}`;
    right.append(dday);
  }

  const tools = document.createElement("div");
  tools.className = "tools";
  const editBtn = document.createElement("button");
  editBtn.className = "icon";
  editBtn.textContent = "✎";
  editBtn.title = "수정";
  editBtn.addEventListener("click", () => startEdit(li, task));
  const delBtn = document.createElement("button");
  delBtn.className = "icon del";
  delBtn.textContent = "✕";
  delBtn.title = "삭제";
  delBtn.addEventListener("click", () => removeWithUndo(task));
  tools.append(editBtn, delBtn, star);
  right.append(tools);

  li.append(check, body, right);
  return li;
}

// ── 완료 (취소선 → 1.5초 뒤 완료 탭으로, 그 사이 다시 누르면 취소) ──
// 저장은 바로 해서 팝업이 닫혀도 완료가 남고, 목록에서만 1.5초간 남겨 둔다.

function toggleDone(task, checked) {
  if (leaving.has(task.id)) {
    clearTimeout(leaving.get(task.id));
    leaving.delete(task.id);
    updateTask(task.id, { done: false });
    return;
  }
  if (checked && filter !== "done") {
    leaving.set(task.id, setTimeout(() => {
      leaving.delete(task.id);
      render();
    }, DONE_DELAY));
  }
  updateTask(task.id, { done: checked });
}

// ── 삭제 + 되돌리기 토스트 ─────────────────────────────

async function removeWithUndo(task) {
  const index = tasks.findIndex((t) => t.id === task.id);
  await deleteTask(task.id);
  showToast("삭제했어요", "되돌리기", () => restoreTask(task, index));
}

let toastTimer = null;

function showToast(text, actionLabel, onAction) {
  $("toast-text").textContent = text;
  const btn = $("toast-action");
  btn.textContent = actionLabel;
  btn.onclick = () => {
    hideToast();
    onAction();
  };
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, UNDO_TIME);
}

function hideToast() {
  toast.hidden = true;
  clearTimeout(toastTimer);
}

// ── 완료 항목 일괄 삭제 (확인창) ───────────────────────

bulkBtn.addEventListener("click", () => {
  const n = tasks.filter((t) => t.done).length;
  $("confirm-text").textContent = `완료한 할 일 ${n}개를 모두 지울까요?\n지운 뒤에는 되돌릴 수 없어요.`;
  confirmDialog.showModal();
  $("confirm-cancel").focus();
});

$("confirm-cancel").addEventListener("click", () => confirmDialog.close());
$("confirm-ok").addEventListener("click", async () => {
  confirmDialog.close();
  await deleteDoneTasks();
});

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
  for (const [value, text] of [["site", "사이트 전체"], ["page", "이 페이지만"], ["none", "연결 없음"]]) {
    const opt = new Option(text, value);
    opt.disabled = value !== "none" && !canConnect;
    scopeField.append(opt);
  }
  scopeField.value = task.scope || "none";

  const dueField = document.createElement("input");
  dueField.type = "date";
  dueField.value = task.due || "";

  const saveBtn = document.createElement("button");
  saveBtn.className = "save";
  saveBtn.textContent = "저장";
  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "취소";

  const row = document.createElement("div");
  row.className = "row";
  const catField = document.createElement("select");
  const auto = categoryById(autoCategory(task));
  catField.append(new Option(`자동 (${auto.icon} ${auto.label})`, ""));
  for (const c of CATEGORIES) catField.append(new Option(`${c.icon} ${c.label}`, c.id));
  catField.value = task.category || "";

  row.append("연결", scopeField, "마감", dueField, "분류", catField, saveBtn, cancelBtn);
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
      const changes = { title: value, due: dueField.value || null, category: catField.value || null };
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
input.focus(); // 단축키로 열었을 때 바로 입력
