import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  buildDate,
  buildSitemap,
  checkOgImage,
  normalizeBase,
  normalizeOrigin,
  pngSize,
} from "./generate-seo.mjs";

const root = new URL("../", import.meta.url);
const origin = "https://ryushin01.github.io";
const base = "/E2E_monorepo/";

test("sitemap.xml: 허브와 세 앱 4개 절대 주소, lastmod는 빌드 날짜", () => {
  const xml = buildSitemap({ origin, base, date: "2026-11-23" });
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [
    "https://ryushin01.github.io/E2E_monorepo/",
    "https://ryushin01.github.io/E2E_monorepo/owner/",
    "https://ryushin01.github.io/E2E_monorepo/picking/",
    "https://ryushin01.github.io/E2E_monorepo/admin/",
  ]);
  assert.equal(xml.match(/<lastmod>2026-11-23<\/lastmod>/g)?.length, 4);
  assert.match(
    xml,
    /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/,
  );
  assert.ok(xml.trimEnd().endsWith("</urlset>"));
  // 태그가 짝이 맞는지(정상 XML)
  assert.equal(xml.match(/<url>/g)?.length, xml.match(/<\/url>/g)?.length);
});

test("주소 정규화와 빌드 날짜", () => {
  assert.equal(normalizeBase("E2E_monorepo"), "/E2E_monorepo/");
  assert.equal(normalizeBase("/"), "/");
  assert.equal(normalizeOrigin("https://a.example//"), "https://a.example");
  assert.equal(buildDate({ SOURCE_DATE_EPOCH: "1795392000" }), "2026-11-23");
  assert.match(buildDate({}), /^\d{4}-\d{2}-\d{2}$/);
});

test("og-image.png는 PNG 1200×630", () => {
  const file = new URL("libs/ui/src/brand/og-image.png", root);
  assert.deepEqual(pngSize(readFileSync(file)), { width: 1200, height: 630 });
  checkOgImage(file.pathname);
  assert.throws(() => checkOgImage(new URL("libs/ui/src/brand/icon-512.png", root).pathname));
});

const pages = {
  hub: "apps/hub/index.html",
  owner: "apps/owner/index.html",
  picking: "apps/picking/index.html",
  admin: "apps/admin/index.html",
};

for (const [name, path] of Object.entries(pages)) {
  test(`${name} index.html: 고유한 title·description`, () => {
    const html = readFileSync(new URL(path, root), "utf8");
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /<meta\s+name="description"\s+content="[^"]{20,}"/);
  });
}

test("네 앱의 title·description이 서로 다름", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const path of Object.values(pages)) {
    const html = readFileSync(new URL(path, root), "utf8");
    titles.add(/<title>([^<]+)<\/title>/.exec(html)?.[1]);
    descriptions.add(/name="description"\s+content="([^"]+)"/.exec(html)?.[1]);
  }
  assert.equal(titles.size, 4);
  assert.equal(descriptions.size, 4);
});

test("허브 index.html에 JS 없이 읽히는 <h1>이 정확히 1개", () => {
  const html = readFileSync(new URL(pages.hub, root), "utf8");
  assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
});
