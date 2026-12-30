# \[개발 계획서\] 스케줄 자동 정리 내비게이션 — 페이즈 설계 (MVP v0.3)

> **기준 문서:** [prd.md](./prd.md) (`MVP v0.3 · 최종 확정안`)
> **관련 문서:** [mvp-plan.md](./mvp-plan.md) · [screen-design.md](./screen-design.md)
> **목적:** 현재 코드베이스(프로토타입)를 **PRD v0.3 사양**으로 안전하고 순차적으로 전환하기 위한 단계별 개발 계획입니다. 각 페이즈는 독립적으로 빌드·검증·커밋 가능한 단위로 설계했습니다.

---

## 0. 현재 상태 및 전체 로드맵

### 현재 코드베이스 기준선 (`0d8773b` · 로컬 / `d00a349` · `origin/main`)
- **스택:** Next.js 16.4.6 (App Router) · React 19 · Tailwind CSS v4 · TypeScript 5.7
- **완료된 항목 (Phase 0~5):** 연장 분(`06:00~새벽 04:00`) 및 야간 마감 프리셋, 고정 일정 클리핑·겹침 차단, `ScheduleRepository` 추상화(`schedule_navi_mvp_v3`), 확정 샘플(3고정/6할일), `[할일]` 전용 `[시간 바꾸기]`, `[전체 지우기]` 인라인 확인, `[결과 복사]` 선택 모달 폴백, Gemini `/api/comment` + 6단계 방어, 따뜻한 라이트 테마, PC/모바일 반응형
- **1차 디자인 반영 완료 (`0d8773b`):** 먼작귀 모몽가 이미지(`public/assets/momonga.webp`), S3 뽀모도로 타이머(`pomodoro-timer.tsx`), 모몽가 반말 톤(UI 전체 + AI 프롬프트)
- **현재 단계:** **Phase 6 완료 (`4bad9b5`)** · **방명록 UI/메모리 API 반영 (`891e271`)** → **Phase 8 (Neon DB 연동)** 진행 후 **Phase 7 (Vercel 배포 · 최종 QA)** 마무리

### 페이즈 의존성 흐름

```mermaid
flowchart LR
    P0["Phase 0\n사전 결정 & 환경 정리"] --> P1["Phase 1\n도메인 로직 v3\n(연장 분·정렬·샘플)"]
    P1 --> P2["Phase 2\n저장소 추상화\n(ScheduleRepository)"]
    P2 --> P3["Phase 3\nS1 입력 & 마스코트"]
    P2 --> P4["Phase 4\nS2 확인 & S3 포커스"]
    P3 --> P4
    P1 --> P5["Phase 5\nGemini API 연동\n(6단계 방어)"]
    P4 --> P5
    P5 --> P6["Phase 6\n추가 디자인 개편\n& 브랜딩 폴리시"]
    P6 --> P8["Phase 8\n무기명 방명록\nNeon DB 연동"]
    P8 --> P7["Phase 7\n통합 QA & Vercel 배포\n(마무리)"]
```

| 페이즈 | 핵심 목표 | 주요 산출물 | 상태 |
| :--- | :--- | :--- | :---: |
| **Phase 0** | 정책 의사결정 확정 & 개발/Git 환경 정리 | 결정 기록, `.env.example`, GitHub 첫 푸시 | 완료 *(선택 1건)* |
| **Phase 1** | 연장 분·클리핑·3모드 정렬·샘플·폴백 로직 완성 | `lib/schedule.ts` (+ 단언 테스트) | 완료 |
| **Phase 2** | `ScheduleRepository` 분리 & 스키마 v3 복구 | `lib/storage/*`, `schedule-app.tsx` | 완료 |
| **Phase 3** | S1 입력 화면 고도화 (라이트 테마·프리셋·빠른 칩) | `input-screen.tsx`, `globals.css` | 완료 |
| **Phase 4** | S2/S3 정합성 완성 (전용 수정·쿨다운·복사 모달·250ms 잠금) | `result-screen.tsx`, `time-sheet.tsx`, `focus-screen.tsx` | 완료 |
| **Phase 5** | Gemini `/api/comment` 및 6단계 무료 한도 방어 | `app/api/comment/route.ts`, `lib/ai-comment.ts` | 완료 |
| **Phase 6** | 추가 디자인 개편 & 모몽가 브랜딩 폴리시 | `public/assets/chiikawa/*`, `chiikawa-mascot.tsx`, `design-improvement-plan.md` | **완료** (`4bad9b5`) |
| **Phase 8** | **무기명 방명록 Neon DB 연동 (Vercel Native)** | `@neondatabase/serverless`, `/api/guestbook`, `neon-guestbook.sql` | **진행 예정** |
| **Phase 7** | PRD §9 전수 QA, Vercel 배포, 지인 테스트 (마무리) | 빌드 검증, 배포 URL, `docs/logs/*` QA 로그 | 대기 중 |

