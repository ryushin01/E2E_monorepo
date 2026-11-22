import { createAppStore, createDemoState, createMemoryStorage } from "@e2e/data";
import { AppStoreProvider } from "@e2e/data/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { createFaviconSvg, logoShape, parseLogoSvg } from "./brand";
import logoRaw from "./brand/logo.svg?raw";
import { TextField } from "./components/field";
import { Logo } from "./components/logo";
import { Shell } from "./components/shell";

describe("로고", () => {
  it("logo.svg 한 파일에서 모양을 읽고, 원본은 흰색이다", () => {
    expect(logoRaw).toContain('fill="#fff"');
    expect(logoShape).toMatchObject({ viewBox: "0 0 1054.37 718", width: 1054.37, height: 718 });
    expect(logoShape.paths).toHaveLength(1);
  });

  it("viewBox나 path가 없으면 오류", () => {
    expect(() => parseLogoSvg("<svg></svg>")).toThrow("viewBox");
    expect(() => parseLogoSvg('<svg viewBox="0 0 10 10"></svg>')).toThrow("path");
  });

  it("파비콘은 어두운 바탕 위에 흰 로고", () => {
    const svg = createFaviconSvg(logoShape, { background: "#050608", foreground: "#fff" });
    expect(svg).toContain('<rect width="64" height="64" rx="14" fill="#050608"/>');
    expect(svg).toContain('fill="#fff"');
  });

  it("이름을 주면 이미지, 아니면 장식", () => {
    const { rerender } = render(<Logo title="E2E" />);
    expect(screen.getByRole("img", { name: "E2E" })).toBeInTheDocument();
    rerender(<Logo />);
    expect(screen.queryByRole("img")).toBeNull();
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
