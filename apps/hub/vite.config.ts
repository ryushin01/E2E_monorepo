import {
  appBase,
  eversyncBrand,
  eversyncSecurityMeta,
  siteBase,
  siteBaseDefine,
} from "@eversync/ui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

import { coverage } from "../../vitest.coverage.ts";

export default defineConfig({
  base: appBase("hub"),
  plugins: [
    react({ jsxImportSource: "@emotion/react" }),
    eversyncBrand("hub"),
    eversyncSecurityMeta(),
  ],
  define: siteBaseDefine(),
  server: {
    port: 4200,
    strictPort: true,
    // 개발 중에도 세 앱을 같은 출처(localhost:4200)에서 열어 브라우저 저장소를 함께 쓰게 함
    proxy: {
      [`${siteBase()}owner`]: { target: "http://localhost:4201", ws: true },
      [`${siteBase()}picking`]: { target: "http://localhost:4202", ws: true },
      [`${siteBase()}admin`]: { target: "http://localhost:4203", ws: true },
    },
  },
  preview: { port: 4200, strictPort: true },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/shared/lib/test-setup.ts"],
    // 커버리지 기준선(도입 때 잰 값, vitest.coverage.ts)
    coverage: coverage({ statements: 81, branches: 25, functions: 90, lines: 82 }),
  },
});
