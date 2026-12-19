// 데모 스크린샷용 가상 할 일 데이터 (제출 ZIP에는 포함되지 않음)
// 사용법: chrome://extensions → 「여기서 할 일」 카드의 "service worker" 링크 → Console에 전체를 붙여넣고 Enter
// 다시 실행해도 중복되지 않음 (이전 데모 데이터는 지우고 새로 넣음). 직접 만든 할 일은 그대로 둠.
(async () => {
  const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const now = Date.now();
  const min = 60 * 1000;
  const site = (host, url = `https://www.${host}/`) => ({ scope: "site", site: host, pageUrl: url });
  const page = (host, url) => ({ scope: "page", site: host, pageUrl: url });
  const none = { scope: "none", site: null, pageUrl: null };

  const demo = [
    { title: "분기 실적 보고서 초안 공유", starred: true, due: day(1), ...site("docs.google.com", "https://docs.google.com/") },
    { title: "고객사 견적서 회신", due: day(0), ...site("notion.so") },
    { title: "카드값 납부", due: day(3), ...site("toss.im", "https://toss.im/") },
    { title: "연말정산 서류 준비", due: day(12), ...none },
    { title: "생수 2박스 주문", starred: true, ...site("coupang.com") },
    { title: "헬스장 PT 예약", due: day(2), ...none },
    { title: "기말 과제 제출하기", starred: true, due: day(-1), ...site("klms.kaist.ac.kr", "https://klms.kaist.ac.kr/") },
    { title: "경제 뉴스 3개 읽고 요약하기", ...site("naver.com") },
    { title: "주말 가족 모임 장소 예약", due: day(4), ...page("naver.com", "https://www.naver.com/") },
    { title: "엄마 생일 축하 전화 드리기", due: day(5), ...none },
    { title: "유튜브 강의 2편 듣기", ...site("youtube.com") },
    // 완료 탭용
    { title: "팀 회의록 정리", done: true, ...site("notion.so") },
    { title: "관리비 이체", done: true, ...none },
  ].map((t, i) => ({
    id: `demo-${i + 1}`,
    done: false,
    doneAt: t.done ? now - (i + 1) * 30 * min : null,
    createdAt: now - (20 - i) * 37 * min,
    updatedAt: now,
    starred: false,
    due: null,
    quote: null,
    sourceUrl: null,
    category: null,
    ...t,
  }));

  const { tasks = [] } = await chrome.storage.local.get("tasks");
  const mine = tasks.filter((t) => !String(t.id).startsWith("demo-"));
  await chrome.storage.local.set({ tasks: [...demo, ...mine] });
  console.log(`데모 할 일 ${demo.length}개를 넣었어요. (직접 만든 할 일 ${mine.length}개는 그대로)`);
})();

// 데모 데이터만 지우려면 아래 한 줄을 Console에 붙여넣기:
// chrome.storage.local.get("tasks").then(({ tasks = [] }) => chrome.storage.local.set({ tasks: tasks.filter((t) => !String(t.id).startsWith("demo-")) })).then(() => console.log("데모 데이터를 지웠어요."));
