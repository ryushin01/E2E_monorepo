import { expect, test } from "@playwright/test";

import { expectNoAxeViolations, PAGES, resolvePath } from "./helpers";

/**
 * 오프라인 검사: localhost 밖 요청을 모두 끊어도 모든 화면 축이 내용과 함께 뜨는지 봅니다.
 * 이 프로젝트는 서버·외부 API가 없고 글꼴·아이콘·로고를 번들에 담으므로 막힌 요청이 0건이어야 합니다.
 */
test.beforeEach(async ({ context }) => {
  await context.route(/^(?!https?:\/\/localhost[:/]).*/, (route) =>
    route.abort("internetdisconnected"),
  );
});

for (const target of PAGES) {
  test(`${target.name}: 네트워크 없이 내용이 뜨고 외부 요청이 없음`, async ({ page }) => {
    const external: string[] = [];
    const failed: string[] = [];
    page.on("request", (request) => {
      if (!/^https?:\/\/localhost[:/]/.test(request.url()) && !request.url().startsWith("data:"))
        external.push(request.url());
    });
    page.on("requestfailed", (request) => failed.push(request.url()));
    await page.goto(await resolvePath(page, target.path));
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const text = await page.getByRole("main").innerText();
    expect(text.trim().length).toBeGreaterThan(40);
    // 번들에 든 글꼴이 실제로 쓰임
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('600 32px "Barlow Condensed"'))).toBe(
      true,
    );
    expect(external).toEqual([]);
    expect(failed).toEqual([]);
    await expectNoAxeViolations(page);
  });
}
