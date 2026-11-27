import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

import { coverage } from "../../vitest.coverage.ts";

export default defineConfig({
  plugins: [react({ jsxImportSource: "@emotion/react" })],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test-setup.ts"],
    // 커버리지 기준선(도입 때 잰 값, vitest.coverage.ts)
    coverage: coverage({ statements: 66, branches: 39, functions: 51, lines: 68 }),
  },
});
