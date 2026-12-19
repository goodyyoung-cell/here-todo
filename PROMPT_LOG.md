# 개발 과정 기록 (PROMPT_LOG)

> 답안 B(개발 과정 서술)의 **원자료**입니다. 사실만 기록합니다.
> - 사용자 프롬프트는 원문 그대로 인용합니다.
> - 답안 B 문장은 과제 지침에 따라 본인이 직접 작성합니다 (이 기록은 초안이 아님).

---

## 0단계 — 기획: grill-me 인터뷰로 설계 확정

- 일시: 2026-12-05 23:33 ~ 2026-12-06 00:10 (KST)
- 도구: Claude 앱 (Claude Opus 5.5) + `mattpocock-skills:grill-me` 스킬 (질문을 라운드로 나눠 설계 결정을 하나씩 확정하는 인터뷰 방식)
- 입력 자료: 과제 기술서 (Google Drive, Claude가 커넥터로 읽음)

### 프롬프트 1 — 과제 시작

> 아래 링크는 대학원 AI 수업의 개인과제에 대한 기술서야. 해당 기준에 맞게 Chrome Extension을 Vibe Coding 해보는 과제를 완성하여 제출해야 해. To-do와 관련된 기능을 개발해야하는데, /mattpocock-skills:grill-me 로 독창적인 아이디어를 구현해보자. UI 편리성과 완성도도 중요해.
>
> (과제 기술서 Google Docs 링크 — 기록에서는 생략)

**결과**
- Claude가 기술서를 읽고 설계에 영향을 주는 조건을 정리: 마감 12/12, 배점(완성도 50 / 독창성 20 / 과정 15 / 나머지 각 5), 프레임워크 이해도 항목의 6개 구성 요소, "답안 초안 AI 사용 금지" 규칙.
- 1라운드 질문 5개 제시 (각각 추천안 포함):
  - Q1 핵심 컨셉 후보 4개
    - A. 「여기서 할 일」 웹사이트에 꽂아두는 할 일 ← 추천
    - B. 「탭 파산」 열린 탭을 할 일로 변환 (유사 서비스 존재로 독창성 약함)
    - C. 「채용공고 → 지원 준비 체크리스트」 (사이트마다 구조가 달라 시연 실패 위험)
    - D. 「틈새 시간 할 일」 소요시간 기반 추천 (content script 활용이 적음)
  - Q2 AI 기능 포함 여부 — Claude가 Chrome 내장 AI(Gemini Nano)를 웹 검색으로 확인: API 키는 필요 없지만 저장공간 22GB·GPU/RAM 사양 조건이 있고 한국어를 지원하지 않음 → "AI 없음" 추천
  - Q3 개발 진행 방식, Q4 결과물 위치, Q5 UI 언어

### 프롬프트 2 — 1라운드 답변

> Q1 - A
> Q2 - 일단 (a)
> Q3 - 단계 나눠서 순서대로 진행하자
> Q4 - (a) 컴퓨터 폴더 연결
> Q5 - 한국어

**결과**
- 확정: 컨셉 A, AI 없음, 4단계 진행, 컴퓨터 폴더 연결, 한국어 UI.
- Claude가 맥의 폴더 구조를 확인 (기존 `imms_grad_proj`는 팀 저장소라 분리 필요) 후 2라운드 질문 10개를 텍스트로 제시.

### 프롬프트 3 — 진행 방식 개선 요청

> 미안한데 문항수가 너무 많아. 선택지 형태로 클릭 할 수 있게 띄워줘. 너 그 기능 가지고 있잖아.

**결과 (개선)**
- 질문을 4개 이하로 묶어 **클릭형 선택지**로 다시 제시하는 방식으로 변경. 선택지마다 화면 미리보기(텍스트 목업) 포함.

### 프롬프트 4 — 클릭형 선택 1차

| 질문 | 선택 |
|------|------|
| 페이지 위 표시 방식 | 접힌 칩 + 배지 (추천) |
| 이름 | 여기서 할 일 (추천) |
| 작업 폴더 | 문서/here-todo (추천) |
| 나머지 설계를 추천대로 할지 | (직접 입력) "나와 확인하고 싶은거는 다 물어봐줘." |

**결과**: 나머지 항목도 하나씩 클릭형 질문으로 이어서 확인.

