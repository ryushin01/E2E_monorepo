import { expect, test } from "@playwright/test";

/** 핵심 흐름: 점주 발주 → 창고 피킹·출고 → 점주 납품 검수 → 유통사 정산·입금. 한 브라우저 저장소를 함께 씀 */
test("발주에서 정산까지 세 화면 축을 잇는다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "점주로 둘러보기" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Order" })).toBeVisible();

  const kimchi = page.getByRole("textbox", { name: "김치찌개 판매 예정 개수" });
  await kimchi.fill("60");
  await expect(kimchi).toHaveValue("60");
  await page.getByRole("button", { name: "발주 넣기" }).click();
  const placed = page.getByText(/발주 (PO-\d{4}-\d{3})를 넣었습니다/);
  await expect(placed).toBeVisible();
  const orderId = /PO-\d{4}-\d{3}/.exec((await placed.textContent()) ?? "")?.[0];
  expect(orderId).toBeTruthy();

  // 창고: 새 발주로 피킹 시작 → 모두 담고 → 완료 → 출고
  await page.goto("/picking/");
  await page.getByRole("button", { name: `피킹 시작 · ${orderId}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: "한끼 성수점" })).toBeVisible();
  const fillAll = page.getByRole("button", { name: /다 담음/, pressed: false });
  while ((await fillAll.count()) > 0) await fillAll.first().click();
  await page.getByRole("button", { name: "피킹 완료" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("피킹을 마쳤습니다");
  await page.getByRole("button", { name: "출고 처리" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("출고했습니다");

  // 점주: 검수해서 받기 → 재고에 들어감
  await page.goto("/owner/orders");
  await page.getByRole("button", { name: `${orderId} 납품 받기(검수)` }).click();
  await expect(page.getByText(`${orderId} 납품을 받았습니다`)).toBeVisible();

  // 유통사: 성수점 정산서 발행 → 입금 확인
  await page.goto("/admin/settlements");
  const card = page.getByRole("article", { name: "한끼 성수점" });
  await expect(card.getByRole("link", { name: orderId ?? "" })).toBeVisible();
  await card.getByRole("button", { name: /정산서 발행/ }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "한끼 성수점 정산서를 발행했습니다",
  );
  await page
    .getByRole("button", { name: /입금 확인/ })
    .first()
    .click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("입금을 확인했습니다");

  await page.goto(`/admin/orders/${orderId}`);
  await expect(page.getByRole("main").getByText("정산 완료").first()).toBeVisible();
});

test("다른 탭에서 바꾼 데이터가 바로 반영된다", async ({ context }) => {
  const admin = await context.newPage();
  await admin.goto("/admin/");
  await expect(admin.getByRole("region", { name: /발주 접수 1/ })).toBeVisible();
  const owner = await context.newPage();
  await owner.goto("/owner/");
  await owner.getByRole("button", { name: "발주 넣기" }).click();
  await expect(admin.getByRole("region", { name: /발주 접수 2/ })).toBeVisible();
});

test("데이터 초기화로 처음 상태로 돌아간다", async ({ page }) => {
  await page.goto("/picking/");
  await page
    .getByRole("button", { name: /피킹 시작/ })
    .first()
    .click();
  await page.goto("/picking/");
  await expect(page.getByRole("region", { name: /접수된 발주 0/ })).toBeVisible();
  await page.getByRole("button", { name: "데이터 초기화" }).click();
  await page.getByRole("button", { name: "되돌리기" }).click();
  await expect(page.getByRole("region", { name: /접수된 발주 1/ })).toBeVisible();
});
