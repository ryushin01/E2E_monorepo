// Lighthouse CI: 빌드한 사이트(dist/site)를 GitHub Pages처럼 띄우고 네 앱 첫 화면을 3번씩 재서 중앙값으로 판단합니다.
// 결과는 파일로만 남깁니다(--upload.target=filesystem, 외부 업로드 없음). 기준은 도입 때 CI에서 잰 값(앱별).
const port = Number(process.env.LHCI_PORT ?? 4400);
const base = `http://localhost:${port}/E2E_monorepo/`;
const APPS = { hub: "", owner: "owner/", picking: "picking/", admin: "admin/" };

module.exports = {
  ci: {
    collect: {
      startServerCommand: `PORT=${port} node scripts/serve-site.mjs`,
      startServerReadyPattern: "http://localhost",
      url: Object.values(APPS).map((path) => `${base}${path}`),
      numberOfRuns: 3,
      settings: { chromeFlags: "--no-sandbox --headless=new" },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
