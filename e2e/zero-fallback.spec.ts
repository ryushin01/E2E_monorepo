import { expect, test } from "@playwright/test";

import { expectNoAxeViolations } from "./helpers";

/**
 * Zero 연결 모드로 빌드한 사이트(`pnpm build:zero`, zero-cache 주소 localhost:4849)에서
 * zero-cache가 없을 때: 3초 제한 뒤 이 브라우저 저장소(기본 모드)로 돌아가 시드 데이터가 그대로 보이고
 * role="status" 안내가 뜨는지 봅니다. 외부 요청도 모두 끊습니다.
 */
const FALLBACK = "동기화 서버에 닿지 않아 이 브라우저 저장소로 보여 드립니다.";

test.beforeEach(async ({ context }) => {
  await context.route(/^(?!https?:\/\/localhost[:/]).*/, (route) =>
    route.abort("internetdisconnected"),
  );
  // 다른 세션이 같은 포트에 zero-cache를 띄웠더라도 닿지 않게 함
  await context.route(/localhost:4849/, (route) => route.abort("connectionrefused"));
  await context.routeWebSocket(/localhost:4849/, (ws) => ws.close());
});

for (const [path, heading] of [
  ["owner/", "Order"],
  ["picking/", "Picking"],
  ["admin/", "The flow"],
] as const) {
  test(`${path}: zero-cache가 없으면 기본 모드로 돌아가고 안내가 뜬다`, async ({ page }) => {
    await page.goto(path);
    // Zero 모드로 빌드한 사이트가 맞는지(CSP에 zero-cache 주소가 들어감)
    expect(
      await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content"),
    ).toContain("localhost:4849");
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    const status = page.getByRole("status").filter({ hasText: FALLBACK });
    await expect(status).toBeVisible({ timeout: 10_000 });
    // 기본 모드의 시드 데이터로 내용이 그대로 보임
    expect((await page.getByRole("main").innerText()).trim().length).toBeGreaterThan(40);
    await expectNoAxeViolations(page);
  });
}

test("기본 모드로 돌아간 뒤에도 발주를 넣고 피킹 대기열에서 볼 수 있다", async ({ page }) => {
  await page.goto("owner/");
  await expect(page.getByRole("status").filter({ hasText: FALLBACK })).toBeVisible({
    timeout: 10_000,
  });
  await page.getByRole("button", { name: "발주 넣기" }).click();
  const placed = page.getByText(/발주 (PO-\d{4}-\d{3})를 넣었습니다/);
  await expect(placed).toBeVisible();
  const orderId = /PO-\d{4}-\d{3}/.exec((await placed.textContent()) ?? "")?.[0] ?? "";
  await page.goto("picking/");
  await expect(page.getByRole("button", { name: `피킹 시작 · ${orderId}` })).toBeVisible();
});
