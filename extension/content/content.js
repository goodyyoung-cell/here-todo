// 페이지 우하단 칩: 이 페이지에 연결된 미완료 할 일을 보여주고, 바로 완료 체크.
// ES module을 못 쓰므로 단독 실행. 공용 매칭 로직은 manifest에서 먼저 넣은 lib/match.js(HereMatch)를 사용.
(() => {
  if (window.top !== window || window.__hereTodoChip) return;
  window.__hereTodoChip = true;

  const M = globalThis.HereMatch;
  let tasks = [];
  let settings = { hiddenSites: [] };
  let expanded = false;
  let lastHref = location.href;

  // Shadow DOM으로 웹페이지 CSS와 격리
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      :host { all: initial; position: fixed; right: 18px; bottom: 18px; z-index: 2147483647; }
      * { box-sizing: border-box; margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; font-size: 13px; line-height: 1.4; letter-spacing: normal; text-transform: none; }
      .chip, .panel { background: linear-gradient(135deg, #2B2660 0%, #3D33A3 100%); color: #fff; border: none; box-shadow: 0 8px 24px rgba(43,38,96,.45), 0 0 0 1px rgba(255,255,255,.08); }
      .chip { display: flex; align-items: center; gap: 7px; padding: 9px 15px; border-radius: 22px; cursor: pointer; font-weight: 600; transition: transform .15s; }
      .chip:hover { transform: translateY(-2px); }
      .chip .n { min-width: 19px; padding: 0 6px; border-radius: 10px; background: #FF5A6E; color: #fff; font-size: 11px; font-weight: 700; text-align: center; box-shadow: 0 3px 8px rgba(255,90,110,.5); }
      .panel { width: 280px; padding: 14px; border-radius: 14px; }
      .head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; margin-bottom: 8px; }
      .close { border: none; background: none; cursor: pointer; font-size: 14px; color: rgba(255,255,255,.6); padding: 0 2px; }
      .close:hover { color: #fff; }
      ul { list-style: none; padding: 0; max-height: 240px; overflow-y: auto; }
      li { display: flex; align-items: flex-start; gap: 9px; padding: 8px 2px; border-bottom: 1px solid rgba(255,255,255,.1); }
      li:last-child { border-bottom: none; }
      li input { appearance: none; flex: none; width: 16px; height: 16px; margin: 1px 0 0; border: 1.5px solid #A79FFF; border-radius: 50%; cursor: pointer; }
      li input:hover { background: rgba(167,159,255,.25); }
      .title { flex: 1; min-width: 0; overflow-wrap: anywhere; color: #fff; }
      .star { color: #FF5A6E; }
      .dday { font-size: 11px; font-weight: 700; color: #FF8C9A; white-space: nowrap; }
      .dday.overdue { padding: 0 6px; border-radius: 8px; background: #E5374B; color: #fff; }
      .foot { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
      .tip { font-size: 11px; color: rgba(255,255,255,.55); }
      .hide { border: none; background: none; padding: 0; color: rgba(255,255,255,.6); font-size: 11px; cursor: pointer; text-decoration: underline; }
      .hide:hover { color: #fff; }
    </style>
    <div class="wrap"></div>`;
  const wrap = root.querySelector(".wrap");

  function render() {
    const site = M.siteOf(location.href);
    const list = M.sortTasks(M.tasksForUrl(tasks, location.href));
    if (!site || !list.length || settings.hiddenSites.includes(site)) {
      host.remove();
      return;
    }
    if (!host.isConnected) document.documentElement.append(host);
    wrap.replaceChildren(expanded ? panel(list, site) : chip(list.length));
  }

  function chip(count) {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.title = "여기서 할 일 펼치기";
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = count;
    btn.append("📌 여기서 할 일", n);
    btn.addEventListener("click", () => { expanded = true; render(); });
    return btn;
  }

  function panel(list, site) {
    const box = document.createElement("div");
    box.className = "panel";

    const head = document.createElement("div");
    head.className = "head";
    const label = document.createElement("span");
    label.textContent = "📌 이 사이트 할 일";
    const close = document.createElement("button");
    close.className = "close";
    close.textContent = "✕";
    close.title = "접기";
    close.addEventListener("click", () => { expanded = false; render(); });
    head.append(label, close);

    const ul = document.createElement("ul");
    for (const task of list) {
      const li = document.createElement("li");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.title = "완료";
      check.addEventListener("change", () => complete(task.id));
      const title = document.createElement("span");
      title.className = "title";
      if (task.starred) {
        const star = document.createElement("span");
        star.className = "star";
        star.textContent = "★ ";
        title.append(star);
      }
      title.append(task.title);
      li.append(check, title);
      if (task.due) {
        const dday = document.createElement("span");
        dday.className = "dday" + (M.daysUntil(task.due) < 0 ? " overdue" : "");
        dday.textContent = M.ddayLabel(task.due);
        li.append(dday);
      }
      ul.append(li);
    }

    const hide = document.createElement("button");
    hide.className = "hide";
    hide.textContent = "이 사이트에선 숨기기";
    hide.title = "툴바 아이콘 팝업에서 다시 켤 수 있어요";
    hide.addEventListener("click", () => hideSite(site));

    const tip = document.createElement("span");
    tip.className = "tip";
    tip.textContent = "추가·수정은 툴바 아이콘에서";

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.append(tip, hide);

    box.append(head, ul, foot);
    return box;
  }

  async function complete(id) {
    const data = await chrome.storage.local.get("tasks");
    const all = data.tasks || [];
    const task = all.find((t) => t.id === id);
    if (!task) return;
    const now = Date.now();
    Object.assign(task, { done: true, doneAt: now, updatedAt: now });
    await chrome.storage.local.set({ tasks: all });
  }

  async function hideSite(site) {
    const data = await chrome.storage.local.get("settings");
    const s = { hiddenSites: [], ...data.settings };
    if (!s.hiddenSites.includes(site)) s.hiddenSites.push(site);
    expanded = false;
    await chrome.storage.local.set({ settings: s });
  }

  async function load() {
    const data = await chrome.storage.local.get(["tasks", "settings"]);
    tasks = data.tasks || [];
    settings = { hiddenSites: [], ...data.settings };
    render();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.tasks) tasks = changes.tasks.newValue || [];
    if (changes.settings) settings = { hiddenSites: [], ...changes.settings.newValue };
    render();
  });

  // 새로고침 없이 주소가 바뀌는 사이트(유튜브 등) 대응
  setInterval(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      render();
    }
  }, 1000);

  // 우클릭으로 만든 할 일을 열었을 때: 원래 문장을 찾아 선택(하이라이트)하고 스크롤
  function highlight(quote) {
    const t = quote.replace(/\s+/g, " ").trim();
    const candidates = [t, t.slice(0, 60), t.split(" ").slice(0, 5).join(" ")];
    for (const c of candidates) {
      if (c && window.find(c, false, false, true)) {
        const sel = window.getSelection();
        if (sel.rangeCount) sel.getRangeAt(0).startContainer.parentElement?.scrollIntoView({ block: "center" });
        return;
      }
    }
  }

  chrome.runtime.sendMessage({ type: "takeHighlight" })
    .then((quote) => { if (quote) setTimeout(() => highlight(quote), 500); })
    .catch(() => {});

  load();
})();
