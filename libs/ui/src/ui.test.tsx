import { createAppStore, createDemoState, createMemoryStorage } from "@e2e/data";
import { AppStoreProvider } from "@e2e/data/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { logoCredit, logoImage, logoSrcSet, logoWidthFor } from "./brand";
import { e2eBrand } from "./brand/vite-plugin";
import { TextField } from "./components/field";
import { Logo } from "./components/logo";
import { Shell } from "./components/shell";

describe("로고", () => {
  it("brand 폴더의 이미지(여러 크기)를 쓰고 비율을 지킨다", () => {
    expect(logoImage.sources.map((source) => source.width)).toEqual([160, 320, 640]);
    expect(logoSrcSet()).toMatch(/160w, .*320w, .*640w$/);
    expect(logoWidthFor(100)).toBe(Math.round((100 * 1454) / 1157));
  });

  it("옆에 글자가 없으면 대체 텍스트 E2E, 있으면 장식", () => {
    const { rerender } = render(<Logo labelled size={40} />);
    const image = screen.getByRole("img", { name: "E2E" });
    expect(image).toHaveAttribute("height", "40");
    expect(image).toHaveAttribute("srcset", logoSrcSet());
    rerender(<Logo />);
    expect(screen.queryByRole("img", { name: "E2E" })).toBeNull();
  });

  it("출처는 Vecteezy 원본 주소", () => {
    expect(logoCredit.url).toMatch(/^https:\/\/www\.vecteezy\.com\/vector-art\/20560547-/);
  });
});

describe("브랜드 플러그인", () => {
  it("파비콘·아이콘 링크와 OG·트위터 메타를 사이트 절대 주소로 넣는다", async () => {
    const plugin = e2eBrand("picking");
    const hook = plugin.transformIndexHtml;
    const handler = typeof hook === "function" ? hook : hook?.handler;
    if (!handler) throw new Error("transformIndexHtml 없음");
    const html = '<title>피킹 태블릿 · E2E</title><meta name="description" content="설명">';
    const tags = await Reflect.apply(handler, {}, [html, {}]);
    const json = JSON.stringify(tags);
    expect(json).toContain('"href":"/E2E_monorepo/favicon.ico"');
    expect(json).toContain('"content":"https://ryushin01.github.io/E2E_monorepo/og-image.png"');
    expect(json).toContain('"content":"https://ryushin01.github.io/E2E_monorepo/picking/"');
    expect(json).toContain('"content":"피킹 태블릿 · E2E"');
    expect(json).toContain('"content":"summary_large_image"');
    expect(json).toContain(
      '"rel":"canonical","href":"https://ryushin01.github.io/E2E_monorepo/picking/"',
    );
    expect(json).not.toContain("ld+json");
  });

  it("허브에만 JSON-LD WebSite를 넣는다", async () => {
    const hook = e2eBrand("hub").transformIndexHtml;
    const handler = typeof hook === "function" ? hook : hook?.handler;
    if (!handler) throw new Error("transformIndexHtml 없음");
    const html = '<title>첫 화면 · E2E</title><meta name="description" content="설명 <b>">';
    const tags: unknown = await Reflect.apply(handler, {}, [html, {}]);
    const script = Array.isArray(tags)
      ? tags.find((tag) => tag?.tag === "script" && tag.attrs?.type === "application/ld+json")
      : undefined;
    if (!script) throw new Error("JSON-LD 없음");
    expect(script.children).not.toContain("<");
    expect(JSON.parse(script.children)).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "E2E",
      url: "https://ryushin01.github.io/E2E_monorepo/",
      description: "설명 <b>",
      inLanguage: "ko",
    });
  });

  it("Prettier가 여러 줄로 나눈 <meta name=description>에서도 설명을 읽는다", async () => {
    const hook = e2eBrand("hub").transformIndexHtml;
    const handler = typeof hook === "function" ? hook : hook?.handler;
    if (!handler) throw new Error("transformIndexHtml 없음");
    const html =
      '<meta\n      name="description"\n      content="여러 줄 설명"\n    />\n<title>첫 화면 · E2E</title>';
    const json = JSON.stringify(await Reflect.apply(handler, {}, [html, {}]));
    expect(json).toContain('"property":"og:description","content":"여러 줄 설명"');
    expect(json).toContain('"name":"twitter:description","content":"여러 줄 설명"');
  });
});

describe("TextField", () => {
  it("레이블로 찾을 수 있고 오류를 aria로 잇는다", () => {
    render(<TextField label="입고 수량" hint="팩 단위" error="1팩 이상 입력하세요" />);
    const input = screen.getByRole("textbox", { name: "입고 수량" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("팩 단위 1팩 이상 입력하세요");
  });
});

describe("Shell과 데모 안내", () => {
  it("본문 바로가기와 데모 초기화(확인 후)", async () => {
    const user = userEvent.setup();
    const store = createAppStore({
      storage: createMemoryStorage(),
      storageKey: "k",
      createInitial: createDemoState,
    });
    const orderId = store.getState().orders.find((order) => order.status === "submitted")?.id ?? "";
    store.dispatch({ type: "cancelOrder", orderId });

    render(
      <AppStoreProvider store={store}>
        <Shell code="ADMIN" label="유통사 어드민" hubHref="/" demo>
          <p>본문</p>
        </Shell>
      </AppStoreProvider>,
    );
    expect(screen.getByRole("link", { name: "본문 바로가기" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveTextContent("본문");

    await user.click(screen.getByRole("button", { name: "데이터 초기화" }));
    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(store.getState().orders.find((order) => order.id === orderId)?.status).toBe("cancelled");

    await user.click(screen.getByRole("button", { name: "데이터 초기화" }));
    await user.click(screen.getByRole("button", { name: "되돌리기" }));
    expect(screen.getByRole("status")).toHaveTextContent("처음 상태로 되돌렸습니다");
    expect(store.getState().orders.find((order) => order.id === orderId)?.status).toBe("submitted");
  });

  it("데모가 아니면 안내를 보이지 않는다", () => {
    const store = createAppStore({
      storage: createMemoryStorage(),
      storageKey: "k",
      createInitial: createDemoState,
    });
    render(
      <AppStoreProvider store={store}>
        <Shell code="ADMIN" label="유통사 어드민" hubHref="/" demo={false}>
          <p>본문</p>
        </Shell>
      </AppStoreProvider>,
    );
    expect(screen.queryByRole("region", { name: "데모 안내" })).toBeNull();
  });
});
