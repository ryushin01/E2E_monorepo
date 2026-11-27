import assert from "node:assert/strict";
import { test } from "node:test";

import { formatTable } from "./coverage-summary.mjs";

const metric = (covered, total) => ({ covered, total, skipped: 0, pct: 0 });

test("프로젝트별 커버리지와 전체 합계를 표로 만든다", () => {
  const table = formatTable([
    {
      name: "libs/domain",
      summary: {
        statements: metric(9, 10),
        branches: metric(1, 2),
        functions: metric(0, 0),
        lines: metric(3, 4),
      },
    },
    {
      name: "apps/admin",
      summary: {
        statements: metric(1, 10),
        branches: metric(1, 2),
        functions: metric(1, 1),
        lines: metric(1, 4),
      },
    },
  ]);
  assert.match(table, /\| libs\/domain \| 90\.0% \| 50\.0% \| - \| 75\.0% \|/);
  assert.match(
    table,
    /\| \*\*전체\*\* \| \*\*50\.0%\*\* \| \*\*50\.0%\*\* \| \*\*100\.0%\*\* \| \*\*50\.0%\*\* \|/,
  );
});
