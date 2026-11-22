import { describe, expect, it } from "vitest";

import { MENUS } from "./catalog";
import { calculateRequirements, totalPlannedServings } from "./recipe";
import type { Menu } from "./schema";

const menus: Menu[] = [
  {
    id: "a",
    name: "가",
    recipe: [
      { ingredientId: "x", amount: 100 },
      { ingredientId: "y", amount: 0.1 },
    ],
  },
  { id: "b", name: "나", recipe: [{ ingredientId: "x", amount: 50 }] },
];

describe("calculateRequirements", () => {
  it("메뉴별 판매 예정 개수 × 1인분 소요량을 식자재별로 더한다", () => {
    const result = calculateRequirements(
      [
        { menuId: "a", quantity: 3 },
        { menuId: "b", quantity: 2 },
      ],
      menus,
    );
    expect(result.get("x")).toBe(400);
  });

  it("부동소수 오차 없이 올림한다(0.1 × 3 = 0.3 → 1)", () => {
    const result = calculateRequirements([{ menuId: "a", quantity: 3 }], menus);
    expect(result.get("y")).toBe(1);
  });

  it("정확히 나누어떨어지는 양은 올리지 않는다(0.1 × 10 = 1)", () => {
    const result = calculateRequirements([{ menuId: "a", quantity: 10 }], menus);
    expect(result.get("y")).toBe(1);
  });

  it("0개인 메뉴는 건너뛰고, 아무것도 팔지 않으면 빈 결과다", () => {
    expect(calculateRequirements([{ menuId: "a", quantity: 0 }], menus).size).toBe(0);
    expect(calculateRequirements([], menus).size).toBe(0);
  });

  it("같은 메뉴가 두 번 있으면 합친다", () => {
    const result = calculateRequirements(
      [
        { menuId: "b", quantity: 1 },
        { menuId: "b", quantity: 1 },
      ],
      menus,
    );
    expect(result.get("x")).toBe(100);
  });

  it("레시피가 없는 메뉴는 오류다", () => {
    expect(() => calculateRequirements([{ menuId: "zzz", quantity: 1 }], menus)).toThrow(
      "레시피가 없는 메뉴",
    );
  });

  it("음수나 소수 개수는 오류다", () => {
    expect(() => calculateRequirements([{ menuId: "a", quantity: -1 }], menus)).toThrow(RangeError);
    expect(() => calculateRequirements([{ menuId: "a", quantity: 1.5 }], menus)).toThrow(
      RangeError,
    );
  });

  it("기본 카탈로그: 김치찌개 40개와 제육볶음 30개의 돼지고기는 9.4kg", () => {
    const result = calculateRequirements(
      [
        { menuId: "kimchi-stew", quantity: 40 },
        { menuId: "jeyuk", quantity: 30 },
      ],
      MENUS,
    );
    expect(result.get("pork")).toBe(40 * 100 + 30 * 180);
    expect(result.get("green-onion")).toBe(40 * 20 + 30 * 20);
  });
});

describe("totalPlannedServings", () => {
  it("판매 예정 개수를 모두 더한다", () => {
    expect(
      totalPlannedServings([
        { menuId: "a", quantity: 3 },
        { menuId: "b", quantity: 4 },
      ]),
    ).toBe(7);
  });
});