---

## Phase 0. 사전 의사결정 & 환경 정리 (Pre-flight)

코드를 건드리기 전에 PRD v0.3과 현재 코드가 충돌하는 항목을 먼저 확정합니다.

### 작업 체크리스트
- [x] **의사결정 확정 (아래 표 결정 후 진행)** — 상세 로그: [logs/2026-12-29-phase-0-decisions.md](./logs/2026-12-29-phase-0-decisions.md)
  | 항목 | PRD v0.3 기준 | 현재 코드 | 확정 선택 |
  | :--- | :--- | :--- | :--- |
  | 테마 | 따뜻한 라이트(크림·베이지) | 다크 차콜 + 앰버 | **`[x] 라이트 전환`** (Phase 3에서 적용) |
  | PC 레이아웃 | 단일 칼럼(`480~540px`) | PC 2단 반응형 | **`[x] PC 2단 반응형 + 모바일 1단 유지`** |
  | 시츄 에셋 | 투명 PNG/WebP (`≤50KB`, 3종) | 커스텀 SVG (`2종`) | **`[x] SVG 유지 + sleepy/calm 3종 확장`** |
  | 할 일 제약 & `dueDate` | `40자` / `5~360분` / 날짜 피커 없음 | `30자` / `5~600분` / `dueDate` 있음 | **`[x] PRD 통일(40자/360분/빠른 칩) + dueDate 유지`** |
  | 패키지 매니저 | 미지정 (`pnpm` lock 존재) | `npm` + `pnpm-lock.yaml` 공존 | **`[x] npm 통일`** (`pnpm-lock.yaml`·`pnpm-workspace.yaml` 제거) |
  | S2 `"정상/폴백 예시"` 토글 | 미정의 (실제 AI 연동) | UI 노출 중 | **`[x] dev 환경 전용 노출`** (배포 시 자동 숨김) |
- [x] `package-lock.json` / `pnpm-lock.yaml` 중 미사용 락파일 정리 (`pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json` `packageManager` 제거 완료)
- [x] `.env.example` 작성 (`GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS` 키 이름만 기재, 실제 값은 `.env.local`에만 저장) — `.gitignore`에 `!.env.example` 예외 추가 완료
- [ ] LAN IP(`172.21.41.43:3000`) 개발 접속 필요 시 `next.config.ts`에 `allowedDevOrigins` 추가 *(필요 시 진행)*
- [x] GitHub 원격 저장소 첫 푸시 완료 (`git push -u origin main`) 및 기준선 확인 (`a120fcf` → `origin/main` 동기화 완료)

### 완료 조건 (DoD)
- 위 의사결정 6건이 확정되어 있고, `prd.md`와 다르게 결정된 항목은 변경 사유가 `docs/logs/` 또는 `prd.md`에 기록되어 있다.
- `.gitignore`에 `.env*`가 포함되어 실제 키가 커밋되지 않음이 보장된다.

**권장 커밋:** `chore: finalize MVP v0.3 decisions and env template`

---

## Phase 1. 도메인 로직 & 데이터 모델 v3 (`lib/schedule.ts`)

UI 변경 전에 핵심 계산 규칙을 순수 함수로 먼저 완성·검증합니다.

### 수정/생성 대상
- [lib/schedule.ts](../lib/schedule.ts)

