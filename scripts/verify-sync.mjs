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
  await owner.goto(`${BASE}owner/`);
  await picking.goto(`${BASE}picking/`);
  const status = (page) => page.getByRole("status").filter({ hasText: "Zero 연결 모드" });
  await status(owner).waitFor({ timeout: 10000 });
  await status(picking).waitFor({ timeout: 10000 });
  console.log("두 컨텍스트 모두 Zero 연결 모드로 전환됨");

  await owner.getByRole("textbox", { name: "김치찌개 판매 예정 개수" }).fill("60");
  await owner.getByRole("button", { name: "발주 넣기" }).click();
  const placed = owner.getByText(/발주 (PO-\d{4}-\d{3})를 넣었습니다/);
  await placed.waitFor({ timeout: 10000 });
  const id = /PO-\d{4}-\d{3}/.exec((await placed.textContent()) ?? "")?.[0];
  console.log(`점주 발주: ${id}`);

  // 새로 고침 없이 다른 컨텍스트(피킹 태블릿)에 나타나야 함
  await picking.getByText(id).first().waitFor({ timeout: 10000 });
  console.log(`피킹 태블릿 대기열에 ${id} 표시됨(동기화 확인)`);
  ok = true;
} catch (error) {
  console.error("검증 실패:", error);
} finally {
  await browser.close();
  server.kill();
  sh("pnpm", ["build"]);
}
process.exit(ok ? 0 : 1);
