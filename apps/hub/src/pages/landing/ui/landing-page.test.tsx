import { createAppStore, createDemoState, createMemoryStorage } from "@e2e/data";
import { AppStoreProvider } from "@e2e/data/react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { LandingPage } from "./landing-page";

describe("첫 화면", () => {
  it("세 화면 축으로 들어가는 둘러보기 링크와 지금 데이터를 보여 준다", async () => {
    const store = createAppStore({
      storage: createMemoryStorage(),
      storageKey: "t",
      createInitial: createDemoState,
    });
    const user = userEvent.setup();
    render(
      <AppStoreProvider store={store}>
        <LandingPage />
      </AppStoreProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("End toEnd");
    const nav = screen.getByRole("navigation", { name: "화면 축 둘러보기" });
    expect(within(nav).getByRole("link", { name: "점주로 둘러보기" })).toHaveAttribute(
      "href",
      "/E2E_monorepo/owner/",
    );
    expect(within(nav).getByRole("link", { name: "피커로 둘러보기" })).toHaveAttribute(
      "href",
      "/E2E_monorepo/picking/",
    );
    expect(within(nav).getByRole("link", { name: "유통사로 둘러보기" })).toHaveAttribute(
      "href",
      "/E2E_monorepo/admin/",
    );
    expect(document.title).toBe("발주에서 정산까지 · 첫 화면 · E2E");

    const orderId = store.getState().orders.find((order) => order.status === "submitted")?.id ?? "";
    store.dispatch({ type: "cancelOrder", orderId });
    await user.click(screen.getByRole("button", { name: "데이터 초기화" }));
    expect(screen.getByRole("status")).toHaveTextContent("처음 상태로 되돌렸습니다");
    expect(store.getState().orders.find((order) => order.id === orderId)?.status).toBe("submitted");
  });
});
