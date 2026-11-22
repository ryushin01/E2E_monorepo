import { describe, expect, it } from "vitest";

import { INGREDIENTS, MENUS } from "./catalog";
import { formatAmount, formatKRW, formatPacks } from "./format";
import { planOrder, toOrderLines } from "./order-plan";
import type { StockLot } from "./schema";

const serviceDate = "2026-11-23";

function lot(id: string, ingredientId: string, amount: number, expiresOn: string): StockLot {
  return { id, ingredientId, amount, expiresOn, receivedOn: "2026-11-20" };
}

describe("planOrder", () => {
  it("재고가 없으면 안전 재고 10%를 더해 팩 단위로 올려 발주한다", () => {
    // 김치찌개 40개 → 돼지고기 4,000g, 안전 재고 포함 4,400g → 2kg 팩 3개
    const plan = planOrder({
      plan: [{ menuId: "kimchi-stew", quantity: 40 }],
      menus: MENUS,
      ingredients: INGREDIENTS,
      stock: [],
      serviceDate,
    });
    const pork = plan.lines.find((line) => line.ingredient.id === "pork");
    expect(pork).toMatchObject({
      required: 4000,
      target: 4400,
      usable: 0,
      shortage: 4400,
      packs: 3,
    });
    expect(pork?.orderAmount).toBe(6000);
    expect(pork?.cost).toBe(3 * 26_000);
  });

  it("영업일까지 유통기한이 남은 재고만 빼고, 그 전에 만료되는 재고는 따로 알린다", () => {
    const plan = planOrder({
      plan: [{ menuId: "kimchi-stew", quantity: 10 }],
      menus: MENUS,
      ingredients: INGREDIENTS,
      stock: [
        lot("p-old", "pork", 800, "2026-11-22"), // 영업일 전에 만료
        lot("p-ok", "pork", 500, "2026-11-23"), // 영업일 당일까지
      ],
      serviceDate,
    });
    const pork = plan.lines.find((line) => line.ingredient.id === "pork");
    // 필요 1,000g, 목표 1,100g, 쓸 수 있는 재고 500g → 부족 600g → 1팩
    expect(pork).toMatchObject({
      usable: 500,
      expiringBeforeService: 800,
      shortage: 600,
      packs: 1,
    });
    expect(pork?.useFirst).toEqual([{ lotId: "p-ok", amount: 500 }]);
  });

  it("재고가 목표량보다 많으면 발주하지 않는다", () => {
    const plan = planOrder({
      plan: [{ menuId: "rice-bowl", quantity: 100 }],
      menus: MENUS,
      ingredients: INGREDIENTS,
      stock: [lot("r", "rice", 20_000, "2027-06-01")],
      serviceDate,
    });
    expect(plan.lines).toHaveLength(1);
    expect(plan.lines[0]).toMatchObject({ required: 11_000, packs: 0, cost: 0 });
    expect(toOrderLines(plan)).toEqual([]);
  });

  it("먼저 만료되는 재고부터 쓰도록 순서를 알려 준다", () => {
    const plan = planOrder({
      plan: [{ menuId: "rolled-omelet", quantity: 10 }],
      menus: MENUS,
      ingredients: INGREDIENTS,
      stock: [lot("egg-late", "egg", 30, "2026-12-10"), lot("egg-soon", "egg", 12, "2026-11-24")],
      serviceDate,
      safetyRate: 0,
    });
    const egg = plan.lines.find((line) => line.ingredient.id === "egg");
    expect(egg?.useFirst).toEqual([
      { lotId: "egg-soon", amount: 12 },
      { lotId: "egg-late", amount: 18 },
    ]);
    expect(egg?.packs).toBe(0);
  });

  it("다른 식자재 재고와 빈 묶음은 섞지 않는다", () => {
    const plan = planOrder({
      plan: [{ menuId: "kimchi-stew", quantity: 5 }],
      menus: MENUS,
      ingredients: INGREDIENTS,
      stock: [lot("t", "tofu", 0, "2026-12-01"), lot("o", "onion", 9999, "2026-12-01")],
      serviceDate,
      safetyRate: 0,
    });
    expect(plan.lines.find((line) => line.ingredient.id === "tofu")?.usable).toBe(0);
    expect(plan.lines.find((line) => line.ingredient.id === "kimchi")?.usable).toBe(0);
  });

  it("합계와 발주서 줄을 만든다", () => {
    const plan = planOrder({
      plan: [
        { menuId: "kimchi-stew", quantity: 40 },
        { menuId: "jeyuk", quantity: 30 },
        { menuId: "rice-bowl", quantity: 70 },
      ],
      menus: MENUS,
      ingredients: INGREDIENTS,
      stock: [],
      serviceDate,
    });
    const lines = toOrderLines(plan);
    expect(lines.length).toBe(plan.lines.filter((line) => line.packs > 0).length);
    expect(plan.totalCost).toBe(lines.reduce((sum, line) => sum + line.packs * line.packPrice, 0));
    expect(plan.totalPacks).toBe(lines.reduce((sum, line) => sum + line.packs, 0));
    // 카탈로그 순서를 따름
    expect(plan.lines.map((line) => line.ingredient.id)[0]).toBe("kimchi");
  });

  it("안전 재고 비율이 0~1을 벗어나면 오류", () => {
    const input = { plan: [], menus: MENUS, ingredients: INGREDIENTS, stock: [], serviceDate };
    expect(() => planOrder({ ...input, safetyRate: -0.1 })).toThrow(RangeError);
    expect(() => planOrder({ ...input, safetyRate: 1.5 })).toThrow(RangeError);
    expect(() => planOrder({ ...input, safetyRate: Number.NaN })).toThrow(RangeError);
  });
});

describe("표기", () => {
  it("양을 읽기 쉬운 단위로", () => {
    expect(formatAmount(4400, "g")).toBe("4.4kg");
    expect(formatAmount(150, "g")).toBe("150g");
    expect(formatAmount(1800, "ml")).toBe("1.8L");
    expect(formatAmount(45, "ea")).toBe("45개");
  });

  it("원화와 팩", () => {
    expect(formatKRW(1234567)).toBe("1,234,567원");
    expect(formatPacks(3, "2kg 팩")).toBe("3팩(2kg 팩)");
  });
});

describe("formatDateTime", () => {
  it("한국 시각으로 보여 준다", async () => {
    const { formatDateTime } = await import("./format");
    expect(formatDateTime("2026-11-22T00:30:00.000Z")).toMatch(/11\. 22\. 09:30/);
  });
});
