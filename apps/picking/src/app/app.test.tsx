import { createAppStore, createDemoState, createMemoryStorage } from "@eversync/data";
import { AppStoreProvider } from "@eversync/data/react";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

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

describe("피킹 태블릿", () => {
  it("접수된 발주로 피킹을 시작해 모두 담고 출고한다", async () => {
    const { store, user } = setup();
    const submitted = await screen.findByRole("region", { name: /접수된 발주/ });
    await user.click(within(submitted).getByRole("button", { name: /피킹 시작/ }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "한끼 합정점" }),
    ).toBeInTheDocument();
    const complete = screen.getByRole("button", { name: "피킹 완료" });
    await user.click(complete);
    expect(within(screen.getByRole("main")).getByRole("alert")).toHaveTextContent(
      "아직 담지 않은 줄",
    );

    for (const button of screen.getAllByRole("button", { name: /다 담음/ }))
      await user.click(button);
    expect(screen.getByRole("progressbar", { name: "담은 팩 비율" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    await user.click(screen.getByRole("button", { name: "피킹 완료" }));
    expect(within(screen.getByRole("main")).getByRole("status")).toHaveTextContent(
      "피킹을 마쳤습니다",
    );

    await user.click(screen.getByRole("button", { name: "출고 처리" }));
    expect(within(screen.getByRole("main")).getByRole("status")).toHaveTextContent(
      "한끼 합정점 주문을 출고했습니다",
    );
    expect(store.getState().orders.filter((order) => order.status === "shipped")).toHaveLength(2);
  });

  it("덜 담으면 결품으로 센다", async () => {
    const { user } = setup();
    const picking = await screen.findByRole("region", { name: /피킹 중/ });
    await user.click(within(picking).getByRole("link", { name: /이어서 담기/ }));
    await screen.findByRole("heading", { level: 1, name: "한끼 판교점" });
    const minus = screen.getAllByRole("button", { name: /한 팩 덜 담기/ })[0];
    if (!minus) throw new Error("버튼 없음");
    await user.click(minus);
    // 창고에 두부가 모자라 결품 1팩 + 방금 덜 담은 1팩
    expect(screen.getByText("결품").nextElementSibling).toHaveTextContent("2팩");
  });

  it("없는 주문", async () => {
    setup("/order?id=NOPE");
    expect(await screen.findByRole("heading", { name: "주문 없음" })).toBeInTheDocument();
  });
});
