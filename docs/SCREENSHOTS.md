# 스크린샷 목록

답안 A(화면 설명)·B(개발 과정)에 넣을 화면 목록입니다. 파일은 `docs/screenshots/`에 저장합니다.

- 찍는 법: ⌘+Shift+4 → Space → 창 클릭 (창 하나만), 또는 ⌘+Shift+4 로 영역 지정
- ⚠️ 주소창·북마크바·탭에 이메일, 계정 이름, 개인 사이트가 보이지 않게 확인 (제출가이드 유의 사항)
- 이전 단계 화면이 필요하면 해당 단계 코드로 돌아가 다시 로드: `git checkout step1` → 확장 프로그램 새로고침 → 촬영 → `git checkout main`

## 답안 A — 완성 화면 (3단계 이후 최종 버전으로 촬영)

| # | 파일명 | 화면 | 준비 방법 |
|---|--------|------|-----------|
| A1 | `A1-popup-main.png` | 팝업 기본 화면 | 사이트에 할 일 2~3개 (별표·마감일 섞어서) |
| A2 | `A2-onboarding.png` | 첫 실행 안내 | 확장 프로그램 제거 후 다시 로드 → 팝업 |
| A3 | `A3-add-options.png` | 추가 (연결 범위 드롭다운 펼침) | 연결 드롭다운 클릭 상태 |
| A4 | `A4-chip-collapsed.png` | 페이지 우하단 접힌 칩 + 툴바 배지 | 할 일이 연결된 사이트 |
| A5 | `A5-chip-expanded.png` | 펼친 칩 | 칩 클릭 |
| A6 | `A6-context-menu.png` | 문장 드래그 → 우클릭 메뉴 | 메뉴가 열린 상태 |
| A7 | `A7-jump-highlight.png` | 원래 문장으로 이동·하이라이트 | 우클릭 항목의 ❝ 링크 클릭 |
| A8 | `A8-filter-tabs.png` | 필터 탭 (전체/완료) | 완료 항목 몇 개 |
| A9 | `A9-edit.png` | 수정 화면 (제목·연결·마감) | 수정 클릭 |
| A10 | `A10-undo-toast.png` | 삭제 → 되돌리기 토스트 | 삭제 직후 5초 안에 |
| A11 | `A11-confirm.png` | 완료 일괄 삭제 확인창 | 완료 탭 → 모두 삭제 |
| A12 | `A12-empty.png` | 빈 화면 안내 | 할 일 없는 사이트에서 '이 페이지' 탭 |
| A13 | `A13-no-connect.png` | 연결할 수 없는 페이지 안내 | 새 탭 또는 `chrome://extensions`에서 팝업 |
| A14 | `A14-notification.png` | 마감 알림 | service worker Console에서 `testAlarm()` |
| A15 | `A15-category-tiles.png` | 분류 탭 타일 | 금융·살 것·공부 등 섞어서 할 일 6개 이상 |
| A16 | `A16-category-list.png` | 분류 하나를 연 목록 + 수정 화면의 분류 선택 | 타일 클릭 / ✎ 클릭 |

## 답안 B — 개발 과정

| # | 파일명 | 화면 |
|---|--------|------|
| B0 | `B0-grill-me.png` | 0단계: Claude 앱의 클릭형 선택지 질문 화면 |
| B1-1 | `B1-prompt.png` | 1단계: Claude Code에 보낸 프롬프트와 응답 |
| B1-2 | `B1-result.png` | 1단계 결과 팝업 (`git checkout step1` 후 촬영) |
| B1-3 | `B1-worktree.png` | 1단계 문제: 폴더 선택 창에서 `extension/`이 안 보이던 화면 (재현 가능하면) |
| B2-1 | `B2-prompt.png` | 2단계 프롬프트 |
| B2-2 | `B2-result.png` | 2단계 결과 팝업 (`git checkout step2` 후 촬영) |
| B3-1 | `B3-prompt.png` | 3단계 프롬프트 |
| B3-2 | `B3-result.png` | 3단계 결과 (디자인 적용 전·후 비교) |
| B-err | `B-err-*.png` | 오류가 나면: 오류 버튼·Console 화면 (발생 시 추가) |
| B4 | `B4-extensions.png` | 최종: `chrome://extensions` 카드 (오류 없음) |