### 작업 체크리스트
- [x] **연장 분 상수·타입 정의**
  - 입력 가능 범위: `INPUT_START = 6 * 60` (`360`), `INPUT_END = 28 * 60` (`1680`, 새벽 04:00)
  - 자동 배치 시작: `DAY_START = 9 * 60` (`540`)
  - 야간 마감 프리셋: `DAY_END_PRESETS` — 자정 `1440` / **기본 `1560`** / 밤샘 `1680`
- [x] **시간 포맷터 확장**
  - `toTimeLabel(min)`: `min >= 1440`이면 `새벽 HH:MM` (`1440 → 새벽 00:00`, `1560 → 새벽 02:00`, `1680 → 새벽 04:00`), 미만이면 `HH:MM`
- [x] **고정 일정 클리핑 & 유효성**
  - 빈 블록 계산 시에만 `[540, dayEndMin]`으로 클리핑 (`Math.max(540, f.startMin) ~ Math.min(dayEndMin, f.endMin)`)
  - `09:00` 이전 / `dayEndMin` 이후 고정 일정도 결과 리스트에 그대로 보존
  - `hasFixedOverlap(fixed, candidate)` 추가 (고정 일정 등록 시 겹침 차단용)
- [x] **데이터 스키마 v3 정렬**
  - `ScheduleItem`: `{ id, refId, type: 'fixed' | 'task', title, startMin, endMin, duration, done }`
  - `AppState`: `{ version: 3, lastScreen, dayEndMin, sortMode, fixedEvents, tasks, schedule, unscheduled, aiCommentCache }`
- [x] **정렬 3모드 정합성 확보**
  - `Mode 0` (큰 돌 먼저): 마감(`오늘 → 내일 → 여유 → 미입력`) → 중요도(`상 → 중 → 하 → 미입력`) → 소요시간(내림차순)
  - `Mode 1` (짧은 일 우선): 마감·중요도 동일 → 소요시간(오름차순)
  - `Mode 2` (유연 셔플): 마감 `오늘` 우선 유지 후 나머지 셔플 (**직전 결과와 동일 시 최대 3회 재시도**)
- [x] **`[시간 바꾸기]` 비중복 후보 계산**
  - `availableStartOptions(schedule, target, dayEndMin)`: `540 ~ (dayEndMin - duration)` 범위에서 겹치지 않는 시각(30분 격자 + 현재 빈 블록 시작 시각)만 반환
- [x] **배치 해시 생성 함수 (`buildPlanHash`)**
  - 형식: `${dayEndMin}|${sortMode}|${요약}|U${unscheduled.length}`
- [x] **확정 샘플 데이터 교체 (PRD §5.1)**
  - 고정 3건: `전공수업 (09:00~12:00)`, `팀플 회의 (14:00~16:00)`, `아르바이트 (18:00~22:00)`
  - 할 일 6건: `과제 PPT 만들기(90/상/오늘)`, `전공 기출문제 풀이(120/상/내일)`, `발표 대본 정리(120/중/내일)`, `영단어 암기(30/하/여유)`, `빨래 돌리기(60/하/미입력)`, `방 청소(90/하/미입력)`
- [x] **`planToText` 새벽 표기 & 조건부 폴백 6단계(`buildFallbackComment`)**
  - `[하루 스케줄 내비 결과]` + `새벽 HH:MM` 표기 + 미배치 0건 시 `(안 들어간 일: ...)` 줄 생략
  - PRD §7.3 우선순위 1~6번 그대로 구현 (`할 일 0건` → `고정 0건` → `미배치` → `짧은 일 우선` → `자정 이후 배치` → `기본`)

### 완료 조건 (DoD)
- Mode 0 + 기본(`02:00`) 예시 실행 시 **`방 청소(새벽 00:00~01:30)` 배치 / `빨래 돌리기(60분)` 미배치** 일치
- 마감 `밤샘(04:00)` 전환 시 **`빨래 돌리기(새벽 01:30~02:30)` 배치 / 미배치 0건** 일치
- `23:00~새벽 01:00`(`1380~1500`) 고정 일정 등록 허용, `06:00~09:00` 고정 일정 표시 정상
- `npx tsc --noEmit` 오류 0건

**권장 커밋:** `feat(schedule): implement v3 extended minutes, clipping, sort modes, and sample data`

