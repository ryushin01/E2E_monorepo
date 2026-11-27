// Lighthouse CI가 파일로 남긴 결과(.lighthouseci/reports/manifest.json)에서 앱별 대표 실행(중앙값)의 점수를 표로 냅니다.
// GitHub Actions에서는 $GITHUB_STEP_SUMMARY에 덧붙입니다. 외부 요청 없음.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const manifest = fileURLToPath(new URL("../.lighthouseci/reports/manifest.json", import.meta.url));
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];

if (!existsSync(manifest)) {
  console.error("Lighthouse 결과가 없습니다. 먼저 pnpm check lighthouse를 실행하세요.");
  process.exit(1);
}
const runs = JSON.parse(readFileSync(manifest, "utf8")).filter((run) => run.isRepresentativeRun);
const table = [
  "### Lighthouse(중앙값)",
  "",
  `| 주소 | ${CATEGORIES.join(" | ")} |`,
  `| --- | ${CATEGORIES.map(() => "---:").join(" | ")} |`,
  ...runs.map(
    (run) =>
      `| ${new URL(run.url).pathname} | ${CATEGORIES.map((key) => Math.round((run.summary[key] ?? 0) * 100)).join(" | ")} |`,
  ),
].join("\n");
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`);
console.log(table);
