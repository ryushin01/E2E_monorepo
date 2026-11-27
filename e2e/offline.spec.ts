import { expect, type Page, test } from "@playwright/test";

import { expectNoAxeViolations, PAGES, resolvePath } from "./helpers";

/**
 * 오프라인 검사: 사이트 출처(localhost) 밖 요청을 모두 끊어도 모든 화면 축과 주요 상태(발주·피킹·유통기한 재고·정산)가
 * 내용과 함께 뜨는지 봅니다. 서버·외부 API가 없고 글꼴·아이콘·로고를 번들에 담으므로 막힌 요청이 0건이어야 합니다.
 */
const requests = new WeakMap<Page, { external: string[]; failed: string[] }>();

test.beforeEach(async ({ context, page, baseURL }) => {
  // 사이트 출처(기본 localhost, 배포본을 볼 때는 그 출처) 밖은 모두 끊음
  const origin = new URL(baseURL ?? "http://localhost").origin;
  const isSite = (url: string) => url.startsWith(`${origin}/`) || url.startsWith("data:");
  await context.route(
    (url) => !isSite(url.href),
    (route) => route.abort("internetdisconnected"),
  );
  const external: string[] = [];
  const failed: string[] = [];
  page.on("request", (request) => {
    if (!isSite(request.url())) external.push(request.url());
  });
  page.on("requestfailed", (request) => failed.push(request.url()));
  requests.set(page, { external, failed });
});

/** 내용·글꼴·이미지·아이콘이 모두 그려졌고 외부 요청·실패한 요청이 없으며 axe 위반이 없음 */
async function expectRenderedOffline(page: Page) {
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  const text = await page.getByRole("main").innerText();
  expect(text.trim().length).toBeGreaterThan(40);
  // 번들에 든 글꼴이 실제로 쓰임
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('600 32px "Barlow Condensed"'))).toBe(true);
  // 로고 등 모든 이미지가 실제로 디코딩됨
  await expect
    .poll(() =>
      page.evaluate(
        () => [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).length,
      ),
    )
    .toBe(0);
  expect(await page.locator("img").count()).toBeGreaterThan(0);
  // Lucide 아이콘(코드로 그린 SVG)이 그려짐
  expect(await page.locator("svg").count()).toBeGreaterThan(0);
  const seen = requests.get(page);
  expect(seen?.external).toEqual([]);
  expect(seen?.failed).toEqual([]);
  await expectNoAxeViolations(page);
}

for (const target of PAGES) {
  test(`${target.name}: 네트워크 없이 내용이 뜨고 외부 요청이 없음`, async ({ page }) => {
    await page.goto(await resolvePath(page, target.path));
    await expectRenderedOffline(page);
  });
}

test("어드민 발주: 상태별 목록이 모두 뜸", async ({ page }) => {
  for (const status of [
    "submitted",
    "picking",
    "picked",
    "shipped",
    "delivered",
    "settled",
    "cancelled",
  ]) {
    await page.goto(`admin/orders?status=${status}`);
    await expect(page.getByRole("heading", { level: 1, name: "발주" })).toBeVisible();
    await expect(
      page.getByRole("table").or(page.getByRole("main").getByRole("status")).first(),
    ).toBeVisible();
    await expectRenderedOffline(page);
  }
});

test("발주 → 피킹 → 출고 → 검수 → 정산: 상태마다 네트워크 없이 뜸", async ({ page }) => {
  // 발주
  await page.goto("owner/");
  await page.getByRole("textbox", { name: "김치찌개 판매 예정 개수" }).fill("60");
  await page.getByRole("button", { name: "발주 넣기" }).click();
  const placed = page.getByText(/발주 (PO-\d{4}-\d{3})를 넣었습니다/);
  await expect(placed).toBeVisible();
  const orderId = /PO-\d{4}-\d{3}/.exec((await placed.textContent()) ?? "")?.[0] ?? "";
  expect(orderId).not.toBe("");
  await expectRenderedOffline(page);

  // 피킹 중
  await page.goto("picking/");
  await page.getByRole("button", { name: `피킹 시작 · ${orderId}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: "한끼 성수점" })).toBeVisible();
  await expectRenderedOffline(page);

  // 피킹 완료 → 출고
  const fillAll = page.getByRole("button", { name: /다 담음/, pressed: false });
  while ((await fillAll.count()) > 0) await fillAll.first().click();
  await page.getByRole("button", { name: "피킹 완료" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("피킹을 마쳤습니다");
  await expectRenderedOffline(page);
  await page.getByRole("button", { name: "출고 처리" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("출고했습니다");
  await expectRenderedOffline(page);

  // 점주 납품 검수 → 재고
  await page.goto("owner/orders");
  await page.getByRole("button", { name: `${orderId} 납품 받기(검수)` }).click();
  await expect(page.getByText(`${orderId} 납품을 받았습니다`)).toBeVisible();
  await expectRenderedOffline(page);
  await page.goto("owner/stock");
  await expect(page.getByRole("heading", { level: 1, name: "Stock" })).toBeVisible();
  await expectRenderedOffline(page);

  // 유통사 정산서 발행 → 입금
  await page.goto("admin/settlements");
  const card = page.getByRole("article", { name: "한끼 성수점" });
  await card.getByRole("button", { name: /정산서 발행/ }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("정산서를 발행했습니다");
  await expectRenderedOffline(page);
  await page
    .getByRole("button", { name: /입금 확인/ })
    .first()
    .click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("입금을 확인했습니다");
  await expectRenderedOffline(page);

  await page.goto(`admin/order?id=${orderId}`);
  await expect(page.getByRole("main").getByText("정산 완료").first()).toBeVisible();
  await expectRenderedOffline(page);
});

test("유통기한 재고: 폐기·입고 오류·입고가 네트워크 없이 뜸", async ({ page }) => {
  await page.goto("owner/stock");
  const discard = page.getByRole("button", { name: /폐기$/ }).first();
  await discard.click();
  await expect(page.getByText(/묶음을 폐기했습니다/)).toBeVisible();
  await expectRenderedOffline(page);

  await page.goto("admin/inventory");
  await page.getByRole("button", { name: "입고", exact: true }).click();
  const ingredient = page.getByRole("combobox", { name: "식자재" });
  await expect(ingredient).toHaveAttribute("aria-invalid", "true");
  await expect(ingredient).toBeFocused();
  await expectRenderedOffline(page);

  await ingredient.selectOption({ index: 1 });
  await page.getByRole("textbox", { name: "수량(팩)" }).fill("3");
  await page.getByRole("textbox", { name: /위치/ }).fill("C-01-1");
  await page.getByRole("button", { name: "입고", exact: true }).click();
  await expect(page.getByRole("form", { name: "입고 등록" }).getByRole("status")).not.toBeEmpty();
  await expectRenderedOffline(page);
});
