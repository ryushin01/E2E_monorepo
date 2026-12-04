import type { AppState } from "./state";
import type { Ingredient, Order } from "@eversync/domain";

export function storeName(state: AppState, storeId: string): string {
  return state.stores.find((store) => store.id === storeId)?.name ?? storeId;
}

export function ingredientOf(state: AppState, ingredientId: string): Ingredient | undefined {
  return state.ingredients.find((item) => item.id === ingredientId);
}

export function orderPacks(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.packs, 0);
}

/** 영업일이 빠른 순, 같으면 먼저 들어온 순 */
export function byServiceDate(a: Order, b: Order): number {
  if (a.serviceDate !== b.serviceDate) return a.serviceDate < b.serviceDate ? -1 : 1;
  return a.createdAt < b.createdAt ? -1 : 1;
}
