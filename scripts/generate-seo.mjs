// 빌드 산출물 생성기: dist/site에 sitemap.xml을 만들고 og-image.png(1200×630)가 있는지 확인합니다.
// 외부 요청 없이 로컬 파일만 씁니다(오프라인 빌드 가능). 하위 경로 사이트라 루트 robots.txt는 둘 수 없으므로
// 만들지 않고, sitemap.xml 주소(https://ryushin01.github.io/E2E_monorepo/sitemap.xml)는 docs/seo.md에 적습니다.
//
// og-image.png는 원본 로고(libs/ui/src/brand/logo-original.jpg)로 만들어 libs/ui/src/brand에 커밋해 둔 파일이며,
// 허브 빌드가 사이트 루트로 내보냅니다. 여기서는 결과가 PNG 1200×630인지만 확인합니다(새 의존성 없음).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** 사이트에 올라가는 주소(사이트 base 기준 경로). 허브와 세 앱 */
export const SITE_PATHS = ["", "owner/", "picking/", "admin/"];

export function normalizeBase(raw = "/E2E_monorepo/") {
  return `/${raw.replace(/^\/+|\/+$/g, "")}/`.replace("//", "/");
}

export function normalizeOrigin(raw = "https://ryushin01.github.io") {
  return raw.replace(/\/+$/, "");
}

/** 빌드 날짜(UTC, YYYY-MM-DD). SOURCE_DATE_EPOCH가 있으면 그 시각 */
export function buildDate(env = process.env) {
  const epoch = env.SOURCE_DATE_EPOCH;
  const time = epoch ? Number(epoch) * 1000 : Date.now();
  return new Date(time).toISOString().slice(0, 10);
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildSitemap({ origin, base, date }) {
  const urls = SITE_PATHS.map(
    (path) =>
      `  <url>\n    <loc>${escapeXml(`${origin}${base}${path}`)}</loc>\n    <lastmod>${date}</lastmod>\n  </url>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** PNG 머리말에서 가로·세로를 읽음 */
export function pngSize(bytes) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(signature))
    throw new Error("PNG 파일이 아닙니다.");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

export function checkOgImage(file) {
  if (!existsSync(file)) throw new Error(`og-image.png가 없습니다: ${file}`);
  const { width, height } = pngSize(readFileSync(file));
  if (width !== 1200 || height !== 630)
    throw new Error(`og-image.png는 1200×630이어야 합니다(현재 ${width}×${height}).`);
}

function main() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const out = `${root}dist/site`;
  if (!existsSync(out)) throw new Error("dist/site가 없습니다. 먼저 사이트를 모으세요.");
  checkOgImage(`${out}/og-image.png`);
  const xml = buildSitemap({
    origin: normalizeOrigin(process.env.VITE_SITE_ORIGIN),
    base: normalizeBase(process.env.VITE_SITE_BASE),
    date: buildDate(),
  });
  writeFileSync(`${out}/sitemap.xml`, xml);
  console.log(`sitemap.xml과 og-image.png 확인 완료: ${out}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
