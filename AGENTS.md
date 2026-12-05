# EverSync_monorepo — 에이전트 작업 안내

이 파일은 이 저장소의 규칙입니다. 자세한 내용은 `README.md`, `docs/architecture.md`, `docs/demo-offline.md`, `docs/quality.md`, `docs/design.md`, `CHANGELOG.md`에 있습니다. 개발·운영 문서: `docs/DEVELOPMENT.md`·`DEPLOYMENT.md`·`RUNBOOK.md`, 결정 기록 `docs/adr/`, 로드맵 `ROADMAP.md`, 보안 `SECURITY.md`.

## 1. 프로젝트 개요

- EverSync(에버싱크, 옛 이름 E2E): 식당의 일일 식자재 발주 → 창고 피킹 → 출고·납품 → 정산과 유통기한 기준 재고를 하나로 잇는 서비스입니다. 매장·식자재·주문은 모두 가상의 한식 체인 '한끼'의 데이터입니다.
- 화면 축: 점주 모바일 앱(React Native, `/owner/`) · 피킹 태블릿 앱(`/picking/`) · 유통사 어드민 웹(`/admin/`), 그리고 세 축으로 들어가는 첫 화면(`/`)
- 운영(공개 데모): https://eversync-ryushin01.pages.dev/ — Cloudflare Pages(프로젝트 `eversync-ryushin01`), 네 앱을 한 사이트(도메인 루트)에 올려 브라우저 저장소를 함께 씀. 2026-12-05 GitHub Pages에서 옮기고 이름을 E2E에서 EverSync로 바꿈
- 기본 모드는 백엔드가 없습니다(선택 모드: 로컬 Docker의 Zero 연결, `docs/sync-zero.md`). 데이터는 브라우저 `localStorage`(네이티브는 메모리)에만 둡니다. 백엔드를 새로 만들게 되면 먼저 보고합니다.

## 2. 기술 스택과 구조

- Nx 24 + pnpm workspaces, Vite 8, React 19, TypeScript 6(strict), TanStack Router(코드 기반 라우트), Emotion(웹), React Native 0.88 + react-native-web(점주 앱), Lucide 아이콘, 로고 이미지(WebP·PNG), zod 4, Cloudflare Pages, html-validate
- `libs/domain`: 계산 순수 함수(레시피 필요량, FEFO 할당, 발주 계획, 피킹, 납품 검수, 정산·부가세, 상태 전이)와 zod 스키마·카탈로그. 화면 코드 없이 단위 테스트로만 검증합니다.
- `libs/data`: 전체 상태 스키마, 순수 리듀서(`reduce`), 데모 시드(`createDemoState`, 리듀서로 만듦), 저장소(`createAppStore`·`createBrowserStore`, 다른 탭 변경 반영), React 훅(`@eversync/data/react`), 선택자
- `libs/ui`: 디자인 토큰(`@eversync/ui/tokens`, RN과 공용), 웹 공통 컴포넌트(Emotion), 글꼴(`@eversync/ui/fonts.css`), 로고·파비콘·OG 이미지(`src/brand/` 한 폴더, `@eversync/ui/brand`), 브랜드 Vite 플러그인(`eversyncBrand`: 파비콘·아이콘 링크와 OG·트위터 메타, `@eversync/ui/vite`)
- `apps/hub`(4200) · `apps/owner`(4201, RN) · `apps/picking`(4202) · `apps/admin`(4203). 앱 안은 Feature-Sliced Design(`app → pages → widgets → features → entities → shared`)이고 Steiger(`pnpm lint:fsd`)가 검사합니다. 한 페이지에서만 쓰는 UI는 그 페이지 슬라이스에 둡니다.
- 점주 앱: 화면은 React Native 컴포넌트로 쓰고, 웹 데모는 Vite에서 `react-native` → `react-native-web` 별칭으로 빌드합니다. 웹에서 HTML이 어긋나는 부분(버튼·탭·로고·아이콘)은 `*.web.tsx` 플랫폼 파일로 나눕니다. 네이티브 진입점은 `apps/owner/index.native.tsx`(Metro 설정·기기 빌드는 아직 없음).
- 로고는 파란 무한대 표시(`libs/ui/src/brand/logo.svg`, 직접 제작)입니다. 그 SVG에서 만든 `logo-160/320/640.webp`·`logo-640.png`, `favicon.ico`(16·32·48), `icon-512.png`·`apple-touch-icon.png`(로고 바탕색으로 꽉 채움), `og-image.png`(1200×630)를 같은 폴더에 둡니다. 웹·점주 앱·플러그인이 모두 이 폴더에서만 읽습니다. 바꾸는 방법은 `docs/design.md`의 "로고"를 봅니다. 대체 텍스트는 "EverSync"이고, 옆에 "EverSync" 글자가 있으면 장식(`alt=""`)입니다. 프라이머리 컬러는 로고의 `#00a6ed`(토큰 `signal`)입니다.