---

## Phase 2. 저장소 추상화 계층 (`lib/storage/`)

컴포넌트가 `localStorage`를 직접 호출하지 않도록 경계를 분리합니다. (Post-MVP v0.4 DB 부착 대비)

### 수정/생성 대상
- `lib/storage/types.ts` (신규) — `ScheduleRepository` 인터페이스 (`load`, `save`, `clear`)
- `lib/storage/local-storage-repository.ts` (신규) — `LocalStorageScheduleRepository`
- `lib/storage/index.ts` (신규) — 현재 구현체 export
- [components/schedule/schedule-app.tsx](../components/schedule/schedule-app.tsx)

### 작업 체크리스트
- [x] `ScheduleRepository` 인터페이스 정의 (`Promise<AppState>` 기반 비동기 시그니처로 향후 Supabase 교체 대비)
- [x] `localStorage` 키를 `schedule_navi_mvp_v3`로 통일
- [x] **안전 복구 검증:** `try/catch(JSON.parse)` + `version === 3` + 핵심 필드 타입 검증(`Array.isArray`, `typeof dayEndMin === 'number'` 등) 실패 시 흰 화면 없이 기본 빈 상태로 복구
- [x] `schedule-app.tsx` 상태가 `AppState` v3 스키마와 Repository를 사용하도록 연결
- [x] 새로고침 복구 규칙: `lastScreen`으로 복귀하되 `schedule`이 비어 있으면 강제 `S1` 이동
- [x] *(선택)* 기존 `schedule-navi-v1` 데이터가 있으면 무시 또는 일회성 초기화/마이그레이션 처리 *(새 키 `schedule_navi_mvp_v3`로 깨끗하게 분리, 기존 키 무시)*

### 완료 조건 (DoD)
- `components/` 하위에 직접 `localStorage` 참조가 0건이다.
- 개발자 도구에서 `schedule_navi_mvp_v3` 값을 깨진 문자열로 수정 후 새로고침해도 흰 화면 없이 빈 상태로 정상 부팅된다.
- S2/S3에서 새로고침 시 해당 화면으로 복귀하고, `schedule`을 비우고 새로고침하면 S1로 이동한다.

**권장 커밋:** `refactor(storage): add ScheduleRepository abstraction and v3 recovery`

---

## Phase 3. S1 입력 화면 & 마스코트/비주얼 고도화

졸린 전날 밤에도 모바일 첫 화면(`360×640`)에서 1분 안에 입력을 끝낼 수 있는 S1을 완성합니다.

### 수정/생성 대상
- [components/schedule/input-screen.tsx](../components/schedule/input-screen.tsx)
- [components/schedule/shih-tzu-mascot.tsx](../components/schedule/shih-tzu-mascot.tsx) (또는 `public/assets/shih-tzu-*.webp`)
- [app/globals.css](../app/globals.css), [app/layout.tsx](../app/layout.tsx) (Phase 0 테마 결정 시)

### 작업 체크리스트
- [x] **테마/레이아웃 반영:** Phase 0 결정(라이트 크림·베이지, PC 2단 반응형 유지) 적용 (`app/globals.css`, `app/layout.tsx`)
- [x] **시츄 마스코트 정비:** `shih-tzu-sleepy` 높이 `88~104px` 제한 — 모바일 `360×640` 첫 화면에 **마스코트 + 1줄 안내 + 고정 시간표 입력창 일부**가 스크롤 없이 보이도록 조정, `sleepy`/`calm`/`happy` 3종 표정 확장
- [x] **고정 시간표 입력 강화:**
  - 시작·종료 드롭다운 `06:00 ~ 새벽 04:00` (30분 단위, `새벽 HH:MM` 표기)
  - 일정명 `1~30자`, 역전 차단 + **기존 고정 일정 겹침 차단 토스트**(`기존 고정 일정과 시간이 겹쳐요.`)
- [x] **할 일 한 줄 입력 강화:**
  - 제목 `1~40자`, 소요시간 `5~360분` (+ `dueDate` 직접 선택 유지)
  - **빠른 선택 칩 (`30분` / `60분` / `90분`, P1)** 추가
