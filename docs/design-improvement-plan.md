# \[디자인 개선 계획서\] 스케줄 내비 — 먼작귀 파스텔 디자인 리파인 (Phase 6)

> **기준 문서:** [screen-design.md](./screen-design.md) · [prd.md](./prd.md) · [design-preview.html](../public/design-preview.html)
> **목적:** 확정된 HTML 시안 및 먼작귀(치이카와 친구들 + 모몽가 포커스 전용) 디자인 컨셉을 실제 앱 전반에 일관되게 정착시키고, 미사용 에셋·컴포넌트 명칭·문서 정합성을 마무리합니다.

---

## 1. 확정 디자인 시스템 요약

| 영역 | 확정 토큰 / 사양 |
| :--- | :--- |
| **컬러 팔레트** | 배경 `#fdf8f9` (딸기우유 화이트 + 핑크/버터크림/스카이블루 라디얼) · 메인 `#dd7796` · 고정 `#edf3f8` · 버터 `#fff3d6` · 하늘 `#72b4e0` · 잉크 `#2e262b` |
| **타이포그래피** | `IBM Plex Sans KR` (본문/제목) · `Geist Mono` (시간·카운트다운·숫자) |
| **모서리 / 그림자** | 기본 `--radius: 1rem`, 카드 `rounded-2xl`/`rounded-3xl`, 은은한 `shadow-xs` 및 메인 버튼 로즈 글로우 |
| **캐릭터 에셋** | `public/assets/chiikawa/*.webp` **19종** (`440×440`, 외곽선 봉인 배경 제거 · 몸통 불투명 `alpha=255`) |
| **상황별 캐릭터 규칙** | S1/S2/엔딩: 접속마다 먼작귀 친구들 랜덤 · **S3 포커스 모드: 모몽가 5종 전용** (일정·타이머 상태별 전환) |
| **보이스 / 톤** | 귀엽고 뻔뻔한 모몽가 반말 톤 (UI 전체 + `/api/comment` Gemini 시스템 프롬프트) |

---

## 2. 순차 실행 단계 (D1 ~ D4)

### D1. 에셋 & 컴포넌트 명칭 정리
- [x] 미사용 레거시 에셋 제거 (`public/assets/momonga-reading.jpg`, `public/assets/momonga.png`, `public/assets/momonga.webp`)
- [x] `components/schedule/shih-tzu-mascot.tsx` → `components/schedule/chiikawa-mascot.tsx` (`ChiikawaMascot` / `CharacterMood`) 리네이밍
- [x] `input-screen.tsx`, `result-screen.tsx`, `focus-screen.tsx` import 경로 및 컴포넌트명 동기화

### D2. 시안(`design-preview.html`) ↔ 실제 앱 시각 디테일 통일
- [x] **공통 레이아웃 (`screen-layout.tsx`)**
  - 상단 헤더 여백·정렬 정돈, `HeaderButton` 파스텔 호버/그림자 통일
  - 모바일 하단 고정 푸터에 은은한 그라데이션 유지
- [x] **S1 입력 (`input-screen.tsx`)**
  - 메인 `[일정 짜기]` 버튼에 시안과 동일한 소프트 로즈 그림자 적용
  - 고정 시간표(스카이 미스트) / 할 일(딸기우유 세컨더리) 카드 대비 유지
- [x] **S2 확인 (`result-screen.tsx`)**
  - 메인 `[포커스 시작]` 버튼에 소프트 로즈 그림자 통일
  - `[할일]`/`[고정]` 카드 테두리 및 `시간 바꾸기` 칩 시각 일관성 유지
- [x] **S3 포커스 (`focus-screen.tsx`, `pomodoro-timer.tsx`)**
  - 현재 일정 카드(`shadow-[0_12px_32px_-18px]`) · 뽀모도로 링 · `[이전]`/`[완료]` 버튼 톤 통일
- [x] **시안 파일 (`public/design-preview.html`)**
  - PDF 인쇄(`@page A3 landscape`) 및 4화면 보드 유지

### D3. 문서 정합성 역반영
- [x] [screen-design.md](./screen-design.md) — 확정 컬러 토큰, 19종 에셋, 모몽가 포커스 전용 규칙, 뽀모도로 타이머, `[이전]` 버튼, KST 캘린더 반영 섹션 추가
- [x] [README.md](./README.md) — `design-improvement-plan.md` 링크 및 현재 코드 기준 요약 갱신
- [x] [development-plan.md](./development-plan.md) — Phase 6 잔여 항목 완료 처리

### D4. 검증 · 커밋 · GitHub 동기화
- [x] `npx next typegen && npx tsc --noEmit && npm run build` 통과 (`617ms`)
- [x] `.next/static/` 시크릿 노출 0건 확인
- [x] 변경분 커밋 및 `origin/main` 푸시 (Vercel 자동 배포 연동 준비 완료)
