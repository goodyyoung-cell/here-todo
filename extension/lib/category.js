// 할 일 자동 분류 — AI·외부 API 없이 규칙(제목 키워드 + 연결된 사이트)으로 분류한다.
// 사용자가 수정 화면에서 직접 고른 분류(task.category)가 있으면 그것이 우선.

export const CATEGORIES = [
  {
    id: "work", icon: "💼", label: "회사 업무",
    keywords: ["회의", "미팅", "보고서", "보고", "견적", "계약", "제안서", "기획", "발표", "결재", "품의", "회신",
      "업무", "프로젝트", "거래처", "고객", "출장", "클라이언트", "검토", "서명", "회의록", "슬라이드", "엑셀",
      "meeting", "report", "proposal", "client", "deck", "ppt", "invoice"],
    sites: ["salesforce.com", "slack.com", "notion.so", "atlassian.net", "docs.google.com", "sheets.google.com",
      "slides.google.com", "figma.com", "github.com", "linear.app", "office.com", "teams.microsoft.com",
      "zoom.us", "trello.com", "asana.com", "monday.com", "hubspot.com"],
  },
  {
    id: "finance", icon: "💰", label: "금융",
    keywords: ["카드값", "카드", "이체", "송금", "입금", "출금", "적금", "예금", "대출", "이자", "보험", "세금",
      "연말정산", "공과금", "관리비", "납부", "월세", "주식", "펀드", "증권", "환전", "청구서", "계좌", "투자",
      "가계부", "환급", "정산", "용돈", "pay", "tax", "bank"],
    sites: ["kbstar.com", "shinhan.com", "wooribank.com", "kebhana.com", "hanabank.com", "nhbank.com", "ibk.co.kr",
      "kakaobank.com", "toss.im", "banksalad.com", "hometax.go.kr", "samsungpop.com", "kiwoom.com",
      "miraeasset.com", "hyundaicard.com", "samsungcard.com", "shinhancard.com", "kbcard.com", "lottecard.co.kr",
      "paypal.com", "upbit.com"],
  },
  {
    id: "health", icon: "🏃", label: "운동·건강",
    keywords: ["운동", "헬스", "러닝", "달리기", "조깅", "요가", "필라테스", "수영", "등산", "자전거", "스트레칭",
      "산책", "홈트", "병원", "진료", "건강검진", "검진", "치과", "다이어트", "식단", "약국", "처방", "영양제",
      "만보", "gym", "run", "pt", "workout", "yoga"],
    sites: ["strava.com", "nike.com", "garmin.com", "fitbit.com", "myfitnesspal.com"],
  },
  {
    id: "shopping", icon: "🛒", label: "살 것",
    keywords: ["사기", "구매", "주문", "장보기", "장 보기", "마트", "살 것", "쇼핑", "택배", "반품", "교환", "쿠폰",
      "할인", "생수", "우유", "휴지", "세제", "선물", "장바구니", "리필", "buy", "order", "shop"],
    sites: ["coupang.com", "kurly.com", "11st.co.kr", "gmarket.co.kr", "auction.co.kr", "ssg.com", "amazon.com",
      "musinsa.com", "oliveyoung.co.kr", "smartstore.naver.com", "shopping.naver.com", "aliexpress.com",
      "emart.com", "ohou.se", "29cm.co.kr", "temu.com", "ikea.com", "daiso.co.kr"],
  },
  {
    id: "study", icon: "📚", label: "공부",
    keywords: ["공부", "과제", "숙제", "강의", "수업", "시험", "레포트", "리포트", "논문", "독서", "책 읽기", "복습",
      "예습", "자격증", "토익", "퀴즈", "발제", "학습", "기말", "중간고사", "study", "homework", "exam", "lecture"],
    sites: [".ac.kr", ".edu", "coursera.org", "udemy.com", "inflearn.com", "edx.org", "scholar.google.com",
      "dbpia.co.kr", "riss.kr", "khanacademy.org", "fastcampus.co.kr", "class101.net"],
  },
  {
    id: "life", icon: "🏠", label: "생활",
    keywords: ["청소", "빨래", "설거지", "분리수거", "쓰레기", "수리", "이사", "집안", "세탁", "요리", "반려",
      "화분", "가스", "전기", "세차", "주차", "미용실", "이발", "택배 받기", "예약", "여행", "숙소", "항공권", "비행기"],
    sites: ["airbnb.com", "airbnb.co.kr", "booking.com", "yanolja.com", "goodchoice.kr", "skyscanner.co.kr",
      "baemin.com", "yogiyo.co.kr", "catchtable.co.kr"],
  },
  {
    id: "contact", icon: "📞", label: "약속·연락",
    keywords: ["전화", "연락", "약속", "만남", "생일", "축하", "답장", "문자", "카톡", "안부", "초대", "결혼식",
      "모임", "점심", "저녁", "call"],
    sites: ["calendar.google.com", "kakao.com", "instagram.com", "facebook.com", "linkedin.com"],
  },
  { id: "etc", icon: "📌", label: "기타", keywords: [], sites: [] },
];

const BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// 영어 키워드는 단어 단위로만 (예: "pt"가 "ppt"에 걸리지 않게), 한글은 포함 여부로
function hasKeyword(text, keyword) {
  if (/^[a-z0-9 ]+$/.test(keyword)) {
    return new RegExp(`(^|[^a-z0-9])${keyword}([^a-z0-9]|$)`).test(text);
  }
  return text.includes(keyword);
}

function siteMatches(site, pattern) {
  if (pattern.startsWith(".")) return site.endsWith(pattern);
  return site === pattern || site.endsWith("." + pattern);
}

// 점수: 연결된 사이트가 맞으면 +2, 제목·원문 키워드 하나당 +1. 동점이면 목록 앞의 분류.
export function autoCategory(task) {
  const text = `${task.title || ""} ${task.quote || ""}`.toLowerCase();
  const site = (task.site || "").toLowerCase();
  let best = "etc";
  let bestScore = 0;
  for (const c of CATEGORIES) {
    let score = 0;
    if (site && c.sites.some((p) => siteMatches(site, p))) score += 2;
    for (const k of c.keywords) if (hasKeyword(text, k)) score += 1;
    if (score > bestScore) {
      best = c.id;
      bestScore = score;
    }
  }
  return best;
}

export function categoryOf(task) {
  return BY_ID[task.category] || BY_ID[autoCategory(task)];
}

export function categoryById(id) {
  return BY_ID[id] || BY_ID.etc;
}
