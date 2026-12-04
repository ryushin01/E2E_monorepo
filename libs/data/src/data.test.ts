import { addDays, summarizePicking } from "@eversync/domain";
import { describe, expect, it } from "vitest";

import { reduce } from "./reducer";
import { createDemoState } from "./seed";
import { appStateSchema, createEmptyState } from "./state";
import { createAppStore, createMemoryStorage, parseStoredState, storageKeyFor } from "./store";

const today = "2026-11-22";
const context = { now: "2026-11-22T01:00:00.000Z", today };

describe("createDemoState", () => {
  const state = createDemoState(today);

  it("스키마를 통과한다", () => {
    expect(appStateSchema.safeParse(state).success).toBe(true);
  });

  it("주문 단계가 고루 있다", () => {
    const statuses = state.orders.map((order) => order.status).sort();
    expect(statuses).toEqual([
      "delivered",
      "delivered",
      "picking",
      "settled",
      "shipped",
      "submitted",
    ]);
  });

  it("피킹 중 주문은 일부만 담았고 두부가 결품이다", () => {
    const picking = state.orders.find((order) => order.status === "picking");
    expect(picking).toBeDefined();
    const summary = summarizePicking(picking?.picks ?? []);
    expect(summary.doneLines).toBe(2);
    expect(summary.complete).toBe(false);
    expect(picking?.picks.some((pick) => pick.ingredientId === "tofu" && pick.lotId === null)).toBe(
      true,
    );
  });

  it("정산서 하나는 입금까지 확인했다", () => {
    expect(state.settlements).toHaveLength(1);
    expect(state.settlements[0]?.paidAt).not.toBeNull();
  });

  it("오늘이 바뀌어도 같은 모양으로 만든다", () => {
    expect(createDemoState("2027-01-01").orders).toHaveLength(6);
  });
});

describe("reduce", () => {
  it("발주 → 피킹 → 출고 → 납품 → 정산 전 과정", () => {
    let state = { ...createEmptyState(), warehouse: createDemoState(today).warehouse };
    state = reduce(
      state,
      {
        type: "placeOrder",
        storeId: "seongsu",
        serviceDate: addDays(today, 1),
        lines: [{ ingredientId: "pork", packs: 2, packPrice: 26_000 }],
      },
      context,
    );
    const orderId = state.orders[0]?.id ?? "";
    expect(orderId).toBe("PO-1122-001");

    state = reduce(state, { type: "startPicking", orderId }, context);
    const pick = state.orders[0]?.picks[0];
    expect(pick?.packs).toBe(2);
    expect(() => reduce(state, { type: "completePicking", orderId }, context)).toThrow("담지 않은");

    const before = state.warehouse.find((lot) => lot.id === pick?.lotId)?.packs ?? 0;
    state = reduce(
      state,
      { type: "recordPick", orderId, pickId: pick?.id ?? "", pickedPacks: 2 },
      context,
    );
    state = reduce(state, { type: "completePicking", orderId }, context);
    expect(state.warehouse.find((lot) => lot.id === pick?.lotId)?.packs).toBe(before - 2);

    state = reduce(state, { type: "ship", orderId }, context);
    state = reduce(state, { type: "receive", orderId }, context);
    expect(state.storeStock.seongsu?.at(-1)).toMatchObject({ ingredientId: "pork", amount: 4000 });

    state = reduce(
      state,
      { type: "issueSettlement", storeId: "seongsu", orderIds: [orderId] },
      context,
    );
    expect(state.orders[0]).toMatchObject({ status: "settled", settlementId: "ST-1122-002" });
    expect(state.settlements[0]).toMatchObject({
      exemptSupply: 52_000,
      vat: 0,
      total: 52_000,
      paidAt: null,
    });

    state = reduce(state, { type: "markPaid", settlementId: "ST-1122-002" }, context);
    expect(state.settlements[0]?.paidAt).toBe(context.now);
    expect(() => reduce(state, { type: "markPaid", settlementId: "ST-1122-002" }, context)).toThrow(
      "이미",
    );
    expect(state.orders[0]?.history.map((event) => event.status)).toEqual([
      "submitted",
      "picking",
      "picked",
      "shipped",
      "delivered",
      "settled",
    ]);
  });

  it("업무 규칙을 어기면 DomainError", () => {
    const state = createEmptyState();
    const lines = [{ ingredientId: "pork", packs: 1, packPrice: 1 }];
    expect(() =>
      reduce(state, { type: "placeOrder", storeId: "nope", serviceDate: today, lines }, context),
    ).toThrow("등록되지 않은 매장");
    expect(() =>
      reduce(
        state,
        { type: "placeOrder", storeId: "seongsu", serviceDate: today, lines: [] },
        context,
      ),
    ).toThrow("발주할 식자재");
    expect(() =>
      reduce(
        state,
        { type: "placeOrder", storeId: "seongsu", serviceDate: "2026-11-21", lines },
        context,
      ),
    ).toThrow("지난 날짜");
    expect(() => reduce(state, { type: "ship", orderId: "x" }, context)).toThrow(
      "찾을 수 없습니다",
    );
  });

  it("접수된 주문만 취소하고, 이미 출고된 주문은 다시 출고할 수 없다", () => {
    const demo = createDemoState(today);
    const submitted = demo.orders.find((order) => order.status === "submitted");
    const shipped = demo.orders.find((order) => order.status === "shipped");
    const cancelled = reduce(demo, { type: "cancelOrder", orderId: submitted?.id ?? "" }, context);
    expect(cancelled.orders.find((order) => order.id === submitted?.id)?.status).toBe("cancelled");
    expect(() => reduce(demo, { type: "ship", orderId: shipped?.id ?? "" }, context)).toThrow(
      "출고 상태에서는",
    );
  });

  it("창고 입고 검증", () => {
    const state = createEmptyState();
    const base = {
      type: "receiveWarehouseLot" as const,
      ingredientId: "egg",
      packs: 3,
      expiresOn: "2026-12-01",
      location: "C-07-2",
    };
    expect(reduce(state, base, context).warehouse[0]).toMatchObject({
      id: "WL-1122-001",
      packs: 3,
    });
    expect(() => reduce(state, { ...base, packs: 0 }, context)).toThrow("1팩 이상");
    expect(() => reduce(state, { ...base, ingredientId: "x" }, context)).toThrow(
      "등록되지 않은 식자재",
    );
    expect(() => reduce(state, { ...base, expiresOn: "2026-11-01" }, context)).toThrow("유통기한");
  });

  it("매장 재고 폐기와 판매 예정 저장", () => {
    const demo = createDemoState(today);
    const expired = demo.storeStock.seongsu?.find((lot) => lot.expiresOn < today);
    const next = reduce(
      demo,
      { type: "discardStock", storeId: "seongsu", lotId: expired?.id ?? "" },
      context,
    );
    expect(next.storeStock.seongsu?.some((lot) => lot.id === expired?.id)).toBe(false);
    expect(() =>
      reduce(next, { type: "discardStock", storeId: "seongsu", lotId: "nope" }, context),
    ).toThrow();

    const planned = reduce(
      next,
      { type: "savePlan", storeId: "hapjeong", entries: [{ menuId: "jeyuk", quantity: 3 }] },
      context,
    );
    expect(planned.salesPlans.hapjeong).toEqual([{ menuId: "jeyuk", quantity: 3 }]);
  });
});

