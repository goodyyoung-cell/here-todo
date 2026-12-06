// 사이트·페이지 매칭, 정렬, 마감일 계산 공용 로직.
// content script는 ES module을 못 쓰므로 일반 스크립트로 작성하고 globalThis.HereMatch에 담는다.
// popup·background(모듈)에서는 `import "../lib/match.js"`로 실행만 시켜서 같은 코드를 쓴다.
(() => {
  const TRACKING_PARAM = /^(utm_.*|fbclid|gclid)$/i;

  // http(s) 페이지만 연결 가능 (chrome://, 새 탭, 웹스토어 등은 null)
  function parse(url) {
    try {
      const u = new URL(url);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      if (u.hostname === "chromewebstore.google.com") return null;
      return u;
    } catch {
      return null;
    }
  }

  // 사이트 = 호스트 이름, 앞의 www. 무시
  function siteOf(url) {
    const u = parse(url);
    return u ? u.hostname.toLowerCase().replace(/^www\./, "") : null;
  }

  // #해시와 추적용 파라미터를 뺀 URL (저장·열기용)
  function cleanUrl(url) {
    const u = parse(url);
    if (!u) return null;
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) {
      if (TRACKING_PARAM.test(key)) u.searchParams.delete(key);
    }
    return u.toString();
  }

  // 같은 페이지인지 비교하는 키 (http/https, www., 끝의 / 차이 무시)
  function pageKey(url) {
    const clean = cleanUrl(url);
    if (!clean) return null;
    const u = new URL(clean);
    let path = u.pathname;
    if (path.length > 1) path = path.replace(/\/+$/, "");
    return siteOf(clean) + (u.port ? ":" + u.port : "") + path + u.search;
  }

  function matches(task, url) {
    if (task.scope === "site") return !!task.site && task.site === siteOf(url);
    if (task.scope === "page") return !!task.pageUrl && pageKey(task.pageUrl) === pageKey(url);
    return false;
  }

  // 현재 페이지에 떠야 하는 미완료 할 일
  function tasksForUrl(tasks, url) {
    if (!parse(url)) return [];
    return tasks.filter((t) => !t.done && matches(t, url));
  }

  // 마감일("YYYY-MM-DD")까지 남은 날 수 (오늘 0, 지남 음수)
  function daysUntil(due) {
    const [y, m, d] = due.split("-").map(Number);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((new Date(y, m - 1, d) - today) / 86400000);
  }

  function ddayLabel(due) {
    const n = daysUntil(due);
    if (n === 0) return "D-day";
    return n > 0 ? `D-${n}` : `D+${-n}`;
  }

  // 정렬: 별표 → 마감 임박(마감 없는 것은 뒤) → 최근 추가
  function sortTasks(list) {
    return [...list].sort((a, b) => {
      if (!!a.starred !== !!b.starred) return a.starred ? -1 : 1;
      if (a.due && b.due && a.due !== b.due) return a.due < b.due ? -1 : 1;
      if (!!a.due !== !!b.due) return a.due ? -1 : 1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  // 선택한 문장 위치로 돌아가는 Text Fragment URL (#:~:text=…)
  function textFragmentUrl(url, text) {
    const base = cleanUrl(url);
    if (!base) return null;
    const t = text.replace(/\s+/g, " ").trim();
    if (!t) return base;
    const enc = (s) => encodeURIComponent(s).replace(/-/g, "%2D");
    const words = t.split(" ");
    const fragment = t.length <= 80 || words.length < 8
      ? enc(t)
      : enc(words.slice(0, 4).join(" ")) + "," + enc(words.slice(-4).join(" "));
    return base + "#:~:text=" + fragment;
  }

  globalThis.HereMatch = {
    siteOf, cleanUrl, pageKey, matches, tasksForUrl,
    daysUntil, ddayLabel, sortTasks, textFragmentUrl,
  };
})();
