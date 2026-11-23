import { expect, test } from "@playwright/test";

const ORIGIN = "https://ryushin01.github.io";
const APPS = [
  ["", "/E2E_monorepo/"],
  ["owner/", "/E2E_monorepo/owner/"],
  ["picking/", "/E2E_monorepo/picking/"],
  ["admin/", "/E2E_monorepo/admin/"],
] as const;

test.describe("SEO 기초", () => {
  test("sitemap.xml: 네 주소가 절대 주소로 있고 XML로 읽힌다", async ({ request, page }) => {
    const response = await request.get("sitemap.xml");
    expect(response.status()).toBe(200);
    const xml = await response.text();
    const parsed = await page.evaluate((text) => {
      const doc = new DOMParser().parseFromString(text, "application/xml");
      return {
        error: doc.querySelector("parsererror") !== null,
        locs: [...doc.querySelectorAll("url > loc")].map((el) => el.textContent),
        lastmods: [...doc.querySelectorAll("url > lastmod")].map((el) => el.textContent),
      };
    }, xml);
    expect(parsed.error).toBe(false);
    expect(parsed.locs).toEqual(APPS.map(([, url]) => `${ORIGIN}${url}`));
    expect(parsed.lastmods).toHaveLength(4);
    for (const date of parsed.lastmods) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("og-image.png가 200", async ({ request }) => {
    const response = await request.get("og-image.png");
    expect(response.status()).toBe(200);
    const body = await response.body();
    expect(body.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  for (const [path, url] of APPS) {
    test(`${url}: title·description·canonical·OG 메타`, async ({ request }) => {
      // JS를 돌리기 전 HTML 그대로(크롤러가 처음 보는 모양)
      const html = await (await request.get(path)).text();
      expect(html).toMatch(/<title>[^<]+ · E2E<\/title>/);
      expect(html).toMatch(/<meta\s+name="description"\s+content="[^"]{20,}"/);
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${url}">`);
      expect(html).toContain(`<meta property="og:url" content="${ORIGIN}${url}">`);
      expect(html).toContain(`content="${ORIGIN}/E2E_monorepo/og-image.png"`);
    });
  }

  test("허브: 처음 HTML에 h1이 1개, 그려진 뒤에도 h1이 1개", async ({ request, page }) => {
    const html = await (await request.get("")).text();
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    await page.goto("");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test("허브: JSON-LD WebSite", async ({ page }) => {
    await page.goto("");
    const text = await page.locator('script[type="application/ld+json"]').textContent();
    const data: unknown = JSON.parse(text ?? "");
    expect(data).toMatchObject({
      "@type": "WebSite",
      name: "E2E",
      url: `${ORIGIN}/E2E_monorepo/`,
      inLanguage: "ko",
      description: expect.stringMatching(/.{10,}/),
    });
  });
});
