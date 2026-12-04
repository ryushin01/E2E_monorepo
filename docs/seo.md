# SEO 기초

- 각 앱 `index.html`에 고유한 `<title>`과 `<meta name="description">`(한국어)을 둡니다. 브랜드 플러그인(`eversyncBrand`, `libs/ui/src/brand/vite-plugin.ts`)이 빌드 때 `<link rel="canonical">`(절대 주소, base 경로 포함)과 Open Graph·Twitter 카드 메타를 넣고, 허브에는 JSON-LD `WebSite`(name·url·description·inLanguage `ko`)도 넣습니다.
- 허브 `index.html`의 `#root` 안에 시각적으로 숨긴 `<h1>`이 있어 자바스크립트 없이도 제목이 읽힙니다. 앱이 그려지면 React가 이 자리를 대체하고, 화면에는 기존 큰 제목(`Ever Sync`)이 `<h1>`으로 하나만 남습니다.
- `pnpm build`의 마지막 단계 `scripts/generate-seo.mjs`가 `dist/site/sitemap.xml`(허브와 세 앱 4개 주소, `lastmod`는 빌드 날짜 UTC)을 만들고 `og-image.png`가 PNG 1200×630인지 확인합니다. 외부 요청이 없어 오프라인에서도 빌드됩니다. `og-image.png` 자체는 원본 로고(`logo-original.jpg`)에서 만들어 `libs/ui/src/brand`에 둔 파일을 허브 빌드가 사이트 루트로 내보냅니다.
- sitemap 주소: https://eversync-ryushin01.pages.dev/sitemap.xml
- 하위 경로 사이트(`/EverSync_monorepo/`)라 도메인 루트의 `robots.txt`는 이 저장소에서 둘 수 없어 만들지 않습니다. 검색 도구(Search Console 등)에는 위 sitemap 주소를 직접 등록합니다.
- 검사: `scripts/seo.test.mjs`(`pnpm test`에 포함, `node --test scripts/seo.test.mjs`), `e2e/seo.spec.ts`(빌드 결과의 sitemap·메타·canonical·h1·JSON-LD).
