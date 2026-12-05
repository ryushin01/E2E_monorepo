# 보안 정책

## 취약점 제보

- GitHub의 **Security → Report a vulnerability**(비공개 보안 권고)로 알려 주세요. 공개 이슈에는 올리지 마세요.
- 재현 방법과 영향 범위를 적어 주시면 확인한 뒤 수정 버전을 릴리스하고 `CHANGELOG.md`에 남깁니다.

## 지원 버전

가장 최근에 릴리스한 버전(루트 `package.json`의 `version`)만 고칩니다.

## 비밀값과 데이터

- 기본 모드에는 서버·DB·비밀값이 없습니다. 데이터는 브라우저 `localStorage`(쓸 수 없으면 메모리)에만 있고, 읽을 때마다 `appStateSchema`(zod)로 검증합니다. `.env*`는 커밋하지 않습니다.
- 배포용 시크릿은 GitHub Actions 비밀 값 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한만)·`CLOUDFLARE_ACCOUNT_ID`뿐이고 저장소에는 이름만 있습니다.
- 선택 모드(Zero 연결, `docs/sync-zero.md`)는 로컬 Docker에서만 쓰며 공개 데모에는 켜지 않습니다. 꺼져 있으면 번들에 Zero 코드가 없습니다.
- 가상의 한식 체인 '한끼'의 데이터만 쓰며 실제 개인정보를 넣지 않습니다.

## 응답 헤더와 외부 요청

- `deploy/_headers`가 CSP(`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'` 등), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`를 붙이고, 빌드한 HTML의 CSP `<meta>`가 같은 정책을 한 번 더 겁니다. `style-src 'unsafe-inline'`은 Emotion·react-native-web이 런타임에 `<style>`을 넣기 때문입니다.
- 외부 글꼴·CDN·API를 쓰지 않습니다. 오프라인 E2E가 외부 요청 0건과 CSP를 검사합니다.
- 입력은 zod로 검증합니다(주소의 검색 값, 폼, 저장소 값). 의존성은 보안 경고가 오면 `pnpm`의 `overrides`나 업데이트로 올립니다.
