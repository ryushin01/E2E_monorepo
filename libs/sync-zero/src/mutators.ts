import { defineMutator, defineMutators } from "@rocicorp/zero";
import { orderSchema, settlementSchema } from "@eversync/domain";

/**
 * 클라이언트에서 먼저 실행(낙관적 반영)하고, 서버(API)가 같은 코드를 Postgres 트랜잭션으로 다시 실행합니다.
 * 입력은 zod로 검증합니다. 주문 한 건을 통째로 저장(upsert)합니다.
 */
export const mutators = defineMutators({
  orders: {
    put: defineMutator(orderSchema, async ({ tx, args: order }) => {
      await tx.mutate.orders.upsert({
        id: order.id,
        storeId: order.storeId,
        status: order.status,
        serviceDate: order.serviceDate,
        createdAt: order.createdAt,
        payload: order,
      });
    }),
  },
  settlements: {
    put: defineMutator(settlementSchema, async ({ tx, args: settlement }) => {
      await tx.mutate.settlements.upsert({
        id: settlement.id,
        storeId: settlement.storeId,
        issuedAt: settlement.issuedAt,
        payload: settlement,
      });
    }),
  },
});
