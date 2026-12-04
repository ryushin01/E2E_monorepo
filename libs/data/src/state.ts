import {
  INGREDIENTS,
  ingredientSchema,
  MENUS,
  menuSchema,
  orderSchema,
  salesPlanEntrySchema,
  settlementSchema,
  stockLotSchema,
  STORES,
  storeSchema,
  warehouseLotSchema,
} from "@eversync/domain";
import { z } from "zod";

export const STATE_VERSION = 1;

/** 브라우저 저장소에 두는 전체 상태. 읽을 때마다 이 스키마로 검증 */
export const appStateSchema = z.object({
  version: z.literal(STATE_VERSION),
  ingredients: z.array(ingredientSchema),
  menus: z.array(menuSchema),
  stores: z.array(storeSchema),
  /** 매장 id → 매장 재고 */
  storeStock: z.record(z.string(), z.array(stockLotSchema)),
  /** 유통사 창고 재고 */
  warehouse: z.array(warehouseLotSchema),
  orders: z.array(orderSchema),
  settlements: z.array(settlementSchema),
  /** 매장 id → 입력 중인 판매 예정 */
  salesPlans: z.record(z.string(), z.array(salesPlanEntrySchema)),
  /** 번호 발급용 일련번호 */
  seq: z.number().int().nonnegative(),
});

export type AppState = z.infer<typeof appStateSchema>;

/** 카탈로그만 있고 재고·주문이 없는 상태(데모 모드가 꺼졌을 때의 시작점) */
export function createEmptyState(): AppState {
  return {
    version: STATE_VERSION,
    ingredients: [...INGREDIENTS],
    menus: [...MENUS],
    stores: [...STORES],
    storeStock: Object.fromEntries(STORES.map((store) => [store.id, []])),
    warehouse: [],
    orders: [],
    settlements: [],
    salesPlans: {},
    seq: 0,
  };
}
