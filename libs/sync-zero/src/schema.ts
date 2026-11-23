import { createBuilder, createSchema, json, string, table } from "@rocicorp/zero";
import type { Order } from "@e2e/domain";

/**
 * 1단계: 발주(주문)만 동기화합니다. 주문 한 건의 전체(라인·피킹·이력)는 payload(jsonb)에 두고,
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

export const schema = createSchema({ tables: [orders] });
export const zql = createBuilder(schema);

export type Schema = typeof schema;

declare module "@rocicorp/zero" {
  interface DefaultTypes {
    schema: Schema;
  }
}
