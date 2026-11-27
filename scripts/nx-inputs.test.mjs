// Nx 빌드 캐시가 빌드 결과를 바꾸는 환경 변수를 모두 입력으로 보는지 검사합니다.
// 빠지면 값만 바꿔 다시 빌드할 때(예: VITE_SITE_BASE=/ pnpm build) 캐시된 옛 결과가 그대로 나옵니다.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

/** 앱·라이브러리 소스와 Vite 설정에서 쓰는 VITE_ 변수 이름(테스트 파일 제외) */
function viteEnvNames() {
  const names = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === "dist") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx|mjs)$/.test(name) && !/\.test\./.test(name))
        for (const match of readFileSync(path, "utf8").matchAll(/\bVITE_[A-Z0-9_]+\b/g))
          names.add(match[0]);
    }
  };
  for (const top of ["apps", "libs"]) walk(join(root, top));
  return [...names].sort();
}

test("빌드가 읽는 VITE_ 환경 변수는 모두 Nx build 캐시 입력에 있다", () => {
  const nx = JSON.parse(readFileSync(join(root, "nx.json"), "utf8"));
  const inputs = new Set(
    nx.targetDefaults.build.inputs.flatMap((input) =>
      typeof input === "object" && "env" in input ? [input.env] : [],
    ),
  );
  const names = viteEnvNames();
  assert.ok(names.includes("VITE_SITE_BASE"));
  assert.deepEqual(
    names.filter((name) => !inputs.has(name)),
    [],
  );
});