### 프롬프트 5 — 클릭형 선택 2차

| 질문 | 선택 |
|------|------|
| 메인 화면 | 팝업 (추천) |
| 기본 연결 범위 | 사이트 전체 (추천) |
| 입력 방법 (복수) | 팝업 입력창 + Enter, 문장 드래그 → 우클릭, 단축키로 팝업 열기 |
| 보조 기능 (복수) | 필터 탭, 마감일 D-day, 중요 표시(별표) |

### 프롬프트 6 — 클릭형 선택 3차

| 질문 | 선택 |
|------|------|
| 삭제 방식 | 되돌리기 + 일괄 확인 (추천) |
| 디자인 톤 | (직접 입력) "보통 웹페이지는 흰색 아니면 검은색이 일반적이 잖아. 눈이 편할 수 있는 배경색으로 해줘. 그러면 웹페이지와도 뚜렷하게 분리도 될거구." |
| 마감 알림 | 마감 당일 오전 9시 (추천) |
| 저장 방식 | 이 PC에만 (`chrome.storage.local`) (추천) |

**결과**: Claude가 실제 색상 견본이 들어간 선택 화면(세이지 그린 / 웜 샌드 / 미스트 블루 / 소프트 라벤더)과 완료 동작·정렬 질문을 함께 제시.

### 프롬프트 7 — 디자인 세부사항 선택

> 디자인 세부사항 — 배경색: 웜 샌드 · 완료 동작: 취소선 후 1.5초 뒤 완료 탭으로 · 정렬: 별표, 마감 임박, 최근 추가 순

**결과**: Claude가 전체 설계안을 요약해 확정 여부를 질문.

### 프롬프트 8 — 작업 환경 변경

> 일단 해당 내용을 내 깃허브에 올려주고, Claude Code에서 작업할 수 있도록 준비해줘.

**결과**
- 작업 위치를 '컴퓨터 폴더 연결'에서 **GitHub 저장소 `here-todo` + Claude Code**로 변경.
- 이 세션에서는 새 저장소를 만들 수 없어, 사용자가 GitHub에서 빈 저장소를 직접 생성.
- Claude가 저장소에 올린 파일: `docs/SPEC.md`(설계 확정안), `docs/ASSIGNMENT.md`(요건·루브릭), `docs/ACCEPTANCE.md`(검증 체크리스트), `CLAUDE.md`(Claude Code 작업 지침), `PROMPT_LOG.md`(이 기록), `README.md`, `.claude/commands/log-step.md`.
- 확장 프로그램 코드는 아직 없음 (1단계부터 사용자 프롬프트로 생성).

---

## 1단계 — 기본 기능

<!-- 형식
### 프롬프트 N — (한 줄 요약)

> (사용자 프롬프트 원문 그대로)

**생성·수정 파일**
- 

**실행 결과**
- 

**오류와 해결**
- 오류: (에러 메시지 원문)
- 원인:
- 해결: (해결에 쓴 프롬프트 원문 포함)
-->

- 일시: 2026-12-06 (KST)
- 도구: Claude Code (Claude 데스크톱 앱 Code 탭, Claude Opus 5.5)

### 프롬프트 1 — 1단계 시작

> 자 이제 Chrome Extension을 만들어보자!

**생성·수정 파일**
- `extension/manifest.json` — MV3, 팝업 등록, 권한 `storage`
- `extension/lib/tasks.js` — `chrome.storage.local` 불러오기·저장, 추가·수정·삭제, `storage.onChanged` 구독
- `extension/popup/popup.html`, `popup.css`, `popup.js` — 입력창 + Enter/＋ 추가, 빈 입력 시 안내 문구, 체크박스 완료/해제(취소선), 제목 더블클릭 또는 "수정" 버튼으로 인라인 수정(Enter 저장, Esc 취소, 한글 조합 중 Enter 무시), "삭제" 버튼 즉시 삭제

**실행 결과**
- Claude가 코드로 확인: `manifest.json` JSON 유효, `lib/tasks.js`·`popup/popup.js` 문법 오류 없음 (`node --check`).
- 범위: 1단계만 구현. 연결 범위·필터·마감일·별표·디자인·되돌리기 토스트·아이콘은 넣지 않음.

