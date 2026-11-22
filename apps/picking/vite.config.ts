import { appBase, e2eBrand, e2eSecurityMeta, siteBaseDefine } from "@e2e/ui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: appBase("picking"),
  plugins: [react({ jsxImportSource: "@emotion/react" }), e2eBrand("picking"), e2eSecurityMeta()],
  define: siteBaseDefine(),
  server: { port: 4202, strictPort: true },
  preview: { port: 4202, strictPort: true },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/shared/lib/test-setup.ts"],
  },
});
