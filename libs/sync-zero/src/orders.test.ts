import { createDemoState } from "@e2e/data";
import { describe, expect, it } from "vitest";

import { changedOrders, rowsToOrders } from "./orders";

const orders = createDemoState("2026-11-23").orders;

describe("주문 행 변환", () => {
  it("payload가 주문 모양이면 꺼내고, 어긋난 행은 건너뛴다", () => {
    const first = orders[0];
    expect(first).toBeDefined();
    expect(rowsToOrders([{ payload: first }, { payload: { id: "x" } }])).toEqual([first]);
  });

  it("바뀐 주문과 새 주문만 골라낸다", () => {
    const [a, b] = orders;
    if (!a || !b) throw new Error("시드 주문이 모자랍니다");
    const changed = { ...a, status: "cancelled" as const };
    expect(changedOrders([a, b], [changed, b])).toEqual([changed]);
    expect(changedOrders([a], [a, b])).toEqual([b]);
    expect(changedOrders([a, b], [a, b])).toEqual([]);
  });
});
