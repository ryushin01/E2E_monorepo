// dist/site를 로컬에서 띄우는 작은 정적 서버(네트워크 없이 동작, E2E·미리보기용).
// /owner/·/picking/·/admin/ 아래 없는 경로는 그 앱의 index.html로 돌려줌(Netlify 리디렉션과 같음).
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/site", import.meta.url));
const port = Number(process.env.PORT ?? 4300);
// netlify.toml과 같은 보안 헤더(E2E에서 CSP 아래에서도 화면이 깨지지 않는지 봄)
const securityHeaders = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json",
};

function resolveFile(pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const file = join(root, safe);
  if (existsSync(file) && statSync(file).isFile()) return file;
  if (existsSync(join(file, "index.html"))) return join(file, "index.html");
  const app = ["owner", "picking", "admin"].find(
    (name) => safe.startsWith(`/${name}/`) || safe === `/${name}`,
  );
  if (app) return join(root, app, "index.html");
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (["/owner", "/picking", "/admin"].includes(url.pathname)) {
    res.writeHead(301, { Location: `${url.pathname}/` }).end();
    return;
  }
  const file = resolveFile(url.pathname);
  if (!file) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("찾을 수 없습니다");
    return;
  }
  res.writeHead(200, {
    ...securityHeaders,
    "Content-Type": types[extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
