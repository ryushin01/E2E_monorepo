import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { HtmlTagDescriptor, Plugin } from "vite";

import { colors } from "../tokens.ts";

/** 이 폴더(설정을 읽을 때만 계산: 테스트 환경의 import.meta.url은 file:이 아닐 수 있음) */
function brandDir(): string {
  return fileURLToPath(new URL(".", import.meta.url));
}

/** 사이트 루트(하위 경로)에 그대로 내보내는 브랜드 파일. 모두 이 폴더에서만 만듦 */
export const SITE_ASSETS = {
  "favicon.ico": "image/x-icon",
  "icon-512.png": "image/png",
  "apple-touch-icon.png": "image/png",
  "og-image.png": "image/png",
} as const;

type SiteAsset = keyof typeof SITE_ASSETS;

function isSiteAsset(name: string): name is SiteAsset {
  return Object.hasOwn(SITE_ASSETS, name);
}

/** 공개 사이트의 출처(OG·트위터 카드는 절대 주소가 필요). 기본은 Cloudflare Pages(https://eversync-ryushin01.pages.dev) */
export function siteOrigin(): string {
  return (process.env.VITE_SITE_ORIGIN ?? "https://eversync-ryushin01.pages.dev").replace(
    /\/+$/,
    "",
  );
}

type AppName = "hub" | "owner" | "picking" | "admin";

function textOf(html: string, pattern: RegExp): string {
  return pattern.exec(html)?.[1]?.trim() ?? "";
}

/**
 * 브랜드 플러그인: 파비콘·앱 아이콘 링크와 OG·트위터 카드 메타를 index.html에 넣음.
 * 허브(사이트 루트) 빌드가 파비콘·아이콘·OG 이미지 파일을 내보내고, 다른 앱은 그 주소를 가리킴.
 * 개발 서버에서는 허브가 같은 주소로 파일을 돌려줌.
 */
export function eversyncBrand(app: AppName): Plugin {
  const base = siteBase();
  const origin = siteOrigin();
  return {
    name: "eversync-brand",
    configureServer(server) {
      if (app !== "hub") return;
      server.middlewares.use((req, res, next) => {
        const name = (req.url ?? "").split("?")[0]?.slice(base.length) ?? "";
        if (!(req.url ?? "").startsWith(base) || !isSiteAsset(name)) return next();
        res.setHeader("Content-Type", SITE_ASSETS[name]);
        res.end(readFileSync(`${brandDir()}${name}`));
      });
    },
    generateBundle() {
      if (app !== "hub") return;
      for (const name of Object.keys(SITE_ASSETS)) {
        this.emitFile({
          type: "asset",
          fileName: name,
          source: readFileSync(`${brandDir()}${name}`),
        });
      }
    },
    transformIndexHtml(html) {
      const title = textOf(html, /<title>\s*([^<]*?)\s*<\/title>/);
      // Prettier가 속성을 여러 줄로 나눌 수 있어 공백·줄바꿈을 모두 허용
      const description = textOf(html, /<meta\s+name="description"\s+content="([^"]*)"/);
      const image = `${origin}${base}og-image.png`;
      const imageAlt = "EverSync 로고와 EverSync, 발주에서 정산까지 식당의 하루를 한 줄로";
      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: "meta",
        attrs,
        injectTo: "head",
      });
      const jsonLd: HtmlTagDescriptor[] =
        app === "hub"
          ? [
              {
                tag: "script",
                attrs: { type: "application/ld+json" },
                // 데이터 블록이라 CSP(script-src 'self')에 막히지 않음. </script> 끼어듦 방지로 < 이스케이프
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "WebSite",
                  name: "EverSync",
                  url: `${origin}${appBase(app)}`,
                  description,
                  inLanguage: "ko",
                }).replaceAll("<", "\\u003c"),
                injectTo: "head",
              },
            ]
          : [];
      return [
        {
          tag: "link",
          attrs: { rel: "canonical", href: `${origin}${appBase(app)}` },
          injectTo: "head",
        },
        ...jsonLd,
        {
          tag: "link",
          attrs: { rel: "icon", href: `${base}favicon.ico`, sizes: "48x48" },
          injectTo: "head",
        },
        {
          tag: "link",
          attrs: { rel: "icon", type: "image/png", href: `${base}icon-512.png`, sizes: "512x512" },
          injectTo: "head",
        },
        {
          tag: "link",
          attrs: { rel: "apple-touch-icon", href: `${base}apple-touch-icon.png` },
          injectTo: "head",
        },
        meta({ name: "theme-color", content: colors.bg }),
        meta({ property: "og:type", content: "website" }),
        meta({ property: "og:site_name", content: "EverSync" }),
        meta({ property: "og:locale", content: "ko_KR" }),
        meta({ property: "og:title", content: title }),
        meta({ property: "og:description", content: description }),
        meta({ property: "og:url", content: `${origin}${appBase(app)}` }),
        meta({ property: "og:image", content: image }),
        meta({ property: "og:image:width", content: "1200" }),
        meta({ property: "og:image:height", content: "630" }),
        meta({ property: "og:image:alt", content: imageAlt }),
        meta({ name: "twitter:card", content: "summary_large_image" }),
        meta({ name: "twitter:title", content: title }),
        meta({ name: "twitter:description", content: description }),
        meta({ name: "twitter:image", content: image }),
        meta({ name: "twitter:image:alt", content: imageAlt }),
      ];
    },
  };
}

/**
 * 사이트가 놓이는 하위 경로. Cloudflare Pages(https://eversync-ryushin01.pages.dev/, 도메인 루트)에 맞춰 기본값을 둠.
 * 다른 곳(예: 도메인 루트)에 올릴 때는 빌드할 때 VITE_SITE_BASE=/ 처럼 바꿈.
 */
export function siteBase(): string {
  const raw = process.env.VITE_SITE_BASE ?? "/";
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
 * 콘텐츠 보안 정책. 빌드한 HTML에 <meta>로도 넣음(Cloudflare Pages는 _headers로 응답 헤더도 줌).
 * frame-ancestors는 <meta>에서 무시되므로 뺌. 개발 서버(인라인 스크립트를 씀)에는 넣지 않음.
 */
export const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

/**
 * Zero 연결 모드로 빌드할 때만 zero-cache(웹소켓·HTTP) 주소를 connect-src에 더함.
 * 기본 빌드의 정책은 그대로 `'self'`입니다.
 */
function contentSecurityPolicy(): string {
  if (process.env["VITE_SYNC"] !== "zero") return CONTENT_SECURITY_POLICY;
  const server = new URL(process.env["VITE_ZERO_SERVER"] ?? "http://localhost:4848");
  const ws = server.protocol === "https:" ? "wss:" : "ws:";
  return CONTENT_SECURITY_POLICY.replace(
    "connect-src 'self'",
    `connect-src 'self' ${server.origin} ${ws}//${server.host}`,
  );
}

export function eversyncSecurityMeta(): Plugin {
  return {
    name: "eversync-security-meta",
    apply: "build",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: contentSecurityPolicy() },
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
