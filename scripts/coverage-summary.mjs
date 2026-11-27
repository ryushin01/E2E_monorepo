// 프로젝트마다 Vitest가 남긴 coverage/coverage-summary.json을 모아 Markdown 표로 냅니다.
// GitHub Actions에서는 $GITHUB_STEP_SUMMARY에 덧붙이고, 로컬에서는 화면에 찍습니다. 외부 요청 없음.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const PROJECTS = [
  "libs/domain",
  "libs/data",
  "libs/sync-zero",
  "libs/ui",
  "apps/hub",
  "apps/owner",
  "apps/picking",
  "apps/admin",
];
const KEYS = ["statements", "branches", "functions", "lines"];

export function formatTable(rows) {
  const total = Object.fromEntries(
    KEYS.map((key) => [
      key,
      rows.reduce(
        (sum, row) => ({
          covered: sum.covered + row.summary[key].covered,
          total: sum.total + row.summary[key].total,
        }),
        { covered: 0, total: 0 },
      ),
    ]),
  );
  const pct = ({ covered, total }) =>
    total === 0 ? "-" : `${((covered / total) * 100).toFixed(1)}%`;
  const lines = [
    "### 커버리지(Vitest, v8)",
    "",
    "| 프로젝트 | 문장 | 분기 | 함수 | 줄 |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...rows.map(
      (row) => `| ${row.name} | ${KEYS.map((key) => pct(row.summary[key])).join(" | ")} |`,
    ),
    `| **전체** | ${KEYS.map((key) => `**${pct(total[key])}**`).join(" | ")} |`,
  ];
  return `${lines.join("\n")}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = PROJECTS.flatMap((name) => {
    const file = `${root}${name}/coverage/coverage-summary.json`;
    return existsSync(file)
      ? [{ name, summary: JSON.parse(readFileSync(file, "utf8")).total }]
      : [];
  });
  if (rows.length === 0) {
    console.error("coverage-summary.json이 없습니다. 먼저 pnpm test를 실행하세요.");
    process.exit(1);
  }
  const table = formatTable(rows);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
  console.log(table);
}
