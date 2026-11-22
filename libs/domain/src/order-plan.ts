import { allocateFefo, isUsableOn, type Allocation } from "./expiry";
import { calculateRequirements } from "./recipe";
import type { Ingredient, IsoDate, Menu, OrderLine, SalesPlanEntry, StockLot } from "./schema";

export interface PlanOrderInput {
  plan: readonly SalesPlanEntry[];
  menus: readonly Menu[];
  ingredients: readonly Ingredient[];
  /** 매장 재고 */
  stock: readonly StockLot[];
  /** 식자재를 쓸 영업일(보통 내일) */
  serviceDate: IsoDate;
  /** 필요량에 더하는 안전 재고 비율(0.1 = 10%) */
  safetyRate?: number;
}

export interface PlanLine {
  ingredient: Ingredient;
  /** 레시피로 계산한 필요량 */
  required: number;
  /** 안전 재고를 더한 목표량 */
  target: number;
  /** 영업일에도 유통기한이 남은 재고 */
  usable: number;
  /** 영업일 전에 만료되어 쓸 수 없는 재고 */
  expiringBeforeService: number;
  /** 먼저 쓸 재고(FEFO) */
  useFirst: Allocation[];
  shortage: number;
  packs: number;
  orderAmount: number;
  cost: number;
}

export interface OrderPlan {
  lines: PlanLine[];
  totalCost: number;
  totalPacks: number;
}

export const DEFAULT_SAFETY_RATE = 0.1;

/**
 * 판매 예정 → 필요량 → 쓸 수 있는 재고(유통기한 반영) → 부족분 → 발주 팩 수.
 * 팩 단위로만 살 수 있으므로 부족분을 팩 크기로 올림.
 */
export function planOrder(input: PlanOrderInput): OrderPlan {
  const safetyRate = input.safetyRate ?? DEFAULT_SAFETY_RATE;
  if (!(safetyRate >= 0 && safetyRate <= 1)) {
    throw new RangeError(`안전 재고 비율은 0~1 사이여야 합니다: ${safetyRate}`);
  }
  const requirements = calculateRequirements(input.plan, input.menus);
  const lines: PlanLine[] = [];

  for (const ingredient of input.ingredients) {
    const required = requirements.get(ingredient.id) ?? 0;
    if (required === 0) continue;

    const lots = input.stock.filter((lot) => lot.ingredientId === ingredient.id && lot.amount > 0);
    const usableLots = lots.filter((lot) => isUsableOn(lot.expiresOn, input.serviceDate));
    const usable = usableLots.reduce((sum, lot) => sum + lot.amount, 0);
    const expiringBeforeService = lots
      .filter((lot) => !isUsableOn(lot.expiresOn, input.serviceDate))
      .reduce((sum, lot) => sum + lot.amount, 0);

    const target = Math.ceil(required * (1 + safetyRate));
    const shortage = Math.max(0, target - usable);
    const packs = Math.ceil(shortage / ingredient.packSize);

    lines.push({
      ingredient,
      required,
      target,
      usable,
      expiringBeforeService,
      useFirst: allocateFefo(usableLots, required, (lot) => lot.amount).allocations,
      shortage,
      packs,
      orderAmount: packs * ingredient.packSize,
      cost: packs * ingredient.packPrice,
    });
  }

  return {
    lines,
    totalCost: lines.reduce((sum, line) => sum + line.cost, 0),
    totalPacks: lines.reduce((sum, line) => sum + line.packs, 0),
  };
}

/** 발주할 팩이 있는 줄만 발주서 줄로 바꿈 */
export function toOrderLines(plan: OrderPlan): OrderLine[] {
  return plan.lines
    .filter((line) => line.packs > 0)
    .map((line) => ({
      ingredientId: line.ingredient.id,
      packs: line.packs,
      packPrice: line.ingredient.packPrice,
    }));
}
