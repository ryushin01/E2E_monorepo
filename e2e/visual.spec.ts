import { expect, test } from "@playwright/test";

import { PAGES, resolvePath } from "./helpers";

/**
 * 시각 회귀: 세 앱(와 첫 화면)의 모든 화면을 데스크톱·태블릿·모바일 크기로 찍어 기준 이미지와 비교합니다.
 * 글꼴 렌더링이 운영체제마다 달라 Playwright 공식 Docker 이미지(Linux)에서만 돌립니다(`pnpm e2e:visual`).
 * 기준 이미지는 e2e/__screenshots__/에 있고, 바꿀 때는 `pnpm e2e:visual --update-snapshots`.
 */
const VIEWPORTS = [
  { name: "desktop", width: 1366, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "mobile", width: 360, height: 800 },
] as const;

// 시드 데이터가 오늘 날짜로 만들어지므로(PO 번호·유통기한) 시각을 고정
const FIXED_NOW = new Date("2026-11-27T09:00:00+09:00");

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const target of PAGES) {
      test(target.name, async ({ page }) => {
        await page.clock.setFixedTime(FIXED_NOW);
        await page.goto(await resolvePath(page, target.path));
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const slug =
          target.path.replace(/\?.*$/, "").replace(/\W+/g, "-").replace(/-$/, "") || "hub";
        await expect(page).toHaveScreenshot(`${viewport.name}-${slug}.png`, {
          fullPage: true,
          animations: "disabled",
          caret: "hide",
        });
      });
    }
  });
}