- [x] **3단 야간 마감 프리셋 (접힌 행):**
  - 기본 닫힘 요약 배지: `마감: 새벽 02:00 ▾`
  - 펼침 옵션: `자정(00:00)` / **`기본(02:00)`** / `밤샘(04:00)`
  - 1줄 힌트: `"자동 배치는 09:00부터 시작해요."`
- [x] **`[전체 지우기]` 인라인 확인 토글 (P1):** `window.confirm` 금지 (`정말 지울까요? [확인] [취소]`)
- [x] `[일정 짜기]` 클릭 시 `done`·수동 수정 초기화, 고정·할 일 중 한쪽만 1건 이상이면 정상 이동

### 완료 조건 (DoD)
- `360×640` 뷰포트에서 첫 화면 가시성 충족
- 고정 일정 겹침 입력 시 등록 차단 및 표준 토스트 노출
- 야간 마감 프리셋 변경 후 새로고침해도 선택값이 유지된다.
- `[전체 지우기]`가 네이티브 `confirm` 팝업 없이 인라인으로 동작한다.

**권장 커밋:** `feat(input): add night-end preset, quick duration chips, overlap guard, and inline clear`

---

## Phase 4. S2 일정 확인 & S3 포커스/엔딩 고도화

### 수정/생성 대상
- [components/schedule/result-screen.tsx](../components/schedule/result-screen.tsx)
- [components/schedule/time-sheet.tsx](../components/schedule/time-sheet.tsx)
- [components/schedule/focus-screen.tsx](../components/schedule/focus-screen.tsx)

### 작업 체크리스트
- [x] **S2 타임라인:**
  - `24:00` 이상 `새벽 HH:MM` 표기, 배지 `[고정]` / `[할일]` 통일
  - 미배치 `0건` 시 `"오늘 못 넣은 일"` 박스 전체 숨김
  - *(P1)* 폴백·미배치 카드에 미니 시츄(`shih-tzu-calm`, `36px`) 동반 표시
- [x] **`[시간 바꾸기]` 정합성 완성:**
  - **`[할일]`(자동) 항목에만 버튼 노출** (`[고정]` 제거)
  - `availableStartOptions` 기반 **비중복 시작 시각만** 후보로 노출
  - 후보 0건일 때 `"옮길 빈 시간이 없어요. 다른 일정 시간을 먼저 바꿔보세요."` 안내 노출
- [x] **`[다시 짜기]` 3초 쿨다운 & 상태 초기화:**
  - 정렬 모드 `0 → 1 → 2 → 0` 순환, `done` 초기화
  - 3초 동안 중복 클릭 방지(비활성/남은 시각 표시)
  - `buildPlanHash`가 바뀐 경우에만 Phase 5의 AI 코멘트 요청 트리거
- [x] **`[결과 복사]` 클립보드 폴백 모달 (P1):**
  - 클립보드 API 실패/차단 시 복사할 텍스트가 미리 선택된 **폴백 모달** 노출 (`"아래 글을 길게 눌러 복사해주세요."`)
- [x] **S3 포커스:**
  - 진행률 `현재 / 전체`(고정+자동 합산, 미배치 제외), 시간 `새벽 HH:MM ~ HH:MM (N분)`
  - **`[완료]` 슬라이드·페이드 전환 애니메이션 (250ms 잠금으로 연타 방지)**
  - `[일정표 보기]` 복귀 시 `done` 상태 유지
- [x] **S3-엔딩:**
  - *(P1)* `shih-tzu-happy` (`120~140px`) 중앙 배치
  - `[처음으로 돌아가기]` 시 **`done`만 초기화하고 입력 데이터(고정·할 일·프리셋)는 유지**

### 완료 조건 (DoD)
- `[고정]` 항목에는 `[시간 바꾸기]` 버튼이 보이지 않는다.
- `[다시 짜기]` 연타 시 3초 쿨다운이 작동하고, S2↔S3 왕복 시 `done` 상태가 유지된다.
- S3-엔딩에서 `[처음으로 돌아가기]` 후 S1에 기존 입력 데이터가 그대로 남아 있다.

**권장 커밋:** `feat(result,focus): enforce task-only reschedule, cooldown, copy modal, and focus lock`

