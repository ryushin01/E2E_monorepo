import { type Order, orderSchema } from "@e2e/domain";

/** Zero 행(payload)에서 주문을 꺼냄. 모양이 어긋난 행은 건너뜀(외부 입력 검증) */
export function rowsToOrders(rows: readonly { payload: unknown }[]): Order[] {
  const orders: Order[] = [];
  for (const row of rows) {
    const parsed = orderSchema.safeParse(row.payload);
    if (parsed.success) orders.push(parsed.data);
  }
  return orders;
}

/** 리듀서가 바꾼(새로 만들거나 고친) 주문만 골라냄 */
export function changedOrders(before: readonly Order[], after: readonly Order[]): Order[] {
  const previous = new Map(before.map((order) => [order.id, JSON.stringify(order)]));
  return after.filter((order) => previous.get(order.id) !== JSON.stringify(order));
}
