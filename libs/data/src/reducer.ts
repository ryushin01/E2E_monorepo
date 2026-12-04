import {
  createPickList,
  deductWarehouse,
  draftSettlement,
  type IsoDate,
  type Order,
  type OrderEvent,
  type OrderLine,
  receiveIntoStock,
  recordPick,
  type SalesPlanEntry,
  summarizePicking,
  transition,
} from "@eversync/domain";

import type { AppState } from "./state";

export type Action =
  | { type: "savePlan"; storeId: string; entries: SalesPlanEntry[] }
  | { type: "placeOrder"; storeId: string; serviceDate: IsoDate; lines: OrderLine[] }
  | { type: "cancelOrder"; orderId: string }
  | { type: "startPicking"; orderId: string }
  | { type: "recordPick"; orderId: string; pickId: string; pickedPacks: number }
  | { type: "completePicking"; orderId: string }
  | { type: "ship"; orderId: string }
  | { type: "receive"; orderId: string }
  | { type: "issueSettlement"; storeId: string; orderIds: string[] }
  | { type: "markPaid"; settlementId: string }
  | {
      type: "receiveWarehouseLot";
      ingredientId: string;
      packs: number;
      expiresOn: IsoDate;
      location: string;
    }
  | { type: "discardStock"; storeId: string; lotId: string }
  | { type: "replace"; state: AppState };

export interface ReduceContext {
  /** ISO 날짜·시각 */
  now: string;
  today: IsoDate;
}

/** 업무 규칙에 어긋나는 요청. 화면에 그대로 보여 줄 한국어 메시지 */
export class DomainError extends Error {
  override name = "DomainError";
}

function findOrder(state: AppState, orderId: string): Order {
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) throw new DomainError(`주문을 찾을 수 없습니다: ${orderId}`);
  return order;
}

function move(order: Order, event: OrderEvent, now: string): Order {
  const result = transition(order.status, event);
  if (!result.ok) throw new DomainError(result.reason);
  return {
    ...order,
    status: result.status,
    history: [...order.history, { status: result.status, at: now }],
  };
}

function replaceOrder(state: AppState, next: Order): AppState {
  return { ...state, orders: state.orders.map((order) => (order.id === next.id ? next : order)) };
}

function nextId(state: AppState, prefix: string, today: IsoDate): [string, number] {
  const seq = state.seq + 1;
  return [`${prefix}-${today.slice(5).replace("-", "")}-${String(seq).padStart(3, "0")}`, seq];
}

/** 순수 리듀서: 같은 상태·액션·시각이면 늘 같은 결과 */
export function reduce(state: AppState, action: Action, context: ReduceContext): AppState {
  const { now, today } = context;
  switch (action.type) {
    case "savePlan":
      return { ...state, salesPlans: { ...state.salesPlans, [action.storeId]: action.entries } };

    case "placeOrder": {
      if (!state.stores.some((store) => store.id === action.storeId)) {
        throw new DomainError("등록되지 않은 매장입니다");
      }
      if (action.lines.length === 0) throw new DomainError("발주할 식자재가 없습니다");
      if (action.serviceDate < today) throw new DomainError("지난 날짜로는 발주할 수 없습니다");
      const [id, seq] = nextId(state, "PO", today);
      const order: Order = {
        id,
        storeId: action.storeId,
        createdAt: now,
        serviceDate: action.serviceDate,
        status: "submitted",
        lines: action.lines,
        picks: [],
        history: [{ status: "submitted", at: now }],
        settlementId: null,
      };
      return { ...state, seq, orders: [order, ...state.orders] };
    }

    case "cancelOrder":
      return replaceOrder(state, move(findOrder(state, action.orderId), "cancel", now));

    case "startPicking": {
      const order = move(findOrder(state, action.orderId), "startPicking", now);
      return replaceOrder(state, {
        ...order,
        picks: createPickList(order, state.warehouse, { today }),
      });
    }

    case "recordPick": {
      const order = findOrder(state, action.orderId);
      if (order.status !== "picking") throw new DomainError("피킹 중인 주문만 기록합니다");
      try {
        return replaceOrder(state, {
          ...order,
          picks: recordPick(order.picks, action.pickId, action.pickedPacks),
        });
      } catch (error) {
        throw new DomainError(error instanceof Error ? error.message : String(error));
      }
    }

    case "completePicking": {
      const current = findOrder(state, action.orderId);
      if (!summarizePicking(current.picks).complete) {
        throw new DomainError("아직 담지 않은 줄이 있습니다");
      }
      const order = move(current, "completePicking", now);
      return {
        ...replaceOrder(state, order),
        warehouse: deductWarehouse(state.warehouse, order.picks),
      };
    }

    case "ship":
      return replaceOrder(state, move(findOrder(state, action.orderId), "ship", now));

    case "receive": {
      const order = move(findOrder(state, action.orderId), "deliver", now);
      const received = receiveIntoStock(order, state.ingredients, today);
      const stock = state.storeStock[order.storeId] ?? [];
      return {
        ...replaceOrder(state, order),
        storeStock: { ...state.storeStock, [order.storeId]: [...stock, ...received] },
      };
    }

    case "issueSettlement": {
      const orders = action.orderIds.map((orderId) => findOrder(state, orderId));
      let draft;
      try {
        draft = draftSettlement(action.storeId, orders, state.ingredients);
      } catch (error) {
        throw new DomainError(error instanceof Error ? error.message : String(error));
      }
      const [id, seq] = nextId(state, "ST", today);
      let next: AppState = {
        ...state,
        seq,
        settlements: [{ id, ...draft, issuedAt: now, paidAt: null }, ...state.settlements],
      };
      for (const order of orders) {
        next = replaceOrder(next, { ...move(order, "settle", now), settlementId: id });
      }
      return next;
    }

    case "markPaid": {
      const settlement = state.settlements.find((item) => item.id === action.settlementId);
      if (!settlement) throw new DomainError("정산서를 찾을 수 없습니다");
      if (settlement.paidAt) throw new DomainError("이미 입금 확인한 정산서입니다");
      return {
        ...state,
        settlements: state.settlements.map((item) =>
          item.id === settlement.id ? { ...item, paidAt: now } : item,
        ),
      };
    }

    case "receiveWarehouseLot": {
      if (!state.ingredients.some((item) => item.id === action.ingredientId)) {
        throw new DomainError("등록되지 않은 식자재입니다");
      }
      if (!Number.isInteger(action.packs) || action.packs <= 0) {
        throw new DomainError("입고 수량은 1팩 이상이어야 합니다");
      }
      if (action.expiresOn < today) throw new DomainError("이미 유통기한이 지난 상품입니다");
      const [id, seq] = nextId(state, "WL", today);
      return {
        ...state,
        seq,
        warehouse: [
          ...state.warehouse,
          {
            id,
            ingredientId: action.ingredientId,
            packs: action.packs,
            expiresOn: action.expiresOn,
            location: action.location,
          },
        ],
      };
    }

    case "discardStock": {
      const stock = state.storeStock[action.storeId] ?? [];
      if (!stock.some((lot) => lot.id === action.lotId))
        throw new DomainError("재고를 찾을 수 없습니다");
      return {
        ...state,
        storeStock: {
          ...state.storeStock,
          [action.storeId]: stock.filter((lot) => lot.id !== action.lotId),
        },
      };
    }

    case "replace":
      return action.state;
  }
}