---

## Phase 5. Gemini API 서버리스 연동 & 6단계 방어

> **구현 전 확인:** `AGENTS.md` 규칙에 따라 `app/api/comment/route.ts` 작성 전 `node_modules/next/dist/docs/`에서 Next.js 16 Route Handler 문서를 먼저 확인합니다.

### 수정/생성 대상
- `app/api/comment/route.ts` (신규) — `POST /api/comment`
- `lib/ai-comment.ts` (신규) — 압축 `lines` 직렬화 + 해시 캐시 확인 + 3초 타임아웃 Fetch
- [components/schedule/schedule-app.tsx](../components/schedule/schedule-app.tsx), [components/schedule/result-screen.tsx](../components/schedule/result-screen.tsx)

### 작업 체크리스트 (PRD §7.2 6단계 방어 전수 구현)
- [x] **1단계 — 경량 모델 + Thinking 최소화:** `GEMINI_MODEL`에 Flash-Lite 계열 지정(`gemini-2.5-flash-lite`), `2.5` 모델 시 `thinkingConfig: { thinkingBudget: 0 }` 적용
- [x] **2단계 — 해시 캐싱 + 3초 쿨다운:** `aiCommentCache.hash === buildPlanHash(...)`면 `/api/comment` 미호출
- [x] **3단계 — 클릭 트리거 전용:** 입력 중 실시간 호출 금지, `[일정 짜기]`·배치 변경된 `[다시 짜기]` 시에만 1회 호출
- [x] **4단계 — 429 / 5xx / 3000ms 타임아웃 Fail-fast:** `AbortController(3000ms)`, 재시도 금지, 즉시 `200 OK` `{ comment, source: "fallback" }` 반환
- [x] **5단계 — 압축 직렬화 + 출력 상한:** `lines: string[]` (`"09:00-12:00 [고정] 전공수업"`), `maxOutputTokens: 150`, 빈 배열/초과 요청 클라이언트 사전 차단
- [x] **6단계 — 서버리스 단 보호:** `ALLOWED_ORIGINS` 및 `*.vercel.app` Preview 패턴 검증, 항목 최대 **25개** · 본문 최대 **1,200자** 상한
- [x] 로딩 문구(`"배치 이유를 정리하고 있어요."`) 연결, Phase 0 결정에 따라 테스트용 `"정상 / 폴백 예시"` 토글 `dev` 전용 유지
- [x] 클라이언트 번들에 `GEMINI_API_KEY`가 노출되지 않음을 서버 전용 파일(`app/api/comment/route.ts`) 분리로 보장

### 완료 조건 (DoD)
- S1↔S2 왕복 및 F5 새로고침 시 `/api/comment` 중복 호출 **0건**
- 잘못된 `GEMINI_API_KEY` / 오프라인 / 3초 지연 상황에서 로딩 멈춤 없이 **3초 이내** 조건부 폴백 문구 전환
- 요청 Payload에 압축 `lines` 포맷 사용, 응답 JSON은 `{ comment, source }` 고정

**권장 커밋:** `feat(api): add /api/comment with Gemini Flash-Lite and 6-step free-tier guard`

---

## Phase 6. 추가 디자인 개편 & 브랜딩 폴리시 (배포 전 선행)

배포·최종 QA에 들어가기 전에 화면 디자인과 캐릭터 브랜딩을 먼저 확정합니다.

### 작업 체크리스트
- [x] **1차 모몽가 전환 & 뽀모도로 타이머 반영 (`0d8773b`)**
  - 마스코트 이미지 교체 (`public/assets/momonga.webp`, `17KB`)
  - S3 포커스 모드 원형 뽀모도로 타이머 추가 (`components/schedule/pomodoro-timer.tsx`)
  - 모몽가 반말 톤 적용 (UI 전체 문구 + `/api/comment` 시스템 프롬프트)
- [x] **추가 디자인 변경 작업 진행** *(먼작귀 파스텔 테마, 투명 누끼 18종+책 읽는 모몽가, 포커스 `[이전]` 버튼, 포커스 전용 모몽가 5종, KST 미니 캘린더 반영 완료 · `27b4720`)*
- [x] **상황별 모몽가 포즈 에셋 정리 (선택)**
  - `public/assets/chiikawa/` 투명 배경 제거 WebP **19종** (`440×440`, 몸통 불투명 처리 완료)
  - 미사용 중복 에셋(`momonga-reading.jpg`, `momonga.png`, `momonga.webp`) 제거 완료
