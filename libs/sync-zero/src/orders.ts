import { type Order, orderSchema, type Settlement, settlementSchema } from "@eversync/domain";

/** Zero 행(payload)에서 주문을 꺼냄. 모양이 어긋난 행은 건너뜀(외부 입력 검증) */
export function rowsToOrders(rows: readonly { payload: unknown }[]): Order[] {
  const orders: Order[] = [];
  for (const row of rows) {
    const parsed = orderSchema.safeParse(row.payload);
    if (parsed.success) orders.push(parsed.data);
  }
  return orders;
}

/** Zero 행(payload)에서 정산서를 꺼냄(어긋난 행은 건너뜀) */
export function rowsToSettlements(rows: readonly { payload: unknown }[]): Settlement[] {
  const result: Settlement[] = [];
  for (const row of rows) {
    const parsed = settlementSchema.safeParse(row.payload);
    if (parsed.success) result.push(parsed.data);
  }
  return result;
}

/** 새로 만들었거나 바뀐 항목만 골라냄(id 기준, 내용 비교) */
export function changedById<T extends { id: string }>(
  before: readonly T[],
  after: readonly T[],
): T[] {
  const previous = new Map(before.map((item) => [item.id, JSON.stringify(item)]));
  return after.filter((item) => previous.get(item.id) !== JSON.stringify(item));
}
