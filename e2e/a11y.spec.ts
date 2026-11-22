import { expect, test } from "@playwright/test";

import { expectNoAxeViolations, expectValidHtml, PAGES, resolvePath } from "./helpers";

for (const target of PAGES) {
  test.describe(target.name, () => {
    test("axe 위반 0건, 렌더링한 HTML이 html-validate를 통과, 페이지 제목이 고유", async ({
      page,
    }) => {
      await page.goto(await resolvePath(page, target.path));
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      if (target.heading)
        await expect(page.getByRole("heading", { level: 1, name: target.heading })).toBeVisible();
      await page.waitForTimeout(1500); // 등장 애니메이션이 끝난 뒤 대비를 봄
      await expectNoAxeViolations(page);
      await expectValidHtml(page);
      await expect(page).toHaveTitle(/ · E2E$/);
    });

    for (const width of [360, 820, 1366]) {
      test(`${width}px에서 가로로 넘치지 않음`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(await resolvePath(page, target.path));
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}

test("Tab 첫 번째는 본문 바로가기", async ({ page }) => {
  for (const path of ["/", "/owner/", "/picking/", "/admin/"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "본문 바로가기" })).toBeFocused();
  }
});

test("키보드만으로 피킹을 마칠 수 있다", async ({ page }) => {
  await page.goto("/picking/");
  const start = page.getByRole("button", { name: /피킹 시작/ }).first();
  await start.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "한끼 합정점" })).toBeVisible();
  const fillAll = page.getByRole("button", { name: /다 담음/, pressed: false });
  while ((await fillAll.count()) > 0) {
    await fillAll.first().focus();
    await page.keyboard.press("Space");
  }
  await page.getByRole("button", { name: "피킹 완료" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main").getByRole("status")).toContainText("피킹을 마쳤습니다");
});

test("점주 앱 버튼은 키보드로 누를 수 있다(react-native-web)", async ({ page }) => {
  await page.goto("/owner/");
  const plus = page.getByRole("button", { name: "김치찌개 1개 늘리기" });
  await plus.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "김치찌개 판매 예정 개수" })).toHaveValue("41");
  await page.getByRole("tab", { name: "재고" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Stock" })).toBeVisible();
});

test("보안 헤더(CSP) 아래에서 오류 없이 그려진다", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/", "/owner/", "/picking/", "/admin/"]) {
    const response = await page.goto(path);
    expect(response?.headers()["content-security-policy"]).toContain("script-src 'self'");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});
