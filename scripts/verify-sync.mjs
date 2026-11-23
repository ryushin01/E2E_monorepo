// Zero 연결 모드 로컬 검증(CI에는 넣지 않음). 먼저 `pnpm sync:up`과 `pnpm sync:api`(다른 터미널)가 떠 있어야 합니다.
// Zero 모드로 사이트를 빌드·서빙하고, 서로 다른 두 브라우저 컨텍스트(점주 앱·피킹 태블릿)로
// "점주가 발주 → 피킹 태블릿 대기열에 나타남"을 확인합니다. 마지막에 `pnpm build`로 기본 모드 빌드를 되돌립니다.
import { execFileSync, spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const PORT = 4310;
const BASE = `http://localhost:${PORT}/E2E_monorepo/`;
const sh = (cmd, args, env = {}) =>
  execFileSync(cmd, args, { stdio: "inherit", env: { ...process.env, ...env } });

async function reachable(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(2000) });
    return true;
  } catch {
    return false;
  }
}
for (const [name, url] of [
  ["zero-cache(pnpm sync:up)", "http://localhost:4848/"],
  ["질의·변경 API(pnpm sync:api)", "http://localhost:4849/"],
]) {
  if (!(await reachable(url))) {
    console.error(`${name}에 닿지 않습니다: ${url}`);
    process.exit(2);
  }
}

sh("pnpm", ["build"], { VITE_SYNC: "zero" });
const server = spawn("node", ["scripts/serve-site.mjs"], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: "ignore",
});
await new Promise((r) => setTimeout(r, 1500));

const browser = await chromium.launch();
let ok = false;
try {
  const opts = { locale: "ko-KR", timezoneId: "Asia/Seoul" };
  const owner = await (await browser.newContext(opts)).newPage();
  const picking = await (await browser.newContext(opts)).newPage();
  const admin = await (await browser.newContext(opts)).newPage();
  await owner.goto(`${BASE}owner/`);
  await picking.goto(`${BASE}picking/`);
  await admin.goto(`${BASE}admin/settlements`);
  const status = (page) => page.getByRole("status").filter({ hasText: "Zero 연결 모드" });
  await status(owner).waitFor({ timeout: 10000 });
  await status(picking).waitFor({ timeout: 10000 });
  await status(admin).waitFor({ timeout: 10000 });
  console.log("두 컨텍스트 모두 Zero 연결 모드로 전환됨");

  await owner.getByRole("textbox", { name: "김치찌개 판매 예정 개수" }).fill("60");
  await owner.getByRole("button", { name: "발주 넣기" }).click();
  const placed = owner.getByText(/발주 (PO-\d{4}-\d{3})를 넣었습니다/);
  await placed.waitFor({ timeout: 10000 });
  const id = /PO-\d{4}-\d{3}/.exec((await placed.textContent()) ?? "")?.[0];
  console.log(`점주 발주: ${id}`);

  // 이후 단계는 모두 새로 고침 없이 다른 컨텍스트에 반영돼야 함
  await picking.getByText(id).first().waitFor({ timeout: 10000 });
  console.log(`피킹 태블릿 대기열에 ${id} 표시됨`);

  const done = (page, text) =>
    page
      .getByRole("main")
      .getByRole("status")
      .filter({ hasText: text })
      .waitFor({ timeout: 10000 });
  await picking.getByRole("button", { name: `피킹 시작 · ${id}` }).click();
  const fillAll = picking.getByRole("button", { name: /다 담음/, pressed: false });
  while ((await fillAll.count()) > 0) await fillAll.first().click();
  await picking.getByRole("button", { name: "피킹 완료" }).click();
  await done(picking, "피킹을 마쳤습니다");
  await picking.getByRole("button", { name: "출고 처리" }).click();
  await done(picking, "출고했습니다");
  console.log("피킹 태블릿: 피킹 시작·담기·완료·출고");

  // 점주 컨텍스트(새로 고침 없음)에서 출고된 주문을 검수해서 받음
  await owner.getByRole("navigation", { name: "점주 메뉴" }).getByText("주문").click();
  await owner.getByRole("button", { name: `${id} 납품 받기(검수)` }).click({ timeout: 10000 });
  await owner.getByText(`${id} 납품을 받았습니다`).waitFor({ timeout: 10000 });
  console.log("점주: 출고가 반영되어 납품 검수 완료");

  // 유통사 어드민(새로 고침 없음): 납품 완료 주문이 정산 대상에 나타나고, 정산서·입금 확인이 이어짐
  const card = admin.getByRole("article", { name: "한끼 성수점" });
  await card.getByRole("link", { name: id }).waitFor({ timeout: 10000 });
  await card.getByRole("button", { name: /정산서 발행/ }).click();
  await done(admin, "한끼 성수점 정산서를 발행했습니다");
  await admin
    .getByRole("button", { name: /입금 확인/ })
    .first()
    .click();
  await done(admin, "입금을 확인했습니다");
  console.log("어드민: 정산 대상 표시·정산서 발행·입금 확인");

  // 정산서가 다른 컨텍스트에서도 보이는지(새 컨텍스트로 열어 Zero에서 읽음)
  const fresh = await (await browser.newContext(opts)).newPage();
  await fresh.goto(`${BASE}admin/settlements`);
  await fresh
    .getByRole("caption")
    .filter({ hasText: /정산서 [1-9]/ })
    .waitFor({ timeout: 10000 });
  console.log("새 컨텍스트에서 정산서 목록이 Zero에서 채워짐");
  ok = true;
} catch (error) {
  console.error("검증 실패:", error);
} finally {
  await browser.close();
  server.kill();
  sh("pnpm", ["build"]);
}
process.exit(ok ? 0 : 1);
