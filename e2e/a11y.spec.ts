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
  for (const path of ["", "owner/", "picking/", "admin/"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "본문 바로가기" })).toBeFocused();
  }
});

test("키보드만으로 피킹을 마칠 수 있다", async ({ page }) => {
  await page.goto("picking/");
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
  await page.goto("owner/");
  const plus = page.getByRole("button", { name: "김치찌개 1개 늘리기" });
  await plus.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "김치찌개 판매 예정 개수" })).toHaveValue("41");
  await page.getByRole("tab", { name: "재고" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Stock" })).toBeVisible();
});

test("점주 재고: 폐기해서 본문에 버튼이 없어져도 본문을 키보드로 스크롤할 수 있다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("owner/stock");
  const discard = page.getByRole("button", { name: /폐기$/ });
  while ((await discard.count()) > 0) await discard.first().click();
  await expect(page.getByText(/묶음을 폐기했습니다/)).toBeVisible();
  await expectNoAxeViolations(page);
  const main = page.getByRole("main");
  await main.focus();
  await expect(main).toBeFocused();
});

test("CSP(<meta>) 아래에서 오류 없이 그려진다", async ({ page }) => {
  // GitHub Pages는 응답 헤더를 정할 수 없어 빌드한 HTML의 <meta http-equiv>로 CSP를 줌
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["", "owner/", "picking/", "admin/"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const csp = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute("content");
    expect(csp).toContain("script-src 'self'");
  }
  expect(errors).toEqual([]);
});

test.describe("GitHub Pages처럼 새로 고쳐도 열림", () => {
  for (const target of PAGES) {
    test(`${target.name}: 바로 열면 200`, async ({ page }) => {
      const path = await resolvePath(page, target.path);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    });
  }

  test("끝에 /가 붙은 주소(Pages가 붙임)도 같은 화면", async ({ page }) => {
    const response = await page.goto("owner/stock/");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Stock" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "재고" })).toHaveAttribute("aria-selected", "true");
    await page.goto("admin/inventory/");
    await expect(page.getByRole("heading", { level: 1, name: "창고 재고" })).toBeVisible();
  });

  test("없는 주소는 404 안내와 첫 화면 링크", async ({ page }) => {
    const response = await page.goto("nowhere");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();
    await page.getByRole("link", { name: "첫 화면으로" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/End to\s*End/i);
  });
});

test.describe("로고·파비콘·OG", () => {
  for (const file of ["favicon.ico", "icon-512.png", "apple-touch-icon.png", "og-image.png"]) {
    test(`${file}이 사이트 루트에서 200`, async ({ request }) => {
      const response = await request.get(file);
      expect(response.status()).toBe(200);
      expect((await response.body()).length).toBeGreaterThan(1000);
    });
  }

  test("네 앱 모두 파비콘 링크와 절대 주소 OG·트위터 메타가 있다", async ({ page }) => {
    for (const [path, appUrl] of [
      ["", "/E2E_monorepo/"],
      ["owner/", "/E2E_monorepo/owner/"],
      ["picking/", "/E2E_monorepo/picking/"],
      ["admin/", "/E2E_monorepo/admin/"],
    ] as const) {
      await page.goto(path);
      const meta = (selector: string) => page.locator(selector).getAttribute("content");
      await expect(page.locator('link[rel="icon"][href$="favicon.ico"]')).toHaveCount(1);
      await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
      expect(await meta('meta[property="og:image"]')).toBe(
        "https://ryushin01.github.io/E2E_monorepo/og-image.png",
      );
      expect(await meta('meta[property="og:url"]')).toBe(`https://ryushin01.github.io${appUrl}`);
      expect(await meta('meta[property="og:title"]')).toMatch(/ · E2E$/);
      expect(await meta('meta[property="og:description"]')).toBe(
        await meta('meta[name="description"]'),
      );
      expect((await meta('meta[property="og:description"]'))?.length).toBeGreaterThan(10);
      expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    }
  });

  test("로고 이미지가 실제로 그려지고 첫 화면에서는 대체 텍스트가 E2E", async ({ page }) => {
    await page.goto("");
    const logo = page.getByRole("img", { name: "E2E" });
    await expect(logo).toBeVisible();
    await expect
      .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(page.getByRole("link", { name: "Vecteezy", exact: true })).toHaveAttribute(
      "href",
      "https://www.vecteezy.com/",
    );
    for (const path of ["owner/", "picking/", "admin/"]) {
      await page.goto(path);
      const header = page.locator("img").first();
      await expect(header).toHaveAttribute("alt", "");
      await expect
        .poll(() => header.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  });
});
