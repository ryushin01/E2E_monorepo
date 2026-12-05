# 배포

## 환경

| 환경            | 주소                                  | 비고                                                                                                          |
| --------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 운영(공개 데모) | https://eversync-ryushin01.pages.dev/ | Cloudflare Pages 프로젝트 `eversync-ryushin01`. 네 앱(`/`, `owner/`, `picking/`, `admin/`)을 한 사이트에 올림 |
| 로컬            | http://localhost:4200/                | `pnpm dev`. 배포처럼 보려면 `pnpm build` 뒤 `pnpm preview`(http://localhost:4300/)                            |

## 환경 변수(이름만)

비밀값은 없습니다. 빌드 변수: `VITE_SITE_BASE`(기본 `/`), `VITE_SITE_ORIGIN`(OG 절대 주소의 출처, 기본 `https://eversync-ryushin01.pages.dev`), `VITE_DEMO`(기본 켜짐, `0`이면 빈 상태), `VITE_SYNC=zero`·`VITE_ZERO_SERVER`(Zero 모드, 기본 꺼짐). GitHub Actions 비밀 값: `CLOUDFLARE_API_TOKEN`(Pages 편집 권한), `CLOUDFLARE_ACCOUNT_ID`.

## 배포 전 점검

`pnpm check`(static, build, e2e, visual, lighthouse. 자세한 내용은 `docs/quality.md`).

## 배포 절차

1. PR을 squash 병합하면 `.github/workflows/deploy.yml`이 main 푸시 때 `pnpm build` → `pnpm validate:html` → `deploy/_headers`를 `dist/site/_headers`로 복사 → `wrangler pages deploy dist/site`를 실행합니다.
2. 배포 뒤 `/`, `owner/`, `picking/`, `admin/`과 하위 화면(새로 고침 포함)이 200인지, 화면이 실제로 그려지는지 확인합니다.
3. 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

없는 주소는 `404.html`(SPA 대체 없음)이므로 새 화면 경로를 만들면 `scripts/assemble-site.mjs`의 경로 목록에 더합니다. Cloudflare Pages는 `/x/index.html`을 `/x/`로 고쳐 주므로 `index.html`로 보내는 리디렉션 규칙은 두지 않습니다.

## 되돌리기

Cloudflare Pages 대시보드의 Deployments에서 이전 배포를 운영으로 되돌리거나, 문제를 되돌리는 PR을 병합해 다시 배포합니다. 서버에 저장하는 데이터가 없어 데이터 복구는 필요 없습니다.
