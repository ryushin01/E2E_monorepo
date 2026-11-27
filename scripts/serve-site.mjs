// dist/site를 GitHub Pages처럼 띄우는 작은 정적 서버(네트워크 없이 동작, E2E·미리보기용).
// - 사이트는 하위 경로(기본 /E2E_monorepo/) 아래에 있음
// - 폴더 주소에 /가 없으면 301로 붙이고, 폴더면 index.html
// - 없는 파일은 404.html을 상태 404로(SPA 대체 없음, Pages와 같음)
// - 응답 헤더로 보안 정책을 주지 않음(Pages와 같음, CSP는 HTML <meta>에 있음)
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

// SITE_DIR로 다른 빌드(예: Zero 연결 모드 확인용 dist/site-zero)를 띄울 수 있음
const root = fileURLToPath(new URL(`../${process.env.SITE_DIR ?? "dist/site"}`, import.meta.url));
const port = Number(process.env.PORT ?? 4300);
const rawBase = process.env.VITE_SITE_BASE ?? "/E2E_monorepo/";
const base = `/${rawBase.replace(/^\/+|\/+$/g, "")}/`.replace("//", "/");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".xml": "application/xml; charset=utf-8",
};

function send(res, status, file) {
  res.writeHead(status, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const notFound = () => send(res, 404, join(root, "404.html"));
  if (url.pathname === "/" && base !== "/") {
    res.writeHead(302, { Location: base }).end();
    return;
  }
  if (!`${url.pathname}/`.startsWith(base)) return notFound();
  const relative = normalize(decodeURIComponent(url.pathname.slice(base.length - 1))).replace(
    /^(\.\.[/\\])+/,
    "",
  );
  const file = join(root, relative);
  if (!existsSync(file)) return notFound();
  if (statSync(file).isDirectory()) {
    if (!url.pathname.endsWith("/")) {
      res.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
      return;
    }
    const index = join(file, "index.html");
    return existsSync(index) ? send(res, 200, index) : notFound();
  }
  send(res, 200, file);
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
