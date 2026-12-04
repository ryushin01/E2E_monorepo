import { createBuilder, createSchema, json, string, table } from "@rocicorp/zero";
import type { Order, Settlement } from "@eversync/domain";

/**
 * 주문 생애주기 전체(접수 → 피킹 → 출고 → 납품 → 정산)와 정산서를 동기화합니다. 주문 한 건의 전체(라인·피킹·이력)는 payload(jsonb)에 두고,
 * 목록·필터에 쓰는 값만 열로 뽑아 둡니다. DB 정의는 `docker/zero/init.sql`과 같아야 합니다.
 */
const orders = table("orders")
  .columns({
    id: string(),
    storeId: string().from("store_id"),
    status: string(),
    serviceDate: string().from("service_date"),
    createdAt: string().from("created_at"),
    payload: json<Order>(),
  })
  .primaryKey("id");

/** 정산서. 입금 확인(paidAt)은 주문에서 계산할 수 없어 같은 방식으로 payload에 통째로 둡니다 */
const settlements = table("settlements")
  .columns({
    id: string(),
    storeId: string().from("store_id"),
    issuedAt: string().from("issued_at"),
    payload: json<Settlement>(),
  })
  .primaryKey("id");

export const schema = createSchema({ tables: [orders, settlements] });
export const zql = createBuilder(schema);

export type Schema = typeof schema;

declare module "@rocicorp/zero" {
  interface DefaultTypes {
    schema: Schema;
  }
}
