import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { HtmlValidate } from "html-validate";

/** 공개 데모의 모든 화면(세 화면 축 + 첫 화면) */
export const PAGES = [
  { name: "첫 화면", path: "", heading: /End to\s*End/i },
  { name: "점주 발주", path: "owner/", heading: "Order" },
  { name: "점주 재고", path: "owner/stock", heading: "Stock" },
  { name: "점주 주문", path: "owner/orders", heading: "Orders" },
  { name: "피킹 대기열", path: "picking/", heading: "Picking" },
  { name: "피킹 목록", path: "picking/order?id=__PICKING__", heading: null },
  { name: "어드민 흐름", path: "admin/", heading: "The flow" },
  { name: "어드민 발주", path: "admin/orders", heading: "발주" },
  { name: "어드민 주문 상세", path: "admin/order?id=__ORDER__", heading: null },
  { name: "어드민 창고", path: "admin/inventory", heading: "창고 재고" },
  { name: "어드민 정산", path: "admin/settlements", heading: "정산" },
] as const;

export async function expectNoAxeViolations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

const validator = new HtmlValidate({
  extends: ["html-validate:recommended"],
  rules: {
    "no-inline-style": "off",
    // Prettier는 <meta />로, Vite는 <meta>로 써서 섞임(둘 다 올바른 HTML)
    "void-style": "off",
    // react-native-web은 Pressable을 role="button"·tabindex가 있는 div로 그림(키보드 동작 포함)
    "prefer-native-element": "off",
    // Emotion·react-native-web이 만든 클래스 이름
    "valid-id": "off",
    "no-redundant-role": "off",
    // outerHTML로 다시 쓴 DOM은 불리언·빈 속성을 늘 disabled=""처럼, 들여쓰기 공백을 그대로 내보냄(원본 HTML은 validate:html로 따로 검사)
    "attribute-boolean-style": "off",
    "attribute-empty-style": "off",
    "no-trailing-whitespace": "off",
  },
});

/** 자바스크립트가 그린 뒤의 실제 DOM을 html-validate로 검사 */
export async function expectValidHtml(page: Page) {
  const html = await page.evaluate(() => `<!DOCTYPE html>\n${document.documentElement.outerHTML}`);
  const report = await validator.validateString(html);
  const messages = report.results.flatMap((result) =>
    result.messages.map((m) => `${m.ruleId}: ${m.message} (${m.selector ?? ""})`),
  );
  expect(messages).toEqual([]);
}

/** 데모 PO 번호는 날짜에 따라 바뀌므로 실제 피킹 중 주문·첫 주문의 주소를 찾음 */
export async function resolvePath(page: Page, path: string): Promise<string> {
  if (path.includes("__ORDER__")) {
    await page.goto("admin/orders");
    const href = await page
      .getByRole("table")
      .getByRole("link", { name: /^PO-/ })
      .first()
      .getAttribute("href");
    return href ?? path;
  }
  if (!path.includes("__PICKING__")) return path;
  await page.goto("picking/");
  const href = await page
    .getByRole("link", { name: /이어서 담기/ })
    .first()
    .getAttribute("href");
  return href ?? path;
}
