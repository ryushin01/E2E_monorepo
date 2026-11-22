import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

/** FSD 구조 검사 (pnpm lint:fsd) */
export default defineConfig([...fsd.configs.recommended]);
