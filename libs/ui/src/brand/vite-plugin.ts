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

/**
 * 사이트가 놓이는 하위 경로. GitHub Pages(https://ryushin01.github.io/E2E_monorepo/)에 맞춰 기본값을 둠.
 * 다른 곳(예: 도메인 루트)에 올릴 때는 빌드할 때 VITE_SITE_BASE=/ 처럼 바꿈.
 */
export function siteBase(): string {
  const raw = process.env.VITE_SITE_BASE ?? "/E2E_monorepo/";
  const withLead = raw.startsWith("/") ? raw : `/${raw}`;
  return withLead.endsWith("/") ? withLead : `${withLead}/`;
}

/** 앱 하나의 base(허브는 사이트 루트, 나머지는 그 아래 폴더) */
export function appBase(app: "hub" | "owner" | "picking" | "admin"): string {
  return app === "hub" ? siteBase() : `${siteBase()}${app}/`;
}

/** 코드에서 import.meta.env.VITE_SITE_BASE로 읽게 넣음(테스트에서도 같은 값) */
export function siteBaseDefine(): Record<string, string> {
  return { "import.meta.env.VITE_SITE_BASE": JSON.stringify(siteBase()) };
}

/**
 * 콘텐츠 보안 정책. GitHub Pages는 응답 헤더를 정할 수 없어 빌드한 HTML에 <meta>로 넣음.
 * frame-ancestors는 <meta>에서 무시되므로 뺌. 개발 서버(인라인 스크립트를 씀)에는 넣지 않음.
 */
export const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

export function e2eSecurityMeta(): Plugin {
  return {
    name: "e2e-security-meta",
    apply: "build",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: CONTENT_SECURITY_POLICY },
          injectTo: "head-prepend",
        },
        {
          tag: "meta",
          attrs: { name: "referrer", content: "strict-origin-when-cross-origin" },
          injectTo: "head",
        },
      ];
    },
  };
}
