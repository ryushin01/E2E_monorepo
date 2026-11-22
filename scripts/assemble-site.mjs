// 앱 네 개의 빌드 결과를 한 사이트(dist/site)로 모읍니다.
// 같은 출처에 두어야 점주·피킹·어드민이 브라우저 저장소를 함께 씁니다.
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = `${root}dist/site`;
const apps = [
  ["hub", ""],
  ["owner", "owner"],
  ["picking", "picking"],
  ["admin", "admin"],
];

rmSync(out, { recursive: true, force: true });
for (const [app, prefix] of apps) {
  const from = `${root}apps/${app}/dist`;
  if (!existsSync(from))
    throw new Error(`${app} 빌드 결과가 없습니다. 먼저 nx run-many -t build를 실행하세요.`);
  cpSync(from, prefix ? `${out}/${prefix}` : out, { recursive: true });
}
console.log(`사이트를 모았습니다: ${out}`);
