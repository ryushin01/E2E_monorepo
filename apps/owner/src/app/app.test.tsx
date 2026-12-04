import { createAppStore, createDemoState, createMemoryStorage } from "@eversync/data";
import { AppStoreProvider } from "@eversync/data/react";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { parseQuantity } from "../pages/plan";
import { createAppRouter } from "./router";

function setup(path = "/") {
  const store = createAppStore({
    storage: createMemoryStorage(),
    storageKey: "t",
    createInitial: createDemoState,
  });
  const router = createAppRouter({
    basepath: "/",
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <AppStoreProvider store={store}>
      <RouterProvider router={router} />
    </AppStoreProvider>,
  );
  return { store, user: userEvent.setup() };
}

describe("parseQuantity", () => {
  it("숫자만 남기고 범위를 본다", () => {
    expect(parseQuantity("")).toEqual({ value: 0, error: null });
    expect(parseQuantity("4a2")).toEqual({ value: 42, error: null });
    expect(parseQuantity("10000")).toEqual({ value: 9999, error: "9999개 이하로 입력하세요" });
  });
});

describe("점주 앱", () => {
  it("본문(스크롤 영역)은 키보드로 초점을 받아 스크롤할 수 있다", async () => {
    setup("/stock");
    expect(await screen.findByRole("heading", { level: 1, name: "Stock" })).toBeInTheDocument();
    const main = screen.getByRole("main");
    main.focus();
    expect(main).toHaveFocus();
  });

  it("판매 예정 개수로 발주를 계산해 넣는다", async () => {
    const { store, user } = setup();
    expect(await screen.findByRole("heading", { level: 1, name: "Order" })).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "김치찌개 판매 예정 개수" });
    expect(input).toHaveValue("40");

    await user.click(screen.getByRole("button", { name: "김치찌개 1개 늘리기" }));
    expect(input).toHaveValue("41");
    await user.clear(input);
    await user.type(input, "60");
    expect(
      store.getState().salesPlans.seongsu?.find((entry) => entry.menuId === "kimchi-stew")
        ?.quantity,
    ).toBe(60);

    const results = screen.getByRole("list", { name: "식자재별 필요량과 발주" });
    expect(within(results).getByText("돼지 앞다리살")).toBeInTheDocument();

    const before = store.getState().orders.length;
    await user.click(screen.getByRole("button", { name: "발주 넣기" }));
    expect(screen.getByText(/발주 PO-.*를 넣었습니다/)).toHaveAttribute("role", "status");
    expect(store.getState().orders).toHaveLength(before + 1);
    expect(store.getState().orders[0]).toMatchObject({ storeId: "seongsu", status: "submitted" });
  });

  it("모든 판매 예정이 0이면 발주할 수 없다", async () => {
    const { store } = setup();
    store.dispatch({ type: "savePlan", storeId: "seongsu", entries: [] });
    expect(await screen.findByText("판매 예정 개수를 넣어 주세요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "발주 넣기" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("출고된 발주를 검수해 받으면 매장 재고가 된다", async () => {
    const { store, user } = setup("/orders");
    const before = store.getState().storeStock.seongsu?.length ?? 0;
    await user.click(await screen.findByRole("button", { name: /납품 받기/ }));
    expect(screen.getByText(/납품을 받았습니다/)).toBeInTheDocument();
    expect(store.getState().storeStock.seongsu?.length).toBeGreaterThan(before);
  });

  it("유통기한이 지난 재고를 폐기하고 탭으로 이동한다", async () => {
    const { store, user } = setup("/stock");
    await user.click(await screen.findByRole("button", { name: "돼지 앞다리살 폐기" }));
    expect(screen.getByText("돼지 앞다리살 묶음을 폐기했습니다.")).toBeInTheDocument();
    expect(store.getState().storeStock.seongsu?.some((lot) => lot.id === "S-002")).toBe(false);

    await user.click(screen.getByRole("tab", { name: "주문" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Orders" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "주문" })).toHaveAttribute("aria-selected", "true");
  });
});
