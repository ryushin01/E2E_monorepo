import { existsSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

/** 다른 세션과 겹치지 않게 E2E_PORT로 바꿀 수 있음(Zero 확인용 서버는 그다음 번호) */
const PORT = Number(process.env.E2E_PORT ?? 4300);
const ZERO_PORT = PORT + 1;
/** 시각 회귀는 E2E_VISUAL=1일 때만. Playwright 공식 Docker 이미지(Linux)에서 돌림(`pnpm e2e:visual`) */
const VISUAL = process.env.E2E_VISUAL === "1";
/** 시각 회귀 실행에는 필요 없음. CI는 늘 검사하고, 로컬은 `pnpm build:zero`로 만든 뒤에만(없으면 이 프로젝트를 건너뜀) */
const ZERO_SITE = !VISUAL && (Boolean(process.env.CI) || existsSync("dist/site-zero"));
if (!ZERO_SITE && !VISUAL && !process.env.TEST_WORKER_INDEX)
  console.warn("dist/site-zero가 없어 zero-fallback 검사를 건너뜁니다(pnpm build:zero).");

/**
 * 빌드한 사이트(dist/site)를 로컬 정적 서버로 띄워 검사합니다. 먼저 `pnpm build`.
 * - desktop·tablet·mobile: 화면 흐름, axe, html-validate, 키보드, 넘침
 * - offline: localhost 밖 요청을 모두 막고 모든 화면·주요 상태가 내용과 함께 뜨는지
 * - zero-fallback: Zero 연결 모드로 빌드한 사이트(dist/site-zero, 먼저 `pnpm build:zero`)에서
 *   zero-cache가 없을 때 기본 모드로 돌아가고 안내가 뜨는지
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // CI 러너(4코어)를 다 씀. 로컬은 기본값(코어의 절반)
  workers: process.env.CI ? "100%" : undefined,
  // CI는 실패할 때 올릴 HTML 리포트도 남김(열지 않음)
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : "list",
  // 기준 이미지는 Linux(공식 Docker 이미지·CI)에서만 만들므로 운영체제 이름을 붙이지 않음
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002 } },
  use: {
    // GitHub Pages와 같은 하위 경로. 테스트의 주소는 모두 이 기준의 상대 경로("owner/" 등)
    baseURL: `http://localhost:${PORT}/E2E_monorepo/`,
    trace: "retain-on-failure",
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  },
  webServer: [
    {
      command: "node scripts/serve-site.mjs",
      url: `http://localhost:${PORT}/E2E_monorepo/`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT) },
    },
    ...(ZERO_SITE
      ? [
          {
            command: "node scripts/serve-site.mjs",
            url: `http://localhost:${ZERO_PORT}/E2E_monorepo/`,
            reuseExistingServer: !process.env.CI,
            env: { PORT: String(ZERO_PORT), SITE_DIR: "dist/site-zero" },
          },
        ]
      : []),
  ],
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /(offline|zero-fallback|visual)\.spec/,
    },
    { name: "offline", use: { ...devices["Desktop Chrome"] }, testMatch: /offline\.spec/ },
    ...(VISUAL
      ? [{ name: "visual", use: { ...devices["Desktop Chrome"] }, testMatch: /visual\.spec/ }]
      : []),
    ...(ZERO_SITE
      ? [
          {
            name: "zero-fallback",
            use: {
              ...devices["Desktop Chrome"],
              baseURL: `http://localhost:${ZERO_PORT}/E2E_monorepo/`,
            },
            testMatch: /zero-fallback\.spec/,
          },
        ]
      : []),
  ],
});
