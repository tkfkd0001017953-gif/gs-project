# Schedule Navi — Project Docs

스케줄 자동 정리 내비게이션(`schedule-navi`) 프로젝트의 PRD, 기획서, 화면 설계 및 작업 로그를 관리하는 폴더입니다.

## 문서 목록

| 파일명 | 문서 제목 | 기존 파일명 | 내용 요약 |
| :--- | :--- | :--- | :--- |
| [prd.md](./prd.md) | `[PRD] 스케줄 자동 정리 내비게이션 (MVP v0.3 · 최종 확정안)` | `유사랑_202222235_PRD.md` | **최신 기준 문서(Source of Truth)** — 연장 분(새벽 00:00/02:00/04:00 프리셋), `ScheduleRepository` 추상화, Gemini API 6단계 방어, QA 체크리스트, Post-MVP 로드맵 |
| [mvp-plan.md](./mvp-plan.md) | `[MVP 기획서] 스케줄 자동 정리 내비게이션 (v0.3 · PRD 정합성 반영)` | `유사랑_202222235_기획서.md` | `prd.md` v0.3과 정합성 동기화 완료 — 문제 정의, 성공 지표, In/Out-of-Scope, 3화면 플로우, 예시 데이터, 핵심 규칙, QA 및 로드맵 |
| [screen-design.md](./screen-design.md) | `[MVP 화면기획서] 스케줄 자동 정리 내비게이션 (v0.3 · ASCII 밈 에디션)` | `유사랑_202222235_화면설계.md` | `prd.md` v0.3 + Phase 6 확정 디자인(먼작귀 파스텔·모몽가 포커스 전용·뽀모도로·KST 캘린더) 반영 |
| [development-plan.md](./development-plan.md) | `[개발 계획서] 스케줄 자동 정리 내비게이션 — 페이즈 설계 (MVP v0.3)` | *(신규 작성)* | PRD v0.3 순차 구현용 **Phase 0~7** 단계별 설계 — Phase 6(추가 디자인 개편 · 모몽가 브랜딩) 후 Phase 7(통합 QA · Vercel 배포) 마무리 |
| [design-improvement-plan.md](./design-improvement-plan.md) | `[디자인 개선 계획서] 스케줄 내비 — 먼작귀 파스텔 디자인 리파인 (Phase 6)` | *(신규 작성)* | 확정 HTML 시안 기반 에셋 정리, `ChiikawaMascot` 리네이밍, 시각 디테일 통일, 문서 역반영 및 검증 체크리스트 |

## 폴더 · 파일명 규칙

- 모든 문서 파일명은 **영문 소문자 kebab-case**(`.md`)로 통일합니다.
- 개발·변경 로그는 `docs/logs/YYYY-MM-DD-<topic>.md` 형식으로 추가합니다.

## 현재 코드베이스와 문서(`prd.md` v0.3) 간 주요 차이

- **운영 시간 / 마감 프리셋:** 현재 코드는 `09:00~22:00` 고정(`lib/schedule.ts`), `prd.md`는 `00:00 / 02:00 / 04:00` 3단 야간 마감 프리셋 명세
- **저장 계층:** 현재 코드는 컴포넌트에서 `localStorage` 직접 호출(`schedule-navi-v1`), `prd.md`는 `ScheduleRepository` 추상화(`schedule_navi_mvp_v3`)
- **AI 코멘트:** 현재 코드는 목(mock) 문구 사용, `prd.md`는 Vercel Serverless Function(`POST /api/comment`) + Gemini API 6단계 방어 + 조건부 폴백
- **예시 데이터:** 현재 코드는 고정 2건 / 할 일 4건, `prd.md`는 고정 3건 / 할 일 6건
- **시츄 마스코트:** 현재 코드는 커스텀 벡터 SVG(`components/schedule/shih-tzu-mascot.tsx`), `prd.md`는 배경 투명 PNG/WebP(`/public/assets/`, 50KB 이하) 권장
- **테마 / 레이아웃:** 현재 코드는 다크 차콜 테마 + PC/모바일 반응형 레이아웃, `prd.md`는 따뜻한 라이트(크림·베이지) 톤 + 단일 칼럼 권장