- [x] **컴포넌트 명칭 & 문서 정합성 업데이트 (선택)**
  - `shih-tzu-mascot.tsx` → `components/schedule/chiikawa-mascot.tsx` (`ChiikawaMascot`) 리네이밍 완료
  - 확정 디자인 사양을 `docs/screen-design.md`, `docs/design-improvement-plan.md`, `docs/README.md`에 역반영 완료
- [x] **디자인 변경분 빌드·타입 검증 & GitHub 푸시** (`npx tsc --noEmit && npm run build`, `git push origin main` → `27b4720`)

### 완료 조건 (DoD)
- 모든 화면(S1/S2/S3/엔딩)의 모바일(`360×640`)·PC 디자인과 뽀모도로 타이머 UI가 확정되어 있다.
- 디자인 변경 완료 후 `npx tsc --noEmit` 및 `npm run build` 오류 0건, 최신 커밋이 `origin/main`에 푸시되어 있다.

**권장 커밋:** `feat(design): complete Momonga visual polish and sync design docs`

---

## Phase 7. 통합 QA, Vercel 배포 & 지인 테스트 (마무리)

Phase 6 디자인 작업이 모두 끝난 뒤 배포와 최종 검증을 진행합니다.

### 작업 체크리스트
- [x] Phase 0~5 기준 정적 검증 및 프로덕션 빌드 통과 (`logs/2026-12-29-mvp-qa.md`)
  ```bash
  npx next typegen && npx tsc --noEmit && npm run build
  ```
- [x] **최종 디자인 반영 후 재빌드 & 번들 검증** (`npm run build` `642ms` PASS, `.next/static/` 시크릿 노출 0건 재확인)
- [ ] **PRD §9 인수 기준 7개 전수 테스트** *(로직 단언 테스트 통과, 브라우저·실키 최종 확인 대기)*
  - [ ] **1분 컷 & 마스코트 가시성:** 모바일 `360×640` 첫 화면 노출 및 60초 내 `[일정 짜기]` 통과
  - [x] **자정 넘김·예시:** 기본(`02:00`) 방 청소 배치/빨래 미배치, 밤샘(`04:00`) 빨래 배치 *(Phase 1 단언 통과)*
  - [x] **유효성·충돌:** 빈 값·역전·고정 겹침 차단, `06:00~09:00` 표시, `[시간 바꾸기]` 할 일 전용 및 비중복 *(Phase 1·3·4 반영 및 단언 통과)*
  - [x] **토큰 방어:** S1↔S2 왕복·F5 중복 호출 0건, 압축 `lines`, `maxOutputTokens: 150` *(Phase 5 구현 및 단언 통과)*
  - [ ] **429 / 오프라인 폴백:** 잘못된 키·오프라인·3초 지연 시 3초 이내 전환 *(키 미설정 폴백 단언 통과, 브라우저 확인 대기)*
  - [x] **파싱 오류 복구:** `schedule_navi_mvp_v3` 손상 후 새로고침 시 빈 상태 정상 복구 *(Phase 2 단언 통과)*
  - [x] **문구·복사:** 전 화면 2줄 초과 문구 0건, `[하루 스케줄 내비 결과]` + `새벽` 표기 포함 *(Phase 1 단언 완료 — Phase 6 최종 문구 기준 재확인)*
- [x] **GitHub 최종 푸시** (`origin/main` 최신 커밋 동기화 확인)
- [x] **Vercel 배포:** `https://gs-project-six.vercel.app` 프로덕션 배포 및 `/`, `/api/comment`, `/api/guestbook` `200 OK` 응답 검증 완료 *(실키 `GEMINI_API_KEY` · `DATABASE_URL` 연결 시 즉시 실DB/실AI 전환)*
- [ ] **지인 3~5명 실사용 테스트** (PRD §2.3 성공 지표 측정) 및 결과를 `docs/logs/YYYY-MM-DD-mvp-qa.md`에 기록

