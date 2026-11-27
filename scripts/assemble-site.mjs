// 앱 네 개의 빌드 결과를 한 사이트(dist/site)로 모읍니다.
// 같은 출처에 두어야 점주·피킹·어드민이 브라우저 저장소를 함께 씁니다.
//
// GitHub Pages는 없는 경로를 앱으로 돌려주는(SPA) 설정이 없으므로, 앱의 화면 경로마다
// index.html 복사본을 만들어 새로 고쳐도 200으로 열리게 합니다. 주문 번호처럼 바뀌는 값은
// 경로가 아니라 ?id=로 받으므로 아래 목록이 모든 화면입니다. 그 밖의 주소는 404.html.
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
// SITE_OUT으로 다른 곳에 모을 수 있음(Zero 연결 모드 확인용 dist/site-zero 등)
const out = `${root}${process.env.SITE_OUT ?? "dist/site"}`;
const rawBase = process.env.VITE_SITE_BASE ?? "/E2E_monorepo/";
const base = `/${rawBase.replace(/^\/+|\/+$/g, "")}/`.replace("//", "/");

/** 앱 → 화면 경로(앱 base 기준) */
const apps = {
  hub: { dir: "", routes: [] },
  owner: { dir: "owner", routes: ["stock", "orders"] },
  picking: { dir: "picking", routes: ["order"] },
  admin: { dir: "admin", routes: ["orders", "order", "inventory", "settlements"] },
};

rmSync(out, { recursive: true, force: true });
for (const [app, { dir, routes }] of Object.entries(apps)) {
  const from = `${root}apps/${app}/dist`;
  if (!existsSync(from))
    throw new Error(`${app} 빌드 결과가 없습니다. 먼저 nx run-many -t build를 실행하세요.`);
  const target = dir ? `${out}/${dir}` : out;
  cpSync(from, target, { recursive: true });
  for (const route of routes) {
    mkdirSync(`${target}/${route}`, { recursive: true });
    copyFileSync(`${target}/index.html`, `${target}/${route}/index.html`);
  }
}

// 없는 주소: 같은 모양의 정적 안내(스크립트 없음, CSP 안에서 동작)
writeFileSync(
  `${out}/404.html`,
  `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>없는 화면 · E2E</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-content: center; gap: 20px; padding: 24px;
        background: #050608; color: #ece6dc; font-family: "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif; text-align: center; }
      h1 { margin: 0; font-size: clamp(48px, 10vw, 96px); letter-spacing: 0.02em; }
      p { margin: 0; color: #aaa59d; }
      a { justify-self: center; padding: 10px 22px; border: 1px solid rgba(236, 230, 220, 0.68); color: #ece6dc; text-decoration: none; }
      a:hover { background: #ece6dc; color: #050608; }
      a:focus-visible { outline: 2px solid #f4e04d; outline-offset: 3px; }
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p>없는 화면입니다. 주소를 다시 확인해 주세요.</p>
      <p><a href="${base}">첫 화면으로</a></p>
    </main>
  </body>
</html>
`,
);
console.log(`사이트를 모았습니다: ${out} (하위 경로 ${base})`);
