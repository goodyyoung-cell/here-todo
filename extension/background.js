// service worker: 우클릭 메뉴, 툴바 배지, 마감 알람·알림, 할 일 열기
import "./lib/match.js";
import { loadTasks, addTask } from "./lib/tasks.js";

const M = globalThis.HereMatch;
const MENU_ID = "add-selection";
const ALARM_PREFIX = "due:";
const TITLE_MAX = 80;

// ── 설치·시작 ──────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "여기서 할 일로 추가",
      contexts: ["selection"],
    });
  });
  refreshAll();
});

// 브라우저 재시작 시 알람이 사라질 수 있어 다시 등록
chrome.runtime.onStartup.addListener(refreshAll);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.tasks) refreshAll(changes.tasks.newValue || []);
});

async function refreshAll(tasks) {
  if (!Array.isArray(tasks)) tasks = await loadTasks();
  await Promise.all([updateAllBadges(tasks), syncAlarms(tasks)]);
}

// ── 우클릭 "여기서 할 일로 추가" ───────────────────────

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const text = (info.selectionText || "").replace(/\s+/g, " ").trim();
  if (!text) return;

  const url = tab?.url || info.pageUrl || "";
  const site = M.siteOf(url);
  const title = text.length > TITLE_MAX ? text.slice(0, TITLE_MAX).trim() + "…" : text;

  await addTask(
    site
      ? {
          title,
          scope: "page",
          site,
          pageUrl: M.cleanUrl(url),
          quote: text,
          sourceUrl: M.textFragmentUrl(url, text),
        }
      : { title, quote: text } // 연결할 수 없는 페이지면 '연결 없음'
  );
});

// ── 툴바 배지 ──────────────────────────────────────────

async function updateBadge(tab, tasks) {
  if (tab.id == null || tab.id < 0) return;
  const list = M.tasksForUrl(tasks, tab.url || "");
  await chrome.action.setBadgeText({ tabId: tab.id, text: list.length ? String(list.length) : "" });
  if (list.length) {
    const overdue = list.some((t) => t.due && M.daysUntil(t.due) < 0);
    await chrome.action.setBadgeBackgroundColor({
      tabId: tab.id,
      color: overdue ? "#B4372A" : "#D9644A",
    });
  }
}

async function updateAllBadges(tasks) {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map((tab) => updateBadge(tab, tasks).catch(() => {})));
}

chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
  if (change.url || change.status === "complete") {
    updateBadge(tab, await loadTasks()).catch(() => {});
  }
});

// ── 마감 알람 (마감 당일 09:00) ────────────────────────

function dueTime(due) {
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d, 9, 0, 0).getTime();
}

// 미완료 + 마감일 있음 + 09:00이 아직 안 지남 → 알람. 나머지(완료·삭제·변경)는 취소.
async function syncAlarms(tasks) {
  const wanted = new Map();
  for (const t of tasks) {
    if (t.done || !t.due) continue;
    const when = dueTime(t.due);
    if (when > Date.now()) wanted.set(ALARM_PREFIX + t.id, when);
  }
  const existing = (await chrome.alarms.getAll()).filter((a) => a.name.startsWith(ALARM_PREFIX));
  for (const alarm of existing) {
    if (wanted.get(alarm.name) !== alarm.scheduledTime) await chrome.alarms.clear(alarm.name);
  }
  for (const [name, when] of wanted) {
    if (!existing.some((a) => a.name === name && a.scheduledTime === when)) {
      await chrome.alarms.create(name, { when });
    }
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) return;
  const task = (await loadTasks()).find((t) => t.id === alarm.name.slice(ALARM_PREFIX.length));
  if (!task || task.done || !task.due) return;
  chrome.notifications.create(alarm.name, {
    type: "basic",
    iconUrl: "icons/icon128.png",
    title: "오늘 마감인 할 일이에요",
    message: task.title,
    contextMessage: task.site || "연결된 사이트 없음",
    priority: 2,
  });
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  if (!notificationId.startsWith(ALARM_PREFIX)) return;
  chrome.notifications.clear(notificationId);
  const task = (await loadTasks()).find((t) => t.id === notificationId.slice(ALARM_PREFIX.length));
  if (!task) return;
  if (urlToOpen(task)) {
    openTask(task);
  } else {
    // 연결 없음 → 팝업 열기 시도 (안 되는 환경이면 무시)
    chrome.action.openPopup?.().catch(() => {});
  }
});

// 테스트용: service worker Console에서 testAlarm() 실행 → 마감일 있는 첫 미완료 할 일 알람을 1분 뒤로
globalThis.testAlarm = async () => {
  const task = (await loadTasks()).find((t) => !t.done && t.due);
  if (!task) return "마감일이 있는 미완료 할 일이 없어요.";
  await chrome.alarms.create(ALARM_PREFIX + task.id, { when: Date.now() + 60 * 1000 });
  return `1분 뒤 알림 예정: ${task.title}`;
};

// ── 할 일 열기 (팝업·알림에서) ─────────────────────────

function urlToOpen(task) {
  if (task.scope === "none" && !task.sourceUrl) return null;
  if (task.sourceUrl) return task.sourceUrl;
  if (task.scope === "page") return task.pageUrl;
  if (task.scope === "site") return task.pageUrl ? new URL(task.pageUrl).origin : `https://${task.site}`;
  return null;
}

async function openTask(task) {
  const url = urlToOpen(task);
  if (!url) return;
  const tab = await chrome.tabs.create({ url });
  // Text Fragment가 동작하지 않는 페이지를 위해 content script가 문장을 직접 찾도록 전달
  if (task.quote) await chrome.storage.session.set({ ["hl:" + tab.id]: task.quote });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "openTask") {
    loadTasks().then((tasks) => {
      const task = tasks.find((t) => t.id === msg.id);
      if (task) openTask(task);
    });
    return;
  }
  if (msg?.type === "takeHighlight") {
    const key = "hl:" + sender.tab?.id;
    chrome.storage.session.get(key).then((data) => {
      chrome.storage.session.remove(key);
      sendResponse(data[key] || null);
    });
    return true; // 비동기 응답
  }
});