## 3. 설치·개발 명령

- 패키지 매니저: pnpm(`packageManager` 고정), Node.js 24 이상(`.node-version`)
- `pnpm install` → `pnpm dev`(네 앱, http://localhost:4200/ 에서 프록시로 같은 출처) / 하나만: `pnpm dev:owner` 등
- `pnpm build`: Nx로 네 앱을 빌드하고 `scripts/assemble-site.mjs`가 `dist/site`로 모읍니다. `pnpm preview`: `dist/site`를 배포처럼(SPA 대체 없음, 없는 주소는 404.html) http://localhost:4300/ 에 띄움
- 환경 변수(이름만): `VITE_SITE_BASE`(기본 `/`, `libs/ui/src/brand/vite-plugin.ts`의 `siteBase()`), `VITE_SITE_ORIGIN`(OG 절대 주소의 출처, 기본 `https://eversync-ryushin01.pages.dev`), `VITE_SYNC=zero`·`VITE_ZERO_SERVER`(Zero 연결 모드, 기본 꺼짐, 켜면 Docker 필요, 꺼져 있으면 번들에 Zero 코드 없음), `VITE_DEMO`(기본 켜짐, `0`이면 데모 안내 없이 카탈로그만 있는 빈 상태). 비밀 값은 없습니다. `.env` 없이 clone → install → dev/build만으로 시드 데이터로 모든 화면이 동작합니다.

## 4. 검사·테스트 명령

| 명령                                | 내용                                                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm lint` / `pnpm lint:fsd`       | ESLint(경고 0, jsx-a11y·react-hooks·`as` 금지) / Steiger(FSD)                                               |
| `pnpm lint:css`                     | Stylelint(CSS, `stylelint.config.mjs`)                                                                      |
| `pnpm format:check`                 | Prettier                                                                                                    |
| `pnpm typecheck` / `pnpm test`      | 프로젝트마다 `tsc` / Vitest + 커버리지 기준(로직 계층 80%, 그 밖은 기준선)                                  |
| `pnpm build` / `pnpm validate:html` | 사이트 빌드 / 빌드한 HTML을 html-validate(`.htmlvalidate.json`)로 검사                                      |
| `pnpm e2e`                          | Playwright(먼저 `pnpm build`): 흐름·axe·렌더링 DOM html-validate·키보드·넘침·CSP·새로 고침 200·404·오프라인 |
| `pnpm e2e:visual`                   | 시각 회귀(Playwright 공식 Docker 이미지, 기준 이미지 `e2e/__screenshots__`)                                 |
| `pnpm check [단계…]`                | CI와 같은 검사(`static`·`build`·`e2e`·`visual`·`lighthouse`, Nx affected). 자세한 내용은 `docs/quality.md`  |

- Zero 모드 로컬 검증(CI 제외): `pnpm sync:up` → `pnpm sync:api` → `pnpm sync:verify`
- E2E 전에 한 번 `pnpm exec playwright install chromium`
- 오프라인 E2E(`e2e/offline.spec.ts`, `offline` 프로젝트)는 localhost 밖 요청을 모두 끊고 모든 화면·주요 상태가 내용·글꼴·이미지·아이콘과 함께 뜨는지, 외부 요청이 0건인지, axe 위반이 없는지 봅니다. `zero-fallback` 프로젝트는 `pnpm build:zero`(`dist/site-zero`) 결과에서 zero-cache가 없을 때 기본 모드로 돌아가 안내가 뜨는지 봅니다. 포트는 `E2E_PORT`(기본 4300). 외부 요청을 새로 만들면 짧은 시간 제한 뒤 내장 데이터로 대신하고 `role="status"` 안내를 띄우는 방식을 함께 둡니다(`docs/demo-offline.md`).
- CI(`.github/workflows/ci.yml`, push main·pull_request): 문서만 바뀌면 건너뜀. `check`(필수 검사)는 `pnpm check static`, `e2e`는 `pnpm check build e2e`(Playwright 브라우저 캐시), `visual`은 Playwright 이미지 컨테이너에서 `pnpm check site visual`, `lighthouse`는 앱마다 나란히 `pnpm check site lighthouse`. 커버리지·Lighthouse 표는 작업 요약에, 실패할 때만 리포트·차이 이미지(7일). 예산: `.size-limit.json`·`lighthouserc.cjs`(기준을 낮추지 않음)
- 화면을 일부러 바꿨다면 `pnpm build && pnpm e2e:visual --update-snapshots`로 기준 이미지를 다시 만들어 함께 커밋합니다.
- 테스트 원칙(Testing Library): 사용자가 보는 동작을 검사하고 요소는 역할·이름(`getByRole`)으로 찾습니다. 계산 로직을 바꾸면 `libs/domain` 단위 테스트를 먼저 고칩니다. 버그를 고치면 고치기 전에 실패하는 테스트를 함께 넣습니다.

## 5. 코드 스타일

- Prettier(`.prettierrc`): 너비 100, 큰따옴표, 세미콜론, trailing comma all. CSS는 Stylelint(`stylelint-config-standard`). pre-commit(husky)이 스테이징 파일에만 lint-staged(eslint --fix, stylelint --fix, prettier)를 돌립니다.
- TypeScript strict(`noUncheckedIndexedAccess` 포함). `any`·`as` 단언(`as const`만 허용)·`@ts-ignore` 금지. 외부 입력(브라우저 저장소, 주소의 검색 값, 폼)은 zod로 검증합니다(`appStateSchema`, 어드민 `/orders?status=`, 주문 상세 `/order?id=`, 입고 폼).
- 정적 호스팅에서 새로 고쳐도 열리도록 화면 경로는 고정 경로만 씁니다(바뀌는 값은 `?id=` 같은 검색 값). 새 화면 경로를 만들면 `scripts/assemble-site.mjs`의 경로 목록에 더합니다(그 경로에 `index.html` 복사본을 만듦).
- 상태 변경은 모두 `store.dispatch(action)` → 순수 리듀서로 합니다. 규칙 위반은 `DomainError` 메시지로 돌려 화면에 보여 줍니다.
- 접근성(WCAG 2.2·KWCAG 2.2): 네이티브 요소 먼저, 텍스트 대비 4.5:1(토큰 주석 참고), 초점 `:focus-visible` 외곽선, 조작 크기 44px, 입력칸 레이블과 오류의 `aria-invalid`·`aria-describedby` 연결 및 첫 오류 칸으로 초점, 바뀌는 안내는 `role="status"`, 페이지마다 고유한 `<title>`, 본문 바로가기, 움직임 줄이기 존중
- 디자인은 The Last Reviews(허락받은 레퍼런스)의 구도·연출을 따릅니다. 토큰과 규칙은 `docs/design.md`.

## 6. Git·PR

- GitHub Flow: `main`에 직접 커밋·푸시하지 않고 최신 `main`에서 `feat/…`·`fix/…`·`docs/…`·`chore/…` 등 브랜치를 만들어 PR로 병합합니다. PR은 목적 하나로 작게, 본문에 무엇·왜·검사 결과를 적습니다.
- 커밋: Conventional Commits `<타입>: <한국어 요약> x.y.z`(버전을 올린 PR만 끝에 버전). squash 병합이 `(#PR)`을 덧붙입니다.
- 기여자는 ryushin01만 남깁니다. 커밋 작성자는 `ryushin0 <141554987+ryushin01@users.noreply.github.com>`이고, 이 저장소는 백엔드 코드가 없어 `Co-Authored-By` 줄을 넣지 않습니다. Actions가 커밋하면 작성자를 ryushin01로, Dependabot PR은 같은 변경을 ryushin01 커밋으로 다시 만들어 병합합니다.
- 버전: SemVer. 루트와 모든 앱·패키지의 `package.json` `version`을 같은 값으로 맞춥니다. 문서만 바뀐 PR은 버전을 올리지 않습니다.
- 변경 기록: Keep a Changelog(`CHANGELOG.md`, `## x.y.z - YYYY-MM-DD` 아래 `### 추가`·`### 변경`·`### 수정`·`### 제거`)
- 병합은 squash. CI가 통과하면 병합하고 리뷰 봇은 기다리지 않습니다.

## 7. 배포·릴리스

- Cloudflare Pages: `.github/workflows/deploy.yml`이 main 푸시 때 빌드(`VITE_SITE_BASE=/`, `VITE_SITE_ORIGIN=https://eversync-ryushin01.pages.dev`, `VITE_DEMO=1`) → `validate:html` → `deploy/_headers`(보안·캐시 헤더)를 넣어 `wrangler pages deploy`로 올립니다. 시크릿 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`. 없는 주소는 404.html(SPA 대체 없음)이라 화면 경로마다 `index.html` 복사본을 만듭니다. CSP는 `_headers`와 빌드한 HTML의 `<meta>`(`eversyncSecurityMeta`) 둘 다로 줍니다.
- 배포 뒤 `/`, `owner/`, `picking/`, `admin/`과 하위 화면(새로 고침 포함)이 200인지, 화면이 실제로 그려지는지 확인합니다.
- 릴리스: 병합 뒤 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 해당 절) → `bash ~/Documents/Archive/Backup/backup.sh` → 보관함 `EverSync_monorepo v1.0.0 고도화 계획.md`에 진행 기록 → 소개가 바뀌면 프로필 README 표 갱신

## 8. 보안·주의사항

- 비밀 값이 없습니다. `.env*`를 커밋하지 않습니다. 데모에 실제 DB 접속 정보·유료 API 키를 넣지 않습니다.
- 외부 글꼴·CDN·API를 들이지 않습니다(CSP가 `'self'`만 허용하고, 오프라인 E2E가 실패함). 글꼴은 `@fontsource`(OFL)로 번들에 넣습니다.
- 레퍼런스 사이트의 글꼴 파일·스톡 사진 같은 제3자 자료는 쓰지 않습니다. 새 자료는 라이선스를 확인하고 README 서드파티 고지에 적습니다.
- 먼저 묻기: 백엔드·서버리스 함수 추가, 새 런타임 의존성, 배포 설정 변경
- 절대 금지: `eslint-disable`·`--no-verify`로 검사 우회, `main`에 직접 푸시

## 9. 공통 규칙

규칙은 3계층입니다. 1층 전역(`~/.claude/CLAUDE.md`, OpenCode는 `~/.config/opencode/AGENTS.md`로 같은 파일) → 2층 ryushin01 공통(`~/Documents/GitHub/CLAUDE.md`, Claude Code만 읽음) → 3층 이 파일. 충돌하면 이 파일이 우선합니다. 2층을 읽지 못하는 도구를 위해 핵심을 요약합니다.

- 답변·커밋·PR·문서·주석은 한국어로 씁니다(코드·명령·식별자·고유명사 제외).
- 허락을 묻지 않고 끝까지 진행한 뒤 결과를 한 번에 보고합니다. 비용·비밀값 생성·디자인 결정·되돌리기 어려운 일·다른 조직 저장소에 공개로 글 올리기는 진행 전에 보고하고 결정을 받습니다.
- 사용자의 진행 중인 작업을 보호합니다. 커밋하지 않은 변경이나 원격에 없는 브랜치가 있으면 `git worktree add`로 따로 작업하고 끝나면 지웁니다.
- 기여자는 ryushin01만 남깁니다(6절). "끝났다·통과했다"는 명령 결과나 실제 주소 확인으로만 말합니다.
- 공개 데모는 플래그로 켜지는 데모 모드에서 시드 데이터로 모든 화면 축을 보여 주고, 데모 모드가 꺼지면 원래 동작이 그대로여야 합니다.
- 병합 뒤 릴리스·백업·보관함 기록·프로필 README 갱신은 7절을 따릅니다. 다른 세션 공지는 ryushin01 그룹 세션에만 보냅니다.
