import { defineConfig } from "vitest/config";

import { coverage, LOGIC } from "../../vitest.coverage.ts";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // 커버리지 기준선(도입 때 잰 값, vitest.coverage.ts)
    coverage: coverage(
      { statements: 92, branches: 94, functions: 100, lines: 91 },
      { "src/**/*.ts": LOGIC },
    ),
  },
});
