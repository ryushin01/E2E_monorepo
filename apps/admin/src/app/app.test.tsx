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

describe("유통사 어드민", () => {
  it("흐름 화면에 단계별 발주와 정산 대기 금액이 보인다", async () => {
    setup();
    expect(await screen.findByRole("heading", { level: 1, name: "The flow" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /발주 접수 1/ })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /납품 완료 2/ })).toBeInTheDocument();
    expect(screen.getByText("정산 대기").nextElementSibling?.textContent).toMatch(/원$/);
  });

  it("정산서를 발행하고 입금을 확인한다", async () => {
    const { store, user } = setup("/settlements");
    const card = await screen.findByRole("article", { name: "한끼 합정점" });
    await user.click(within(card).getByRole("button", { name: /정산서 발행/ }));
    expect(within(screen.getByRole("main")).getByRole("status")).toHaveTextContent(
      "한끼 합정점 정산서를 발행했습니다",
    );
    const issued = store.getState().settlements[0];
    expect(issued?.storeId).toBe("hapjeong");
    // 합정점: 김치(면세) 42,000 + 돼지고기(면세) 52,000 + 된장(과세) 15,000 → 부가세 1,500
    expect(issued).toMatchObject({
      exemptSupply: 94_000,
      taxableSupply: 15_000,
      vat: 1_500,
      total: 110_500,
    });

    await user.click(screen.getByRole("button", { name: `입금 확인 · ${issued?.id}` }));
    expect(store.getState().settlements[0]?.paidAt).not.toBeNull();
  });

  it("입고 폼: 오류를 칸에 잇고 첫 오류 칸으로 초점을 옮긴 뒤, 고치면 입고한다", async () => {
    const { store, user } = setup("/inventory");
    await user.click(await screen.findByRole("button", { name: "입고" }));
    const ingredient = screen.getByRole("combobox", { name: "식자재" });
    expect(ingredient).toHaveFocus();
    expect(ingredient).toHaveAccessibleDescription("식자재를 고르세요");
    expect(screen.getByRole("textbox", { name: "수량(팩)" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await user.selectOptions(ingredient, "egg");
    await user.type(screen.getByRole("textbox", { name: "수량(팩)" }), "5");
    await user.type(screen.getByRole("textbox", { name: "위치" }), "c-07-9");
    await user.click(screen.getByRole("button", { name: "입고" }));
    expect(within(screen.getByRole("main")).getByRole("status")).toHaveTextContent(
      "계란 5팩을 C-07-9에 입고했습니다",
    );
    expect(store.getState().warehouse.at(-1)).toMatchObject({
      ingredientId: "egg",
      packs: 5,
      location: "C-07-9",
    });
  });

  it("주소의 잘못된 상태 값은 무시하고 전체를 보여 준다", async () => {
    setup("/orders?status=oops");
    expect(await screen.findByRole("table", { name: "발주 6건" })).toBeInTheDocument();
  });

  it("상태로 거르고, 출고된 발주를 점주 대신 납품 확인한다", async () => {
    const { store, user } = setup("/orders");
    await user.selectOptions(await screen.findByRole("combobox", { name: "상태" }), "shipped");
    const table = await screen.findByRole("table", { name: "발주 1건" });
    await user.click(within(table).getAllByRole("link")[0] ?? table);
    await user.click(await screen.findByRole("button", { name: "납품 확인(점주 대신)" }));
    expect(within(screen.getByRole("main")).getByRole("status")).toHaveTextContent(
      "납품을 확인했습니다",
    );
    expect(store.getState().orders.filter((order) => order.status === "delivered")).toHaveLength(3);
  });
});
