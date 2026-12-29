# Phase 0 의사결정 및 환경 정리 로그 (2026-12-29)

기준 문서: [prd.md](../prd.md) / [development-plan.md](../development-plan.md)

## 1. 확정된 의사결정 (6건)

| # | 항목 | 확정 내용 | 반영 예정 페이즈 |
| :---: | :--- | :--- | :--- |
| 1 | 테마 | **따뜻한 라이트(크림·베이지) 테마로 전환** (PRD v0.3 기준) | Phase 3 (`app/globals.css`, `app/layout.tsx`) |
| 2 | PC 레이아웃 | **PC 2단 반응형 + 모바일 1단 유지** (`prd.md` §8 역반영 완료) | 유지 (Phase 3/4에서 라이트 톤과 함께 정돈) |
| 3 | 시츄 마스코트 | **커스텀 SVG 유지 + `sleepy`/`calm`/`happy` 3종 표정 확장** (`prd.md` §6.4 역반영 완료) | Phase 3 / Phase 4 |
| 4 | 할 일 제약 & `dueDate` | **PRD v0.3 통일(`40자`, `5~360분`, 빠른 칩 `30/60/90분`) + `dueDate` 직접 선택 유지** (`prd.md` §5.1 역반영 완료) | Phase 1 / Phase 3 |
| 5 | 패키지 매니저 | **`npm` 통일** (`pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json` `packageManager` 제거 완료) | Phase 0 완료 |
| 6 | S2 `"정상/폴백 예시"` 토글 | **`dev` 환경 전용 노출** (배포 빌드에서 자동 숨김) | Phase 5 |

## 2. 환경 정리 완료 항목

- `.env.example` 생성 (`GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS` 키 템플릿)
- `.gitignore`에 `!.env.example` 예외 추가 (`.env.local` 등 실제 시크릿은 계속 제외 확인)
- `pnpm-lock.yaml`, `pnpm-workspace.yaml` 제거 및 `package.json`에서 `packageManager` 필드 제거

## 3. 보류 / 사용자 직접 조치 대기

- **GitHub SSH 키 등록 및 첫 푸시:** `~/.ssh/id_ed25519.pub` (`SHA256:SigCF/haZVZEKv5EEdwAkRwVbp8yNYa+8tPKVEOU67o`)을 GitHub **Authentication Key**로 등록 후 `git push -u origin main`
- **LAN IP(`172.21.41.43:3000`) 개발 접속:** 필요 시 추후 `next.config.ts`에 `allowedDevOrigins` 추가
