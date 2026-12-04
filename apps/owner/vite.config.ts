import { appBase, eversyncBrand, eversyncSecurityMeta, siteBaseDefine } from "@eversync/ui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

import { coverage } from "../../vitest.coverage.ts";

/** react-native 코드를 react-native-web으로 바꿔 브라우저에서 돌림(점주 앱 웹 데모) */
const webExtensions = [
  ".web.tsx",
  ".web.ts",
  ".web.mjs",
  ".web.js",
  ".tsx",
  ".ts",
  ".mjs",
  ".js",
  ".jsx",
  ".json",
];

export default defineConfig({
  base: appBase("owner"),
  plugins: [react(), eversyncBrand("owner"), eversyncSecurityMeta()],
  resolve: {
    alias: [{ find: /^react-native$/, replacement: "react-native-web" }],
    extensions: webExtensions,
  },
  define: {
    ...siteBaseDefine(),
    __DEV__: JSON.stringify(process.env.NODE_ENV !== "production"),
  },
  optimizeDeps: {
    rolldownOptions: { resolve: { extensions: webExtensions } },
  },
  server: { port: 4201, strictPort: true },
  preview: { port: 4201, strictPort: true },
  // react-native-web이 커서 경고 기준만 조금 올림(gzip 약 170kB)
  build: { chunkSizeWarningLimit: 600 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/shared/lib/test-setup.ts"],
    // 커버리지 기준선(도입 때 잰 값, vitest.coverage.ts)
    coverage: coverage({ statements: 80, branches: 52, functions: 73, lines: 79 }),
    server: { deps: { inline: ["react-native-web", "react-native-svg", "lucide-react-native"] } },
  },
});
