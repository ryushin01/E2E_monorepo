# 품질 검사와 CI

모두 무료 도구입니다(Vitest v8 커버리지, Playwright, axe, size-limit, Lighthouse CI). 외부 업로드·원격 캐시(Nx Cloud 등)는 쓰지 않습니다.

## 한 명령: `pnpm check`

`scripts/check.mjs`가 CI와 같은 검사를 단계별로 돌리고, CI도 이 스크립트를 부릅니다. 끝에 단계별 시간을 찍습니다.

| 단계         | 내용                                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| `static`     | ESLint · Prettier · Nx affected로 바뀐 프로젝트만 Steiger·`tsc`·Vitest(커버리지) · 스크립트 테스트 · 커버리지 표 |
| `build`      | 사이트 빌드 · html-validate · Zero 모드 빌드(`dist/site-zero`) · size-limit                                      |
| `e2e`        | Playwright `desktop`·`offline`·`zero-fallback`(흐름·axe·오프라인·Zero 대체 동작)                                 |
| `visual`     | 시각 회귀(Playwright 공식 Docker 이미지에서)                                                                     |
| `lighthouse` | Lighthouse CI(파일로만 저장). `site`는 사이트 빌드만(Lighthouse 작업용)                                          |

```bash
pnpm check                    # 모든 단계
pnpm check static build       # 고른 단계만
pnpm check --all              # affected 대신 모든 프로젝트
E2E_PORT=4310 LHCI_PORT=4410 pnpm check   # 다른 세션과 포트가 겹칠 때
```

- affected 기준은 `NX_BASE`(없으면 `origin/main`)와 `NX_HEAD`(없으면 작업 트리)입니다.
- 시각 회귀는 Linux 컨테이너 밖(macOS 등)이면 `docker run mcr.microsoft.com/playwright:v<버전>-noble`로 돌립니다(로컬 colima 가능). 작업 트리가 Docker에 마운트되는 경로(홈 아래 등)에 있어야 합니다.

## 커버리지

- `vitest.coverage.ts`의 `coverage()`를 모든 프로젝트(`libs/*`, `apps/*`)의 Vitest 설정이 씁니다. `pnpm test`가 늘 커버리지를 재고, 기준 아래면 실패합니다.
- 로직 계층은 문장·분기·함수·줄 모두 80%: `libs/domain` 전체(발주 계획·피킹·유통기한·정산 규칙)와 `libs/data`의 `reducer.ts`·`store.ts`·`sync.ts`(`createSwitchableStore`).
- 그 밖은 도입할 때 잰 값을 내림한 기준선입니다(프로젝트별, 각 `vitest.config.ts`·`vite.config.ts`). 테스트를 더해 값이 오르면 기준선도 올립니다.
- `scripts/coverage-summary.mjs`가 프로젝트별 표를 만들어 CI에서는 `$GITHUB_STEP_SUMMARY`에 씁니다.

## 시각 회귀

- `e2e/visual.spec.ts`: 첫 화면과 세 앱의 모든 화면(11개)을 데스크톱(1366×900)·태블릿(820×1180)·모바일(360×800)로 전체 페이지를 찍어 `e2e/__screenshots__/`의 기준 이미지와 비교합니다(허용 차이 0.2%).
- 시드 데이터가 오늘 날짜로 만들어지므로 시각을 2026-11-27 09:00(KST)로 고정합니다. 움직임은 끕니다.
- 기준 이미지는 Linux(공식 Docker 이미지·CI 컨테이너)에서만 만듭니다. 화면을 일부러 바꿨다면 `pnpm build && pnpm e2e:visual --update-snapshots`로 다시 만들어 함께 커밋합니다.

## 성능 예산

- size-limit(`.size-limit.json`): 앱별 JS·CSS(gzip). 도입 때 잰 값(KB 올림)이 기준입니다.
- Lighthouse CI(`lighthouserc.cjs`): 네 앱 첫 화면을 3번씩 재 중앙값으로 판단합니다. 결과는 `.lighthouseci/`에만 남깁니다(`--upload.target=filesystem`). 표는 CI 작업 요약과 로컬 화면에 찍습니다(`scripts/lighthouse-summary.mjs`).

| 앱      | 성능(잰 값 → 하한) | 접근성 | 권장사항 | SEO |
| ------- | ------------------ | ------ | -------- | --- |
| 첫 화면 | 90 → 80            | 100    | 96       | 100 |
| 점주    | 93 → 83            | 100    | 96       | 100 |
| 피킹    | 89 → 79            | 100    | 96       | 100 |
| 어드민  | 85 → 75            | 100    | 96       | 100 |

- 잰 값은 도입 때 CI 두 번의 중앙값 중 낮은 값입니다. 성능 점수는 같은 코드에서도 실행마다 흔들려(피킹 97 → 89 관찰) 잰 값에서 0.1을 뺀 값을 하한으로 둡니다. 나머지는 잰 값 그대로입니다. 기준은 낮추지 않습니다.
- 권장사항 96은 Chrome Issues 패널의 CSP 항목(`inspector-issues`) 때문입니다.

## 접근성

- axe(WCAG 2.0·2.1·2.2 A/AA 태그)를 모든 화면(`e2e/a11y.spec.ts`)과 주요 상태(`e2e/offline.spec.ts`: 발주 → 피킹 → 출고 → 검수 → 정산, 유통기한 재고 폐기·입고 오류·입고, 어드민 발주 상태별 목록)와 Zero 대체 안내(`e2e/zero-fallback.spec.ts`)에서 돌립니다. Lighthouse 접근성 점수도 기준에 넣습니다.

## CI(`.github/workflows/ci.yml`)

- 경로 필터: 작업마다 첫 단계(`scripts/ci-changes.sh`)에서 문서(`*.md`, `docs/`)만 바뀌었으면 나머지 단계를 건너뜀(작업은 통과). 필터 작업을 따로 두면 러너 배정을 한 번 더 기다려 느려져 작업 안에 둠
- `check`(필수 검사): `pnpm check static`(Nx affected)
- `e2e`: `pnpm check build e2e`. 한 번 빌드한 결과를 E2E가 다시 씀. Playwright 브라우저(`~/.cache/ms-playwright`)를 캐시해 맞으면 시스템 의존성만 설치. 워커는 러너 코어 수만큼
- `visual`: Playwright 공식 이미지 컨테이너에서 `pnpm check site visual`(기준 이미지와 같은 글꼴 환경, 브라우저 포함)
- `lighthouse`: 앱마다(매트릭스 4개) 나란히 `LHCI_APP=<앱> pnpm check site lighthouse`. 크롬은 캐시한 Playwright 브라우저
- 빌드는 작업마다 Nx 캐시에서 되살리므로(4초 안팎) 작업을 나란히 두고 결과물을 주고받지 않음
- 캐시: pnpm 저장소(`setup-node`), Nx 로컬 캐시(`NX_CACHE_DIRECTORY=.nx/cache`)와 Vitest·Vite 캐시(`apps/*`·`libs/*`의 `node_modules/.vite`)를 `actions/cache`로
- `concurrency`로 같은 브랜치의 이전 실행 취소
- 실패할 때만 Playwright 리포트·차이 이미지·Lighthouse 결과를 올림(7일 보관)
- 필수 검사는 `Lint · FSD · Format · Typecheck · Test` 하나(이름을 바꾸면 main 보호 설정도 바꿔야 함)
