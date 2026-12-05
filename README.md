# EverSync(에버싱크) - 발주에서 정산까지

[![CI](https://github.com/ryushin01/EverSync_monorepo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/EverSync_monorepo/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.4.1-00a6ed)

식당이 내일 팔 메뉴 수를 넣으면 레시피로 필요한 식자재 양을 계산하고, 영업일까지 유통기한이 남은 재고를 뺀 만큼 발주합니다. 그 발주가 **창고 피킹 → 출고 → 납품 검수 → 정산**까지 끊기지 않고 이어지는, 점주·창고·유통사를 하나로 잇는 서비스입니다.

**[데모 바로 보기](https://eversync-ryushin01.pages.dev/)** · 첫 화면에서 **점주로 둘러보기**, **피커로 둘러보기**, **유통사로 둘러보기**를 누르면 됩니다.

> **프로젝트 상태:** v1.0.0 포트폴리오 프로젝트입니다. 백엔드 없이 브라우저 저장소와 시드 데이터로 동작하며, 매장·식자재·주문은 모두 가상의 한식 체인 ‘한끼’의 데이터입니다.

## 화면

| 첫 화면                                                                                                                              | 점주 앱 · 발주 계산(휴대폰)                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![어두운 바탕 가운데 파란 무한대 로고와 EVER SYNC 큰 제목, 세리프 부제, 점주·피커·유통사로 둘러보기 버튼 세 개](docs/images/hub.jpg) | <img src="docs/images/owner-plan.jpg" alt="ORDER 제목 아래 김치찌개 40, 제육볶음 30처럼 메뉴별 판매 예정 개수와 줄이기·늘리기 버튼" width="240"> |

| 점주 앱 · 계산한 발주                                                                                                                                                     | 점주 앱 · 발주 내역                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/images/owner-plan-result.jpg" alt="식자재마다 필요량, 쓸 수 있는 재고, 영업일 전 만료량과 발주 팩 수(돼지 앞다리살 2팩, 두부 3팩, 양파 충분)" width="240"> | <img src="docs/images/owner-orders.jpg" alt="발주마다 여섯 단계 진행 막대와 상태, 출고된 발주의 납품 받기(검수) 버튼" width="240"> |

| 피킹 태블릿 · 대기열                                                                                            | 피킹 태블릿 · 피킹 목록                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![접수된 발주, 피킹 중, 출고 대기, 출고됨으로 나눈 구분선 목록과 피킹 시작 버튼](docs/images/picking-queue.jpg) | ![창고 위치 A-01-1, C-01-1을 크게 적은 피킹 줄과 유통기한 배지, 담은 팩 수 조절 버튼, 오른쪽 진행 0/3줄과 요청·담음·결품 합계](docs/images/picking-pick.jpg) |

| 유통사 어드민 · 흐름                                                                                              | 유통사 어드민 · 정산                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| ![THE FLOW 제목 아래 접수·창고 작업·배송·정산 대기 금액과 곧 만료되는 창고 재고 경고](docs/images/admin-flow.jpg) | ![매장별 정산 대기 카드. 납품 완료 표와 면세·과세 공급가, 부가세, 청구 합계, 정산서 발행 버튼](docs/images/admin-settlements.jpg) |

## 데모 둘러보기

| 화면 축          | 주소                                                       | 들어가는 방법                   | 되는 것                                                                                                         |
| ---------------- | ---------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 점주 모바일 앱   | [/owner/](https://eversync-ryushin01.pages.dev/owner/)     | 첫 화면의 **점주로 둘러보기**   | 메뉴별 판매 예정 입력 → 필요량·재고·발주 팩 자동 계산 → 발주 넣기, 매장 재고(유통기한 순, 만료 폐기), 납품 검수 |
| 피킹 태블릿 앱   | [/picking/](https://eversync-ryushin01.pages.dev/picking/) | 첫 화면의 **피커로 둘러보기**   | 피킹 시작(FEFO·동선 순서 자동 할당), 팩 단위로 담기·덜 담기, 결품 기록, 피킹 완료(창고 재고 차감), 출고         |
| 유통사 어드민 웹 | [/admin/](https://eversync-ryushin01.pages.dev/admin/)     | 첫 화면의 **유통사로 둘러보기** | 단계별 흐름, 발주 목록·상세(상태 거르기, 접수 취소, 대신 납품 확인), 창고 재고·입고 등록, 정산서 발행·입금 확인 |

- 데모는 성수점 점주, 창고 피커, 유통사 담당자 한 명씩으로 바로 들어갑니다(로그인 없음).
- 세 화면이 **같은 브라우저 저장소**를 함께 씁니다. 점주 앱에서 넣은 발주가 피킹 태블릿 대기열에 나타나고, 출고하면 점주 앱에서 받을 수 있고, 받으면 어드민 정산에 올라옵니다. 탭을 여러 개 열어 두면 다른 탭의 변경이 바로 반영됩니다.
- 화면 위쪽 데모 안내의 **데이터 초기화**를 누르면(한 번 더 확인) 오늘 날짜 기준의 처음 상태로 돌아갑니다. 데이터는 이 브라우저에만 남고 서버로 가지 않습니다.
- 안 되는 것: 로그인·권한, 여러 사람이 함께 보는 실시간 데이터(서버가 없음), 결제·세금계산서 발행, 네이티브 앱 설치본(웹 데모만 배포)

## 주요 기능과 계산 규칙

- **필요량:** 메뉴별 판매 예정 개수 × 레시피(1인분 소요량)를 식자재별로 더하고 올림합니다.
- **쓸 수 있는 재고:** 영업일까지 유통기한이 남은 묶음만 셉니다(유통기한 당일까지 사용 가능). 그 전에 만료되는 양은 따로 알려 줍니다.
- **발주량:** 필요량에 안전 재고 10%를 더한 목표량에서 쓸 수 있는 재고를 빼고, 팩 단위로 올림합니다.
- **피킹(FEFO):** 먼저 만료되는 창고 묶음부터 할당하고, 이미 만료됐거나 영업일 전에 만료되는 묶음은 건너뜁니다. 모자라면 결품 줄을 만들고, 목록은 창고 위치(A-2 < A-10) 순서입니다.
- **납품:** 담아 보낸 팩이 창고 묶음의 유통기한을 그대로 이어받아 매장 재고가 됩니다.
- **정산:** 실제로 담아 보낸 양 × 발주 시점 공급가만 청구하고, 과세 품목 공급가에만 부가세 10%(원 미만 버림)를 붙입니다.
- **상태:** 발주 접수 → 피킹 중 → 피킹 완료 → 출고 → 납품 완료 → 정산 완료(접수 단계에서만 취소). 순서를 건너뛰면 이유를 알려 줍니다.

계산은 모두 `libs/domain`의 순수 함수이고 단위 테스트로 검증합니다. 자세한 구조는 [docs/architecture.md](docs/architecture.md).

## Zero 연결 모드(선택)

기본 모드(공개 데모)는 서버 없이 브라우저 저장소로 동작합니다. 로컬에서 Docker로 Zero를 띄우면 발주가 다른 기기로 실시간 동기화됩니다(주문 생애주기·정산서). 켜는 방법·한계는 [docs/sync-zero.md](docs/sync-zero.md).

## 오프라인 동작

이 프로젝트는 서버·외부 API·외부 글꼴이 없습니다. `.env` 없이 clone → install → dev/build만으로 시드 데이터로 세 화면 축이 모두 뜨고 발주 계산 → 피킹 → 재고 → 정산 흐름이 동작하며, 네트워크를 끊어도 그대로입니다. 글꼴·아이콘·로고는 번들에 들어 있습니다. Playwright `offline` 프로젝트가 localhost 밖 요청을 모두 막은 채 모든 화면(11개)과 주요 상태(발주·피킹·출고·검수·유통기한 재고·정산)를 axe와 함께 검사하고, `zero-fallback` 프로젝트가 Zero 연결 모드에서 zero-cache가 없을 때 기본 모드로 돌아가 안내가 뜨는지 봅니다. 자세한 내용은 [docs/demo-offline.md](docs/demo-offline.md).

## 기술 스택

| 구분     | 사용 기술                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 모노레포 | Nx 24, pnpm workspaces                                                                                                                           |
| 웹 앱    | Vite 8, React 19, TypeScript 6(strict), TanStack Router, Emotion, Lucide                                                                         |
| 점주 앱  | React Native 0.88, react-native-web 0.21(웹 데모), lucide-react-native·react-native-svg(네이티브)                                                |
| 데이터   | 순수 리듀서 + 브라우저 저장소(`localStorage`, zod 검증), 탭 사이 동기화                                                                          |
| 구조     | Feature-Sliced Design(Steiger)                                                                                                                   |
| 품질     | ESLint(jsx-a11y, react-hooks), Prettier, Vitest + Testing Library, Playwright E2E + axe, html-validate(빌드 HTML과 렌더링한 DOM), GitHub Actions |
| 배포     | Cloudflare Pages(한 사이트 도메인 루트에 네 앱, 보안 헤더는 `_headers`와 `<meta>`)                                                               |

## 실행 방법

```bash
corepack enable pnpm
pnpm install
pnpm dev          # http://localhost:4200/EverSync_monorepo/ (첫 화면, owner/ picking/ admin/ 프록시)
pnpm build        # dist/site
pnpm preview      # http://localhost:4300/ (배포와 같은 방식으로 띄움)
pnpm exec playwright install chromium
pnpm check        # CI와 같은 검사: lint · FSD · 서식 · 타입 · 단위(커버리지) · 빌드 · HTML · 크기 · E2E · 시각 회귀 · Lighthouse
```

- 검사 단계·커버리지 기준·시각 회귀·성능 예산·CI는 [docs/quality.md](docs/quality.md)에 있습니다. 시각 회귀는 Docker(로컬 colima 가능)가 필요합니다.
- Node.js 24 이상, pnpm은 `packageManager`에 고정된 버전을 씁니다.
- 사이트 경로는 기본 도메인 루트 `/`(Cloudflare Pages)입니다. 하위 경로에 올릴 때는 `VITE_SITE_BASE=/경로/ pnpm build`.
- `VITE_DEMO=0 pnpm build`로 빌드하면 데모 안내·둘러보기 버튼 없이 카탈로그만 있는 빈 상태로 시작합니다.

## 디자인

[The Last Reviews](https://thelastreviews-amnistie.com/en/)(Amnistie internationale Canada francophone)의 구도·타이포·여백·인터랙션·색감을 사용 허락을 받아 따랐습니다. 거의 검은 바탕과 크림색 글자, 압축된 대문자 큰 제목과 세리프 이탤릭 부제, 외곽선 대문자 버튼, 가는 구분선 목록, 차례로 떠오르는 등장 연출을 세 화면 축에 맞게 다시 구현했습니다. 그 사이트의 글꼴 파일·사진은 쓰지 않았습니다. 자세한 토큰은 [docs/design.md](docs/design.md).

## 서드파티 고지

| 자료                                        | 라이선스    | 출처                                                          |
| ------------------------------------------- | ----------- | ------------------------------------------------------------- |
| Barlow Condensed(제목·버튼 글꼴)            | SIL OFL 1.1 | Jeremy Tribby, `@fontsource/barlow-condensed`                 |
| PT Serif Italic(부제 글꼴)                  | SIL OFL 1.1 | ParaType, `@fontsource/pt-serif`                              |
| Lucide 아이콘                               | ISC         | `lucide-react`, `lucide-react-native`                         |
| EverSync 로고(무한대 표시)·파비콘·OG 이미지 | 직접 제작   | `libs/ui/src/brand/logo.svg`에서 크기별 이미지를 만듦         |
| 디자인 레퍼런스                             | 사용 허락   | The Last Reviews — Amnistie internationale Canada francophone |

한글은 시스템 글꼴(Apple SD Gothic Neo, Noto Sans KR 등)로 보입니다. 공유 미리보기(OG·트위터 카드)는 1200×630 `og-image.png`(EverSync 로고 + EverSync + 한 줄 소개)를 씁니다.

## 문서

- [AGENTS.md](AGENTS.md): 작업 규칙·명령
- [docs/architecture.md](docs/architecture.md): 구조와 데이터 흐름
- [docs/demo-offline.md](docs/demo-offline.md): 데모 모드와 오프라인 동작
- [docs/quality.md](docs/quality.md): 품질 검사(커버리지·시각 회귀·성능 예산·접근성)와 CI
- [docs/design.md](docs/design.md): 디자인 토큰과 접근성
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): 개발 준비·명령·규칙 요약
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): Cloudflare Pages 배포·되돌리기
- [docs/RUNBOOK.md](docs/RUNBOOK.md): 운영 매뉴얼
- [docs/adr/](docs/adr/): 주요 결정 기록
- [ROADMAP.md](ROADMAP.md) · [SECURITY.md](SECURITY.md)
- [CHANGELOG.md](CHANGELOG.md): 버전 기록
