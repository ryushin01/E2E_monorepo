import { defineConfig } from "vitest/config";

import { coverage } from "../../vitest.coverage.ts";

export default defineConfig({
  test: {
    // 커버리지 기준선(도입 때 잰 값, vitest.coverage.ts)
    coverage: coverage({ statements: 8, branches: 5, functions: 13, lines: 6 }),
  },
});
