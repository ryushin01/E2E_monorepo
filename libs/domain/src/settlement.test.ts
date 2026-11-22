import { describe, expect, it } from "vitest";

import { INGREDIENTS } from "./catalog";
import type { Order } from "./schema";
import { calculateOrderAmount, draftSettlement, groupUnsettledByStore } from "./settlement";

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "PO-1",
    storeId: "seongsu",
    createdAt: "2026-11-21T09:00:00.000Z",
    serviceDate: "2026-11-22",
    status: "delivered",
    lines: [
      { ingredientId: "pork", packs: 2, packPrice: 26_000 },
      { ingredientId: "doenjang", packs: 1, packPrice: 15_000 },
      { ingredientId: "tofu", packs: 1, packPrice: 9_000 },
    ],
    picks: [
      {
        id: "a",
        ingredientId: "pork",
        lotId: "l1",
        location: "C-1",
        expiresOn: "2026-11-25",
        packs: 2,
        pickedPacks: 2,
      },
      {
        id: "b",
        ingredientId: "doenjang",
        lotId: "l2",
        location: "A-1",
        expiresOn: "2027-03-01",
        packs: 1,
        pickedPacks: 1,
      },
      // 두부는 창고 결품
      {
        id: "c",
        ingredientId: "tofu",
        lotId: null,
        location: "",
        expiresOn: null,
        packs: 1,
        pickedPacks: 0,
      },
    ],
    history: [],
    settlementId: null,
    ...overrides,
  };
}

describe("calculateOrderAmount", () => {
  it("발주 금액과 실제 납품 금액을 나누고, 결품은 청구하지 않는다", () => {
    expect(calculateOrderAmount(makeOrder(), INGREDIENTS)).toEqual({
      orderId: "PO-1",
      orderedSupply: 52_000 + 15_000 + 9_000,
      deliveredSupply: 52_000 + 15_000,
      taxableSupply: 15_000,
      exemptSupply: 52_000,
    });
  });

  it("발주 시점 공급가를 쓴다(카탈로그 가격이 바뀌어도 그대로)", () => {
    const order = makeOrder({
      lines: [{ ingredientId: "pork", packs: 2, packPrice: 20_000 }],
      picks: [
        {
          id: "a",
          ingredientId: "pork",
          lotId: "l",
          location: "C",
          expiresOn: "2026-11-25",
          packs: 2,
          pickedPacks: 2,
        },
      ],
    });
    expect(calculateOrderAmount(order, INGREDIENTS).deliveredSupply).toBe(40_000);
  });

  it("발주서에 없는 식자재가 담기면 오류", () => {
    const order = makeOrder({
      picks: [
        {
          id: "x",
          ingredientId: "egg",
          lotId: "l",
          location: "C",
          expiresOn: "2026-12-01",
          packs: 1,
          pickedPacks: 1,
        },
      ],
    });
    expect(() => calculateOrderAmount(order, INGREDIENTS)).toThrow("발주서에 없는");
  });
});

describe("draftSettlement", () => {
  it("과세 공급가에만 부가세 10%(원 미만 버림)를 붙인다", () => {
    const a = makeOrder({ id: "A" });
    const b = makeOrder({
      id: "B",
      lines: [{ ingredientId: "sesame-oil", packs: 1, packPrice: 21_005 }],
      picks: [
        {
          id: "s",
          ingredientId: "sesame-oil",
          lotId: "l",
          location: "A",
          expiresOn: "2027-11-01",
          packs: 1,
          pickedPacks: 1,
        },
      ],
    });
    const draft = draftSettlement("seongsu", [a, b], INGREDIENTS);
    expect(draft).toEqual({
      storeId: "seongsu",
      orderIds: ["A", "B"],
      taxableSupply: 15_000 + 21_005,
      exemptSupply: 52_000,
      vat: Math.floor((15_000 + 21_005) * 0.1),
      total: 15_000 + 21_005 + 52_000 + 3_600,
    });
  });

  it("빈 목록, 다른 매장, 납품 전·정산된 주문은 오류", () => {
    expect(() => draftSettlement("seongsu", [], INGREDIENTS)).toThrow("정산할 주문");
    expect(() =>
      draftSettlement("seongsu", [makeOrder({ storeId: "pangyo" })], INGREDIENTS),
    ).toThrow("다른 매장");
    expect(() =>
      draftSettlement("seongsu", [makeOrder({ status: "shipped" })], INGREDIENTS),
    ).toThrow("납품 완료");
    expect(() =>
      draftSettlement("seongsu", [makeOrder({ status: "settled" })], INGREDIENTS),
    ).toThrow("납품 완료");
  });
});

describe("groupUnsettledByStore", () => {
  it("납품 완료 주문만 매장별로 묶는다", () => {
    const groups = groupUnsettledByStore([
      makeOrder({ id: "1" }),
      makeOrder({ id: "2", storeId: "pangyo" }),
      makeOrder({ id: "3" }),
      makeOrder({ id: "4", status: "settled" }),
    ]);
    expect(groups.get("seongsu")?.map((order) => order.id)).toEqual(["1", "3"]);
    expect(groups.get("pangyo")?.map((order) => order.id)).toEqual(["2"]);
    expect(groups.size).toBe(2);
  });
});