### 완료 조건 (DoD)
- PRD §9 체크리스트 7개 모두 통과
- Production 배포 링크에서 시크릿 모드 포함 전체 S1→S2→S3→엔딩 플로우 정상 동작

**권장 커밋:** `chore(release): pass MVP v0.3 QA checklist and document test results`

---

## Phase 8. 무기명 방명록 Neon DB 연동 (Vercel Marketplace · 선행/병행)

Vercel에서 바로 연결할 수 있는 **Neon (Serverless Postgres)**을 이용해 누구나 로그인 없이 방명록을 남길 수 있도록 백엔드 저장소를 전환합니다.

### 수정/생성 대상
- `package.json` — `@neondatabase/serverless` 패키지 추가
- [app/api/guestbook/route.ts](../app/api/guestbook/route.ts) — Supabase REST → **Neon `DATABASE_URL` / `POSTGRES_URL`** 연동 (미설정 시 메모리 폴백 유지)
- [components/schedule/guestbook-modal.tsx](../components/schedule/guestbook-modal.tsx) — 안내 문구(`Neon DB 연결 시 영구 저장`) 갱신
- `.env.example` — `DATABASE_URL` 템플릿으로 정리
- `docs/neon-guestbook.sql` (신규, 기존 `supabase-guestbook.sql` 대체)

### 작업 체크리스트
- [x] **방명록 UI & API 기본 골격 구현 (`891e271`)** — S1 상단 `방명록` 버튼, `GuestbookModal`, 닉네임(15자)/내용(200자) 검증, 메모리 폴백
- [x] **Neon 드라이버 설치:** `npm install @neondatabase/serverless`
- [x] **Neon DB 연동 (`app/api/guestbook/route.ts`):**
  - `process.env.DATABASE_URL || process.env.POSTGRES_URL` 읽기 (Vercel Neon 통합 시 자동 주입되는 키 모두 지원)
  - 최초 요청 시 `CREATE TABLE IF NOT EXISTS guestbook (...)` 안전 초기화 또는 SQL 스크립트 실행 지원
  - `GET`: 최신 30건 `SELECT id, nickname, message, created_at FROM guestbook ORDER BY created_at DESC LIMIT 30`
  - `POST`: 파라미터 바인딩(`sql\`INSERT INTO guestbook ...\``)으로 SQL Injection 원천 차단 후 `201 Created` 반환
  - 연결 문자열 미설정 시 기존 메모리 폴백 유지
- [x] **환경변수 & SQL 정리:** `.env.example`에 `DATABASE_URL=` 반영, `docs/neon-guestbook.sql` 작성
- [x] **검증 & 푸시:** `npx tsc --noEmit && npm run build` (`569ms`), API 단언 테스트, `.next/static/` 시크릿 노출 0건 확인, `git push origin main`
- [ ] **Vercel Neon 연동 확인:** Vercel 대시보드(`Storage → Create Database → Neon`) 연결 → 자동 주입된 `DATABASE_URL`로 재배포 후 글 작성·새로고침 영구 유지 확인

### 완료 조건 (DoD)
- `DATABASE_URL` 미설정 상태(로컬)에서는 메모리 폴백으로 정상 동작한다.
- Vercel에 Neon DB 연결 후 새로고침·다른 브라우저에서 접속해도 방명록 글이 유지된다.
- 클라이언트 번들에 `DATABASE_URL`이 노출되지 않는다.

**권장 커밋:** `feat(guestbook): connect anonymous guestbook to Vercel Neon Postgres`

---

## Post-MVP 확장 백로그 (v0.4+)

MVP 배포·검증 완료 후 순차 착수합니다.
1. **v0.4 (DB & 계정 부착):** `ScheduleRepository` 구현체만 `SupabaseScheduleRepository` 등으로 교체 + 소셜 로그인으로 기기 간 동기화
2. **v0.5 (데이터 기반 개인화):** 누적 완료/미배치 기록 기반 소요시간 오차 보정 및 맞춤형 AI 코멘트
3. **v0.6 (연동 확장):** `.ics` 캘린더 내보내기 및 주간 일정 회고 뷰