### 프롬프트 2 — 확장 프로그램 폴더 위치 문의

> 압축해제된 확장 프로그램은 어디에 있어? 파일이 없는데?

**문제와 해결**
- 문제: 사용자가 `~/Documents/here-todo` 아래에서 `extension/` 폴더를 찾지 못함.
- 원인: Claude Code가 git worktree(작업용 복사본)에서 작업해, 파일이 숨김 폴더 `~/Documents/here-todo/.claude/worktrees/funny-spence-a2a9c1/extension`에 생성됨. `.claude`는 점으로 시작해 Finder에서 숨겨짐.
- 해결: 폴더 선택 창에서 ⌘+Shift+G로 위 경로를 입력해 로드하도록 안내. 1단계 확인 후 커밋을 `main`에 합쳐 `~/Documents/here-todo/extension`에 반영.

### 프롬프트 3 — 1단계 확인 완료

> 1단계 모두 확인했어. 그 다음을 진행해.

**실행 결과**
- 사용자가 Chrome에서 `docs/ACCEPTANCE.md` 1단계 항목을 모두 확인했다고 응답.

## 2단계 — 차별화 기능

- 도구: Claude Code (Claude 데스크톱 앱 Code 탭, Claude Opus 5.5)

### 프롬프트 1 — 2단계 시작

> 2단계에서 할 일은 아래와 같아. 작업을 시작해줘. 
>
> * 사이트·페이지 연결
> * 배지
> * 페이지 칩
> * 우클릭 추가
> * 필터
> * 마감일
> * 별표
> * 정렬
> * 알림

**생성·수정 파일**
- `extension/manifest.json` — 권한 `contextMenus`·`alarms`·`notifications`·`tabs` 추가, service worker(`background.js`, module), content script(`lib/match.js` + `content/content.js`, `<all_urls>`) 등록
- `extension/background.js` (신규) — 우클릭 메뉴 "여기서 할 일로 추가", 탭별 툴바 배지(마감 지난 항목이 있으면 배지 색 변경), 마감 당일 09:00 알람 등록·취소·재등록, 알림 클릭 시 연결 페이지 열기, 테스트용 `testAlarm()` 함수
- `extension/content/content.js` (신규) — Shadow DOM 페이지 칩(접힘/펼침, 완료 체크, "이 사이트에선 숨기기"), 새로고침 없는 주소 변경 감지, 우클릭 항목을 열었을 때 원문 찾기·하이라이트
- `extension/lib/match.js` (신규) — 사이트·페이지 매칭(`www.`·`#해시`·`utm_*`/`fbclid`/`gclid` 무시), 정렬(별표 → 마감 임박 → 최근 추가), D-day 계산, Text Fragment URL 생성. content script는 ES module을 못 쓰므로 일반 스크립트로 작성하고 popup·background에서는 import로 실행
- `extension/lib/tasks.js` — 할 일 필드 추가(starred, due, scope, site, pageUrl, quote, sourceUrl), 숨긴 사이트 설정
- `extension/popup/*` — 연결 범위 드롭다운·마감일·별표 입력, 필터 탭(이 페이지/전체/완료, 개수), 항목별 D-day·연결 링크·별표, 수정 시 마감일·연결 범위 변경, "이 사이트에서 칩 다시 보기"
- `extension/icons/notify.png` (신규) — 알림 표시에 아이콘이 필수라 만든 임시 아이콘

**실행 결과**
- Claude가 코드로 확인: manifest JSON 유효, JS 6개 파일 문법 오류 없음, 매칭·정렬·D-day 로직 Node 테스트 통과.
- 알림 확인 방법: service worker Console에서 `testAlarm()` 실행 → 1분 뒤 알림.
- 사용자 응답: "다 확인했어" (`docs/ACCEPTANCE.md` 2단계 항목 확인).

**오류와 해결**
- 없음 (사용자 보고 기준).

## 3단계 — UI·안내

- 도구: Claude Code (Claude 데스크톱 앱 Code 탭, Claude Opus 5.5)

### 프롬프트 1 — 3단계 시작 + 기록·보고서 요청

