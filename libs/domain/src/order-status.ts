import type { OrderStatus } from "./schema";

export type OrderEvent =
  "startPicking" | "completePicking" | "ship" | "deliver" | "settle" | "cancel";

const TRANSITIONS: Record<OrderEvent, { from: OrderStatus; to: OrderStatus }> = {
  startPicking: { from: "submitted", to: "picking" },
  completePicking: { from: "picking", to: "picked" },
  ship: { from: "picked", to: "shipped" },
  deliver: { from: "shipped", to: "delivered" },
  settle: { from: "delivered", to: "settled" },
  cancel: { from: "submitted", to: "cancelled" },
};

export type TransitionResult = { ok: true; status: OrderStatus } | { ok: false; reason: string };

export const STATUS_LABEL: Record<OrderStatus, string> = {
  submitted: "발주 접수",
  picking: "피킹 중",
  picked: "피킹 완료",
  shipped: "출고",
  delivered: "납품 완료",
  settled: "정산 완료",
  cancelled: "취소",
};

/** 화면에 보여 줄 진행 단계 순서(취소 제외) */
export const STATUS_FLOW: readonly OrderStatus[] = [
  "submitted",
  "picking",
  "picked",
  "shipped",
  "delivered",
  "settled",
];

/** 주문 상태 전이. 정해진 순서를 건너뛰거나 되돌릴 수 없음 */
export function transition(status: OrderStatus, event: OrderEvent): TransitionResult {
  const rule = TRANSITIONS[event];
  if (rule.from !== status) {
    return {
      ok: false,
      reason: `${STATUS_LABEL[status]} 상태에서는 할 수 없습니다(필요한 상태: ${STATUS_LABEL[rule.from]})`,
    };
  }
  return { ok: true, status: rule.to };
}

/** 진행 단계 위치(0부터). 취소는 -1 */
export function statusStep(status: OrderStatus): number {
  return STATUS_FLOW.indexOf(status);
}
