// CI와 같은 검사를 한 명령으로 돌립니다. CI(.github/workflows/ci.yml)도 이 스크립트를 부릅니다.
//   pnpm check                 모든 단계(static → build → e2e → visual → lighthouse)
//   pnpm check static          단계만 골라서(여러 개 가능). site는 사이트 빌드만(Lighthouse 작업용)
//   pnpm check --all           Nx affected 대신 모든 프로젝트
// Nx 단계(lint:fsd·typecheck·test)는 바뀐 프로젝트만(affected) 돌립니다. 기준은 NX_BASE(없으면 origin/main),
// NX_HEAD(없으면 작업 트리). 시각 회귀는 Linux 컨테이너가 아니면 Docker(Playwright 공식 이미지)로 돌립니다.
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const STAGES = ["static", "site", "build", "e2e", "visual", "lighthouse"];
const argv = process.argv.slice(2);
const all = argv.includes("--all");
const picked = argv.filter((arg) => !arg.startsWith("--"));
const unknown = picked.filter((stage) => !STAGES.includes(stage));
if (unknown.length > 0) {
  console.error(`모르는 단계: ${unknown.join(", ")} (가능: ${STAGES.join(", ")})`);
  process.exit(2);
}
// 아무것도 고르지 않으면 site(build에 포함)를 뺀 모든 단계
const stages =
  picked.length > 0
    ? STAGES.filter((stage) => picked.includes(stage))
    : STAGES.filter((stage) => stage !== "site");

const timings = [];
function run(label, command, args, env = {}) {
  console.log(`\n▶ ${label}: ${command} ${args.join(" ")}`);
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  timings.push({ label, seconds: (Date.now() - started) / 1000 });
  if (result.status !== 0) {
    console.error(`\n✖ ${label} 실패`);
    printTimings();
    process.exit(result.status ?? 1);
  }
}

function printTimings() {
  console.log("\n단계별 시간");
  for (const { label, seconds } of timings)
    console.log(`  ${label.padEnd(28)} ${seconds.toFixed(1)}s`);
}

/** affected 기준. 기준 커밋을 못 찾으면 모든 프로젝트 */
function nxScope() {
  if (all) return ["run-many"];
  const base = process.env.NX_BASE ?? "origin/main";
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", `${base}^{commit}`], { cwd: root });
  } catch {
    console.log(`기준 커밋(${base})이 없어 모든 프로젝트를 검사합니다.`);
    return ["run-many"];
  }
  const head = process.env.NX_HEAD ? [`--head=${process.env.NX_HEAD}`] : [];
  return ["affected", `--base=${base}`, ...head];
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const out = execFileSync(
    process.execPath,
    [
      "-e",
      'import("@playwright/test").then(({ chromium }) => console.log(chromium.executablePath()))',
    ],
    { cwd: root, encoding: "utf8" },
  );
  return out.trim();
}

for (const stage of stages) {
  if (stage === "static") {
    run("ESLint", "pnpm", ["lint"]);
    run("Stylelint", "pnpm", ["lint:css"]);
    run("Prettier", "pnpm", ["format:check"]);
    run("Steiger·타입·Vitest(커버리지)", "pnpm", [
      "exec",
      "nx",
      ...nxScope(),
      "-t",
      "lint:fsd",
      "typecheck",
      "test",
      "--parallel=3",
    ]);
    run("스크립트 테스트", "node", [
      "--test",
      "scripts/seo.test.mjs",
      "scripts/nx-inputs.test.mjs",
      "scripts/coverage-summary.test.mjs",
    ]);
    run("커버리지 표", "node", ["scripts/coverage-summary.mjs"]);
  }
  // site: 사이트 빌드만(Lighthouse 작업용). build: 빌드 + HTML·Zero 모드·크기 검사
  if (stage === "site" && !stages.includes("build")) run("사이트 빌드", "pnpm", ["build"]);
  if (stage === "build") {
    run("사이트 빌드", "pnpm", ["build"]);
    run("HTML 검사", "pnpm", ["validate:html"]);
    run("Zero 모드 빌드", "pnpm", ["build:zero"]);
    run("번들 크기(size-limit)", "pnpm", ["exec", "size-limit"]);
  }
  if (stage === "e2e") run("E2E(흐름·axe·오프라인·Zero)", "pnpm", ["e2e"]);
  if (stage === "visual") run("시각 회귀", "pnpm", ["e2e:visual"]);
  if (stage === "lighthouse") {
    run("Lighthouse CI", "pnpm", ["exec", "lhci", "autorun", "--upload.target=filesystem"], {
      CHROME_PATH: chromePath(),
    });
    run("Lighthouse 표", "node", ["scripts/lighthouse-summary.mjs"]);
  }
}
printTimings();
