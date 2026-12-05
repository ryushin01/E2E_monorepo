# 개발 가이드

## 준비

- Node.js 24 이상(`.node-version`), pnpm(`packageManager` 고정): `corepack enable pnpm` → `pnpm install`
- E2E 전에 한 번 `pnpm exec playwright install chromium`
- `.env` 없이 clone → install → dev/build만으로 시드 데이터로 모든 화면이 동작합니다.

## 실행

| 명령           | 내용                                                                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`     | 네 앱을 함께(http://localhost:4200/ 에서 프록시로 같은 출처). 하나만: `pnpm dev:hub`·`dev:owner`·`dev:picking`·`dev:admin` |
| `pnpm build`   | Nx로 네 앱을 빌드하고 `dist/site`로 모음                                                                                   |
| `pnpm preview` | `dist/site`를 배포처럼 http://localhost:4300/ 에 띄움                                                                      |

## 검사

| 명령                                                  | 내용                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm lint` / `pnpm lint:css` / `pnpm lint:fsd`       | ESLint(경고 0, jsx-a11y·react-hooks·`as` 금지) / Stylelint / Steiger(FSD) |
| `pnpm format:check`                                   | Prettier                                                                  |
| `pnpm typecheck` / `pnpm test`                        | 프로젝트마다 `tsc` / Vitest(커버리지 기준 포함)                           |
| `pnpm validate:html` / `pnpm e2e` / `pnpm e2e:visual` | 빌드한 HTML 검사 / Playwright / 시각 회귀                                 |
| `pnpm check [단계…]`                                  | CI와 같은 검사(`static`·`build`·`e2e`·`visual`·`lighthouse`)              |

커밋하면 husky의 pre-commit이 스테이징된 파일에만 lint-staged(ESLint --fix, Stylelint --fix, Prettier)를 돌립니다. `--no-verify`로 우회하지 않습니다.

## 규칙 요약

- 앱 안은 Feature-Sliced Design, 상태 변경은 모두 `store.dispatch(action)` → 순수 리듀서입니다. 구조는 `docs/architecture.md`.
- TypeScript strict, `any`·`as`(`as const` 제외)·`@ts-ignore` 금지, 외부 입력은 zod 검증입니다.
- 계산 로직을 바꾸면 `libs/domain` 단위 테스트를 먼저 고칩니다. 버그를 고치면 고치기 전에 실패하는 테스트를 넣습니다.
- 커밋은 Conventional Commits, 버전을 올린 PR만 끝에 `x.y.z`. 버전은 루트와 모든 앱·패키지 `package.json`을 같은 값으로 맞춥니다.
