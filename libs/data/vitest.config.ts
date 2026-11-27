import { defineConfig } from "vitest/config";

import { coverage, LOGIC } from "../../vitest.coverage.ts";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // 커버리지 기준선(도입 때 잰 값, vitest.coverage.ts)
    coverage: coverage(
      { statements: 90, branches: 76, functions: 85, lines: 92 },
      { "src/{reducer,store,sync}.ts": LOGIC },
    ),
  },
});