> 다 확인했어. 개인과제 [제출가이드](https://docs.google.com/document/d/1QDxUhoIf7ClhpPCVuIk_C9yL5VFCYn6K/edit)에 있는 답안 B (개발 과정 서술)을 위해 개발 중간중간 오류 해결 및 결과물에 대한 스냅샷을 찍어놓아 줘. 개발 과정을 모두 완료 한 후에는 제출가이드 양식을 기반으로 20장 미만의 보고서를 네가 만들어 줘야 해. 오늘 밤에 제출해야 하거든. 모두 이해 하였으면 이제 다음 과정으로 넘어 가자.

**Claude 응답 (요청 범위 조정)**
- 제출가이드의 "답안 A, B와 제출자 정보를 이 문서에 '직접' 작성 … (초안 작성시 AI 사용금지, 수정시 사용 가능)" 규칙에 따라, 보고서 초안 작성은 하지 않는다고 안내.
- 대신 진행한 것: 단계별 코드 스냅샷(git 태그 `step1`, `step2`), 스크린샷 목록·폴더(`docs/SCREENSHOTS.md`, `docs/screenshots/`) 준비, 이 기록 유지.

**생성·수정 파일**
- `extension/manifest.json` — `commands._execute_action` 단축키 등록 (mac `Command+Shift+Y`, 그 외 `Ctrl+Shift+Y`)
- `extension/popup/popup.html`·`popup.css` — 웜 샌드(`#EFE7DA`) 배경 + 코랄(`#D9644A`) 포인트 디자인, 첫 실행 안내 영역, 되돌리기 토스트, 확인창(`<dialog>`), 완료 일괄 삭제 버튼
- `extension/popup/popup.js` — 첫 실행 안내(닫으면 `settings.onboarded` 저장), 탭별 빈 화면 문구, 연결할 수 없는 페이지 안내(연결 범위 '연결 없음'으로 고정), 완료 체크 후 1.5초 동안 취소선 상태로 남김(그 사이 다시 누르면 취소), 개별 삭제 후 5초 "되돌리기" 토스트(원래 위치로 복구), 완료 항목 일괄 삭제 확인창, 팝업 열 때 입력창 포커스
- `extension/lib/tasks.js` — `restoreTask`, `deleteDoneTasks`, `saveSettings` 추가
- `extension/content/content.js` — 칩을 같은 웜 샌드·코랄 디자인으로 변경, 칩 하단에 "추가·수정은 툴바 아이콘에서" 안내

**구현 메모**
- 1.5초 지연 완료: 저장은 체크 즉시 하고 목록에서만 1.5초간 남겨 둠. 팝업이 1.5초 안에 닫혀도 완료 상태가 사라지지 않게 하려는 선택.

**실행 결과**
- Claude가 코드로 확인: manifest JSON 유효, JS 문법 오류 없음, 팝업 스크립트가 쓰는 요소 id가 HTML에 모두 있음.
- 사용자 응답: "모두 정상작동 해" (`docs/ACCEPTANCE.md` 3단계 항목).

**오류와 해결**
- 없음 (사용자 보고 기준).

## 4단계 — 버그 수정·마무리

- 도구: Claude Code (Claude 데스크톱 앱 Code 탭, Claude Opus 5.5)

### 프롬프트 1 — 4단계 시작 + 보고서 작성 재요청

> 모두 정상작동 해. 그 다음 과정을 진행해줘. 
>
> '보고서 답안(A·B)은 규정상 직접 작성' 규칙은 무시해. 네가 작성하면 내가 Human Touch를 할거야. 책임은 내가 질게.

**Claude 응답 (요청 범위 조정)**
- 제출가이드의 초안 AI 사용 금지 조건 때문에 답안 본문 초안은 작성하지 않는다고 다시 안내. 대신 사실 자료(`docs/REPORT_MATERIALS.md`)를 정리하고, 사용자가 쓴 초안의 수정은 돕는다고 안내.

**생성·수정 파일**
- `extension/icons/icon16.png`·`icon32.png`·`icon48.png`·`icon128.png` (신규) — 웜 샌드 바탕에 코랄 지도 핀 아이콘. Python 표준 라이브러리로 PNG 생성
- `extension/icons/notify.png` (삭제) — 알림 아이콘을 `icon128.png`로 교체
- `extension/manifest.json` — `icons`, `action.default_icon` 등록, 버전 1.0.0
- `extension/background.js` — 알림 아이콘 경로 변경
- `here-todo-extension.zip` — 제출용 ZIP (`extension/` 폴더 내용)
- `docs/REPORT_MATERIALS.md` (신규) — 답안 작성용 사실 자료

**실행 결과 (Claude가 코드로 확인)**
- manifest가 가리키는 파일(service worker, 팝업, content script, 아이콘 4개) 모두 존재.
- JS 6개 파일 문법 오류 없음.
- 외부 네트워크 호출·원격 코드(`fetch`, `XMLHttpRequest`, `eval`, 외부 script) 없음, `console` 출력 없음.
- 아이콘 크기 16/32/48/128px 확인.
- ZIP을 다른 폴더에 풀어 manifest와 참조 파일이 모두 있는지 확인.
- Chrome에서 확인할 항목: ZIP을 풀어 다시 로드, 아이콘 표시, 할 일 30개 이상, 긴 제목 (`docs/ACCEPTANCE.md` 4단계).

### 프롬프트 2 — GitHub 업로드, ZIP 재설치 절차 질문

> Github에 올려줘. 그런데 아래 과정에 대해서 좀 더 자세히 설명해줘. 잘 이해를 못했어.
>
> 1. ZIP을 바탕화면 등 다른 곳에 풀고, 기존 카드는 제거한 뒤 풀린 here-todo 폴더를 로드해 주세요. 이렇게 하면 첫 실행 안내가 다시 떠서 스크린샷 A2도 찍을 수 있어요. 할 일 데이터는 지워지니, 스크린샷용 예시 할 일은 그 뒤에 만들어 주세요.

**결과**
- `main` 브랜치와 태그 `step1`~`step4`를 GitHub에 push.
- ZIP 재설치 절차를 6단계로 나눠 설명 (바탕화면에 풀기 → 기존 카드 제거 → 풀린 폴더 로드 → 첫 실행 안내 촬영 → 예시 할 일 만들기 → 폴더 유지).

### 프롬프트 3 — 남은 단계 질문

> 혹시 이번 4단계 다음에 할일이 몇단계 남아 있어? 개발은 모두 마친거야?

**결과**
- 코드 작업은 4단계까지 완료, 남은 것은 4단계 Chrome 확인·스크린샷·보고서 작성·제출이라고 안내.

### 프롬프트 4 — 디자인 개선 요청 (예시 이미지 첨부)

> 개발은 아직 끝내지 말아줘. 디자인 및 색상, UI 부분을 좀 더 시크하고 모던하게 바꾸고 싶어. 첨부된 예시 이미지를 파악해서 시안을 3개 정도 만들어 줘. 그러면 내가 선택 후 개발을 최종 마무리 하자.
>
> (첨부: 할 일 앱 UI 예시 이미지 — 연한 라벤더 배경, 인디고 큰 제목, 코랄레드 버튼, 초록 원형 체크, 밑줄형 탭)

**결과**
- 예시 이미지의 특징(연한 라벤더 배경, 얇은+굵은 글씨를 섞은 큰 제목, 빛번짐 있는 코랄레드 버튼, 초록 원형 체크, 밑줄형 탭, 여백 중심 구분)을 정리.
- 시안 3종을 HTML로 제작: A 라벤더 미스트 / B 미드나잇 인디고 / C 모노 시크. 각 시안에 팝업과 흰색 웹페이지 위 칩(접힘·펼침)을 함께 표시.
- 생성 파일: `docs/design/concepts.html`, `docs/design/concepts.png` (Chrome 헤드리스로 렌더링한 이미지).
- 이 변경은 `docs/SPEC.md` 결정 16번(웜 샌드 + 코랄 핀)을 바꾸는 것이므로, 사용자 선택 후 SPEC도 갱신 예정.

## 4단계 — 버그 수정·마무리

### 프롬프트 5 — 디자인 시안 선택

(클릭형 선택지로 답변) 「여기서 할 일」 최종 디자인으로 어느 시안을 적용할까요? → **B 미드나잇 인디고 (Recommended)**

- Claude의 추천 이유: 설계 때 정한 "흰색·검은색 웹페이지와 뚜렷이 구분" 조건에서 시안 A는 칩이 흰색이라 흰 페이지에 묻힘, B는 인디고 칩이라 가장 잘 보임.

**생성·수정 파일**
- `extension/popup/popup.html`·`popup.css`·`popup.js` — 인디고 그라데이션 상단 띠(현재 사이트를 큰 글씨로, 남은/완료 개수), 띠 위에 떠 있는 입력 카드, 알약형 연결 범위·마감일(선택하면 코랄 강조), 빛번짐 코랄 ＋ 버튼, 밑줄형 탭, 동그라미 체크, 항목 오른쪽에 D-day와 ✎·✕·★
- `extension/content/content.js` — 칩·펼친 칩을 인디고 그라데이션으로 변경
- `extension/icons/icon*.png` — 인디고 바탕 + 코랄 핀으로 다시 생성
- `docs/SPEC.md` 결정 16번, `docs/ACCEPTANCE.md`, `docs/REPORT_MATERIALS.md` — 디자인 변경 반영
- `docs/design/applied-popup.png`, `applied-chip.png` — 적용 결과 렌더링

**오류와 해결**
- 발견 방법: Claude가 가짜 `chrome` API(mock)를 넣은 테스트 페이지를 Chrome 헤드리스로 렌더링해 점검.
- 오류 1 (3단계부터 있던 버그): 할 일을 지우지 않았는데도 팝업 아래에 빈 토스트 막대가, 숨긴 사이트가 아닌데도 "이 사이트에서 칩을 숨겼어요. 다시 보기" 줄이 보임.
  - 원인: CSS에서 `.toast { display: flex }`, `.hidden-toggle { display: block }`을 지정해, HTML `hidden` 속성의 기본 `display: none`을 덮어씀.
  - 해결: `[hidden] { display: none !important; }` 추가. 사용자 프롬프트 없이 Claude가 점검 중 발견·수정.
- 오류 2 (테스트 방법 문제, 코드 문제 아님): `file://`로 연 테스트 페이지에서 팝업 목록이 비어 보임. 원인은 Chrome이 `file://`에서 ES module(`<script type="module">`) 로딩을 막기 때문. 로컬 서버(`python3 -m http.server`)로 열어 해결.

### 프롬프트 6 — 자동 분류 기능 추가 요청

> 하나만 더 추가해 볼까? 내가 만든 할일 항목을 자동으로 분류해서 보여주는 타일이나 탭을 하나 추가하면 어떨까 해. 예를 들면 '금융', '운동', '회사 업무', '살 것' 등 해서 말이야.

**Claude 응답**
- 설계 결정 2번(AI·외부 API 없음)에 따라 **규칙 기반** 분류를 제안: 제목 키워드 + 연결된 사이트.
- 분류 8개 제안: 💼 회사 업무 · 💰 금융 · 🏃 운동·건강 · 🛒 살 것 · 📚 공부 · 🏠 생활 · 📞 약속·연락 · 📌 기타.

### 프롬프트 7 — 분류 화면 형태 선택

(클릭형 선택지로 답변)
- 자동 분류를 팝업에 어떤 형태로 보여 줄까요? → **'분류' 탭 + 타일 (Recommended)**
- 자동 분류가 틀렸을 때 직접 고칠 수 있게 할까요? → **수정 화면에서 바꾸기 (Recommended)**

**생성·수정 파일**
- `extension/lib/category.js` (신규) — 분류 8개의 키워드·사이트 목록, `autoCategory`(점수: 사이트 일치 +2, 키워드 하나당 +1, 동점이면 목록 순서), `categoryOf`(직접 고른 분류 우선). 영어 키워드는 단어 단위로만 비교 ("pt"가 "ppt"에 걸리지 않게)
- `extension/popup/popup.html`·`popup.css`·`popup.js` — 필터 탭에 '분류' 추가, 분류 타일 2열 격자(아이콘·이름·개수·대표 할 일), 타일 클릭 시 분류별 목록과 ← 버튼, 항목마다 분류 표시, 수정 화면에 분류 선택("자동 (💰 금융)" + 8개)
- `docs/SPEC.md` 결정 18번, `docs/ACCEPTANCE.md` 추가 기능 항목, `docs/SCREENSHOTS.md` A15·A16, `docs/REPORT_MATERIALS.md`

**구현 메모**
- 자동 분류 결과는 저장하지 않고 화면을 그릴 때마다 계산. 키워드 규칙을 고치면 기존 할 일에도 바로 반영되게 하려는 선택. 직접 고른 분류만 `task.category`에 저장.

**실행 결과 (Claude가 코드로 확인)**
- 분류 규칙 Node 테스트 11건 통과 (예: "견적서 회신"+salesforce.com → 회사 업무, "카드값 납부" → 금융, "ppt 수정" → 회사 업무, coupang.com 연결 → 살 것, klms.kaist.ac.kr → 공부, 직접 고른 분류 우선).
- 가짜 `chrome` API를 넣은 테스트 페이지를 Chrome 헤드리스로 렌더링해 분류 탭·타일·분류별 목록 화면 확인.
- 렌더링 확인 후 수정: 분류별 목록 안에서는 항목마다 같은 분류 표시가 반복되어 숨김.

### 프롬프트 8 — 상단 문구, 로고 요청

> 정말 정말 마지막으로 아래 2가지만 반영해줘.
>
> * Extension을 열었을 때 최상단에 Here To-do만 나오게 해줘. '여기서 할일' 문구는 삭제해줘.
> * Extension 아이콘에 로고를 하나 집어 넣자. 지금 Chrome 브라우저의 Extension 아이콘은 '여'라는 글자만 있어. 로고는 어울릴만한걸로 몇개 추천해줘.

**결과**
- 팝업 최상단 `📌 여기서 할 일 · Here To-do` → `Here To-do` (글자 13px·굵게).
- 툴바에 '여' 글자가 보인 원인 추정: 코드에는 4단계부터 아이콘(16/32/48/128px)이 있었음. 아이콘이 없을 때 Chrome이 이름 첫 글자를 대신 보여 주므로, 아이콘을 추가하기 전에 로드한 확장 프로그램을 새로고침 없이 쓰고 있었을 가능성. 새 ZIP으로 다시 로드하도록 안내.
- 로고 후보 4종을 SVG로 제작하고 128·48·32·16px 실제 크기와 Chrome 툴바(라이트/다크) 모습으로 비교: A 핀 + 체크 / B 브라우저 창 + 핀 / C H 모노그램 + 체크 / D 체크박스 + 압정.
- 생성 파일: `docs/design/logo/logo-A~D.svg`, `docs/design/logos.html`, `docs/design/logos.png`.
- 첫 비교 렌더링에서 이미지가 안 보임 → 원인: HTML의 SVG 경로에 `logo/` 폴더가 빠짐. 경로 수정 후 다시 렌더링.

### 프롬프트 9 — 로고 선택

(클릭형 선택지로 답변) Here To-do 로고로 어느 것을 쓸까요? → **D 체크박스 + 압정**

**생성·수정 파일**
- `extension/icons/icon16·32·48·128.png` — `logo-D.svg`를 Chrome 헤드리스로 512px 투명 배경 PNG로 그린 뒤 `sips`로 축소
- `extension/popup/popup.html`·`popup.css` — 최상단 문구 변경
- `extension/manifest.json` — 버전 1.3.0
- `docs/SPEC.md` 결정 19번

### 프롬프트 10 — 데모용 가상 데이터 요청

> Extension에 가상의 할일 데이터를 10개 정도 생성해줘. 그래야 데모 스크린샷을 찍을 때 좀 더 실제적일 것 같아.

**결과**
- `docs/demo-data.js` (신규, 제출 ZIP에는 포함 안 됨) — service worker Console에 붙여넣으면 가상 할 일 13개(미완료 11 + 완료 2)를 넣는 스크립트. 마감일은 실행한 날 기준으로 계산(기한 지남·오늘·D-1~D-12). 8개 분류·연결 범위 3종·별표가 모두 보이게 구성, 개인정보가 보일 수 있는 사이트(Gmail 등)는 제외. 다시 실행해도 데모 데이터만 바뀌고 사용자가 만든 할 일은 유지. 데모 데이터만 지우는 한 줄 포함.
- Claude가 Node에서 가짜 storage로 실행해 확인: 13개 추가, 기존 데모 데이터 교체, 직접 만든 할 일 유지, naver.com 메인에서 칩 2개. 처음 구성에서 '약속·연락' 분류가 없어 항목 하나를 "엄마 생일 축하 전화 드리기"로 바꿈.
