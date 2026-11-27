// 시각 회귀 검사를 Playwright 공식 Docker 이미지(Linux)에서 돌립니다. 기준 이미지가 CI와 같은 환경에서 나오게 하기 위함.
// - 이미 Linux 컨테이너(CI의 container 작업) 안이면 바로 playwright를 부름
// - 그 밖(macOS 등)에서는 docker run으로 같은 이미지를 띄움(로컬 colima 등). 먼저 pnpm build
// 사용: pnpm e2e:visual [--update-snapshots] 그 밖의 인자는 playwright test에 넘김
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const version = JSON.parse(
  readFileSync(`${root}node_modules/@playwright/test/package.json`, "utf8"),
).version;
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const args = ["exec", "playwright", "test", "--project=visual", ...process.argv.slice(2)];
const inContainer = existsSync("/ms-playwright");

const run = (command, commandArgs, env = {}) => {
  const result = spawnSync(command, commandArgs, {
    stdio: "inherit",
    cwd: root,
    env: { ...process.env, ...env },
  });
  process.exit(result.status ?? 1);
};

if (inContainer) run("pnpm", args, { E2E_VISUAL: "1" });
else {
  const port = process.env.E2E_PORT ?? "4300";
  run("docker", [
    "run",
    "--rm",
    "--ipc=host",
    "-v",
    `${root}:/work`,
    "-w",
    "/work",
    "-e",
    "E2E_VISUAL=1",
    "-e",
    `E2E_PORT=${port}`,
    image,
    "npx",
    "playwright",
    ...args.slice(2),
  ]);
}
