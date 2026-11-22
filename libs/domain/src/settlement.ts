import type { Ingredient, Order } from "./schema";

export const VAT_RATE = 0.1;

export interface OrderAmount {
  orderId: string;
  /** 발주한 금액(공급가) */
  orderedSupply: number;
  /** 실제로 납품한 금액(공급가). 결품은 청구하지 않음 */
  deliveredSupply: number;
  taxableSupply: number;
  exemptSupply: number;
}

/** 담아 보낸 팩 수 × 발주 시점 공급가. 과세·면세를 나눔 */
export function calculateOrderAmount(
  order: Order,
  ingredients: readonly Ingredient[],
): OrderAmount {
  const taxable = new Map(ingredients.map((item) => [item.id, item.taxable]));
  const priceOf = new Map(order.lines.map((line) => [line.ingredientId, line.packPrice]));
  let taxableSupply = 0;
  let exemptSupply = 0;
  for (const pick of order.picks) {
    const packs = pick.pickedPacks ?? 0;
    if (packs === 0) continue;
    const price = priceOf.get(pick.ingredientId);
    if (price === undefined) throw new Error(`발주서에 없는 식자재입니다: ${pick.ingredientId}`);
    if (taxable.get(pick.ingredientId)) taxableSupply += packs * price;
    else exemptSupply += packs * price;
  }
  return {
    orderId: order.id,
    orderedSupply: order.lines.reduce((sum, line) => sum + line.packs * line.packPrice, 0),
    deliveredSupply: taxableSupply + exemptSupply,
    taxableSupply,
    exemptSupply,
  };
}

export interface SettlementDraft {
  storeId: string;
  orderIds: string[];
  taxableSupply: number;
  exemptSupply: number;
  /** 과세 공급가의 10%, 원 미만 버림 */
  vat: number;
  total: number;
}

/**
 * 한 매장의 납품 완료 주문을 묶어 정산서 초안을 만듦.
 * 다른 매장 주문이나 납품 전·이미 정산한 주문이 섞이면 오류.
 */
export function draftSettlement(
  storeId: string,
  orders: readonly Order[],
  ingredients: readonly Ingredient[],
): SettlementDraft {
  if (orders.length === 0) throw new Error("정산할 주문이 없습니다");
  let taxableSupply = 0;
  let exemptSupply = 0;
  for (const order of orders) {
    if (order.storeId !== storeId) throw new Error(`다른 매장 주문입니다: ${order.id}`);
    if (order.status !== "delivered") throw new Error(`납품 완료 주문만 정산합니다: ${order.id}`);
    const amount = calculateOrderAmount(order, ingredients);
    taxableSupply += amount.taxableSupply;
    exemptSupply += amount.exemptSupply;
  }
  const vat = Math.floor(taxableSupply * VAT_RATE);
  return {
    storeId,
    orderIds: orders.map((order) => order.id),
    taxableSupply,
    exemptSupply,
    vat,
    total: taxableSupply + exemptSupply + vat,
  };
}

/** 정산 대기 주문을 매장별로 묶음 */
export function groupUnsettledByStore(orders: readonly Order[]): Map<string, Order[]> {
  const groups = new Map<string, Order[]>();
  for (const order of orders) {
    if (order.status !== "delivered") continue;
    groups.set(order.storeId, [...(groups.get(order.storeId) ?? []), order]);
  }
  return groups;
}
