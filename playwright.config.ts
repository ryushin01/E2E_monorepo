import { defineConfig, devices } from "@playwright/test";

const PORT = 4300;

/**
 * 빌드한 사이트(dist/site)를 로컬 정적 서버로 띄워 검사합니다. 먼저 `pnpm build`.
 * - desktop·tablet·mobile: 화면 흐름, axe, html-validate, 키보드, 넘침
 * - offline: localhost 밖 요청을 모두 막고 모든 화면 축이 내용과 함께 뜨는지
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    // GitHub Pages와 같은 하위 경로. 테스트의 주소는 모두 이 기준의 상대 경로("owner/" 등)
    baseURL: `http://localhost:${PORT}/E2E_monorepo/`,
    trace: "retain-on-failure",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
  webServer: {
    command: "node scripts/serve-site.mjs",
    url: `http://localhost:${PORT}/E2E_monorepo/`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /offline\.spec/ },
    { name: "offline", use: { ...devices["Desktop Chrome"] }, testMatch: /offline\.spec/ },
  ],
});