describe("저장소", () => {
  const clock = () => new Date("2026-11-22T01:00:00.000Z");

  it("처음에는 초기 상태를 만들어 저장하고, 다음에는 저장된 상태를 읽는다", () => {
    const storage = createMemoryStorage();
    const store = createAppStore({
      storage,
      storageKey: "k",
      createInitial: createDemoState,
      clock,
    });
    expect(storage.getItem("k")).not.toBeNull();
    const result = store.dispatch({ type: "savePlan", storeId: "seongsu", entries: [] });
    expect(result).toEqual({ ok: true });

    const again = createAppStore({
      storage,
      storageKey: "k",
      createInitial: createEmptyState,
      clock,
    });
    expect(again.getState().salesPlans.seongsu).toEqual([]);
    expect(again.getState().orders.length).toBe(6);
  });

  it("규칙 위반은 메시지로 돌려주고 상태를 바꾸지 않는다", () => {
    const store = createAppStore({
      storage: createMemoryStorage(),
      storageKey: "k",
      createInitial: createEmptyState,
      clock,
    });
    const before = store.getState();
    expect(store.dispatch({ type: "ship", orderId: "x" })).toEqual({
      ok: false,
      message: "주문을 찾을 수 없습니다: x",
    });
    expect(store.getState()).toBe(before);
  });

  it("구독자에게 알리고 초기화한다", () => {
    const store = createAppStore({
      storage: createMemoryStorage(),
      storageKey: "k",
      createInitial: createDemoState,
      clock,
    });
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    const orderId = store.getState().orders.find((order) => order.status === "submitted")?.id ?? "";
    store.dispatch({ type: "cancelOrder", orderId });
    store.reset();
    unsubscribe();
    store.reset();
    expect(calls).toBe(2);
    expect(store.getState().orders.find((order) => order.id === orderId)?.status).toBe("submitted");
  });

  it("깨진 JSON이나 스키마에 맞지 않는 값은 버린다", () => {
    expect(parseStoredState(null)).toBeNull();
    expect(parseStoredState("{")).toBeNull();
    expect(parseStoredState(JSON.stringify({ version: 99 }))).toBeNull();
    const storage = createMemoryStorage();
    storage.setItem("k", '{"version":1,"orders":"oops"}');
    const store = createAppStore({
      storage,
      storageKey: "k",
      createInitial: createEmptyState,
      clock,
    });
    expect(store.getState().orders).toEqual([]);
  });

  it("데모와 일반 모드의 저장 키가 다르다", () => {
    expect(storageKeyFor(true)).not.toBe(storageKeyFor(false));
  });
});
