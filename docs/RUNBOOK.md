# 운영 매뉴얼

## 확인할 곳

- 운영 화면 https://eversync-ryushin01.pages.dev/ 와 `owner/`, `picking/`, `admin/`
- GitHub Actions의 CI·Deploy 실행 결과(`gh run list`), Cloudflare Pages 대시보드의 배포 목록
- 서버·DB가 없어 모니터링할 백엔드는 없습니다.

## 시나리오별 조치

### 배포가 실패함

1. Deploy 실행 로그에서 빌드·`validate:html`·`wrangler pages deploy` 중 어느 단계인지 봅니다.
2. `wrangler` 인증 오류면 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)과 `CLOUDFLARE_ACCOUNT_ID` 비밀 값을 확인합니다.
3. 원인을 고친 뒤 Actions에서 Deploy를 `workflow_dispatch`로 다시 실행합니다.

### 새로 고치면 404가 뜸

화면 경로마다 `index.html` 복사본을 만듭니다. 새 경로를 만들었다면 `scripts/assemble-site.mjs`의 경로 목록에 더했는지 확인합니다. 바뀌는 값은 경로가 아니라 `?id=` 같은 검색 값으로 둡니다.

### 화면이 비거나 데이터가 이상함

데이터는 브라우저 `localStorage`에만 있습니다. 화면의 **데이터 초기화**(한 번 더 확인)로 시드 상태로 돌아갑니다. 저장값이 깨졌거나 버전이 다르면 읽을 때 `appStateSchema` 검증에서 걸려 처음 상태로 다시 만듭니다. 데모 모드(`VITE_DEMO`)가 꺼진 빌드는 빈 상태에서 시작하므로 배포 변수를 확인합니다.

### 헤더·CSP 문제(스크립트가 막힘)

`deploy/_headers`와 빌드한 HTML의 CSP `<meta>`(`eversyncSecurityMeta`) 둘 다 확인합니다. 외부 요청을 새로 들이면 CSP가 막고 오프라인 E2E가 실패합니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`의 `### 수정`에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
