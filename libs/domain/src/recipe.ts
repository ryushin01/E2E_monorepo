import type { Menu, SalesPlanEntry } from "./schema";

/**
 * 메뉴별 판매 예정 개수와 레시피로 식자재별 필요량(기준 단위)을 계산.
 * 결과는 소수점을 올림한 정수. 레시피에 없는 메뉴는 오류.
 */
export function calculateRequirements(
  plan: readonly SalesPlanEntry[],
  menus: readonly Menu[],
): Map<string, number> {
  const menuById = new Map(menus.map((menu) => [menu.id, menu]));
  const totals = new Map<string, number>();
  for (const entry of plan) {
    if (!Number.isInteger(entry.quantity) || entry.quantity < 0) {
      throw new RangeError(`판매 예정 개수가 올바르지 않습니다: ${entry.quantity}`);
    }
    if (entry.quantity === 0) continue;
    const menu = menuById.get(entry.menuId);
    if (!menu) throw new Error(`레시피가 없는 메뉴입니다: ${entry.menuId}`);
    for (const line of menu.recipe) {
      totals.set(
        line.ingredientId,
        (totals.get(line.ingredientId) ?? 0) + line.amount * entry.quantity,
      );
    }
  }
  // 부동소수 오차(0.1 + 0.2 등)를 정리한 뒤 올림
  return new Map([...totals].map(([id, amount]) => [id, Math.ceil(Number(amount.toFixed(6)))]));
}

/** 판매 예정 총 개수 */
export function totalPlannedServings(plan: readonly SalesPlanEntry[]): number {
  return plan.reduce((sum, entry) => sum + entry.quantity, 0);
}
