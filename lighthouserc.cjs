// Lighthouse CI: 빌드한 사이트(dist/site)를 GitHub Pages처럼 띄우고 네 앱 첫 화면을 3번씩 재서 중앙값으로 판단합니다.
// 결과는 파일로만 남깁니다(--upload.target=filesystem, 외부 업로드 없음). 기준은 도입 때 CI에서 잰 값(앱별).
const port = Number(process.env.LHCI_PORT ?? 4400);
const base = `http://localhost:${port}/E2E_monorepo/`;
/**
 * 앱별 기준(도입 때 CI에서 잰 중앙값). 접근성·권장사항·SEO는 그 값 그대로,
 * 성능 점수는 실행마다 흔들려(같은 빌드에서 ±0.08 관찰) 잰 값에서 0.1을 뺀 값을 하한으로 둠.
 */
const APPS = {
  hub: { path: "", performance: 0.9 },
  owner: { path: "owner/", performance: 0.93 },
  picking: { path: "picking/", performance: 0.97 },
  admin: { path: "admin/", performance: 0.85 },
};
const SHARED = { accessibility: 1, "best-practices": 0.96, seo: 1 };

module.exports = {
  ci: {
    collect: {
      startServerCommand: `PORT=${port} node scripts/serve-site.mjs`,
      startServerReadyPattern: "http://localhost",
      url: Object.values(APPS).map(({ path }) => `${base}${path}`),
      numberOfRuns: 3,
      settings: { chromeFlags: "--no-sandbox --headless=new" },
    },
    assert: {
      assertMatrix: Object.values(APPS).map(({ path, performance }) => ({
        // 그 앱 첫 화면 주소에만 맞춤
        matchingUrlPattern: `^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${path}$`,
        assertions: Object.fromEntries([
          [
            "categories:performance",
            ["error", { minScore: Math.round((performance - 0.1) * 100) / 100 }],
          ],
          ...Object.entries(SHARED).map(([key, minScore]) => [
            `categories:${key}`,
            ["error", { minScore }],
          ]),
        ]),
      })),
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
