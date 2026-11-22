import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Plugin } from "vite";

import { colors } from "../tokens.ts";
import { createFaviconSvg, parseLogoSvg } from "./shape.ts";

const LOGO_PATH = fileURLToPath(new URL("./logo.svg", import.meta.url));

/** logo.svg로 파비콘을 만들어 index.html에 넣는 Vite 플러그인(파비콘 파일을 따로 두지 않음) */
export function e2eFavicon(): Plugin {
  return {
    name: "e2e-favicon",
    transformIndexHtml() {
      const svg = createFaviconSvg(parseLogoSvg(readFileSync(LOGO_PATH, "utf8")), {
        background: colors.bg,
        foreground: "#fff",
      });
      return [
        {
          tag: "link",
          attrs: {
            rel: "icon",
            type: "image/svg+xml",
            href: `data:image/svg+xml,${encodeURIComponent(svg)}`,
          },
          injectTo: "head",
        },
        { tag: "meta", attrs: { name: "theme-color", content: colors.bg }, injectTo: "head" },
      ];
    },
  };
}
