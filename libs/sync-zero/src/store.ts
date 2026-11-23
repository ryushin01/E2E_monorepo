import {
  type AppState,
  type ClosableStore,
  DomainError,
  reduce,
  type AppStore,
  type Action,
  type DispatchResult,
} from "@e2e/data";
import { localToday, type Order } from "@e2e/domain";
import { Zero } from "@rocicorp/zero";

import { mutators } from "./mutators";
import { changedOrders, rowsToOrders } from "./orders";
import { queries } from "./queries";
import { schema } from "./schema";

export interface ZeroStoreOptions {
  /** zero-cache 주소, 예: http://localhost:4848 */
  server: string;
  /** 데모 사용자 id(실제 인증 아님, 2단계에서 역할·매장 권한으로 확장) */
  userID?: string;
}

/**
 * 같은 AppStore 인터페이스를 Zero로 구현한 어댑터.
 * - 주문은 Zero(Postgres)가 원천이고 다른 기기와 실시간으로 맞춰집니다.
 * - 창고·매장 재고·정산 등은 1단계에서는 이 브라우저(기본 저장소)에 그대로 둡니다.
 */
export async function createZeroStore(
  base: AppStore,
  options: ZeroStoreOptions,
): Promise<ClosableStore> {
  const zero = new Zero({
    cacheURL: options.server,
    userID: options.userID ?? "demo",
    schema,
    mutators,
  });
  const view = zero.materialize(queries.orders.all());

  // 첫 동기화가 끝날 때까지 기다림(서버가 없으면 여기서 끝나지 않고 바깥 3초 제한이 끊음)
  await zero.run(queries.orders.all(), { type: "complete" });

  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  view.addListener(emit);

  let local: AppState = base.getState();
  const ordersNow = () => rowsToOrders(view.data);
  // useSyncExternalStore는 같은 입력이면 같은 객체를 요구하므로 입력이 바뀔 때만 새로 만듦
  // 방금 낸 변경은 Zero가 낙관적으로 반영하기 전에도 바로 읽혀야 함(화면이 dispatch 직후 getState를 읽음)
  const pending = new Map<string, Order>();
  let cache: { rows: unknown; local: AppState; pending: number; state: AppState } | null = null;
  const compose = (): AppState => {
    if (
      cache &&
      cache.rows === view.data &&
      cache.local === local &&
      cache.pending === pending.size
    )
      return cache.state;
    const synced = ordersNow();
    for (const order of synced) {
      const waiting = pending.get(order.id);
      if (waiting && JSON.stringify(waiting) === JSON.stringify(order)) pending.delete(order.id);
    }
    const merged = new Map(synced.map((order) => [order.id, order]));
    for (const [id, order] of pending) merged.set(id, order);
    const orders = [...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    // 정산은 이 기기의 시드 주문을 가리키므로 연결 모드에서는 비워 둠(2단계에서 동기화)
    const state = { ...local, orders, settlements: [], seq: orders.length };
    cache = { rows: view.data, local, pending: pending.size, state };
    return state;
  };

  return {
    storageKey: base.storageKey,
    getState: compose,
    dispatch(action: Action): DispatchResult {
      const before = compose();
      const now = new Date();
      let next: AppState;
      try {
        next = reduce(before, action, { now: now.toISOString(), today: localToday(now) });
      } catch (error) {
        if (error instanceof DomainError) return { ok: false, message: error.message };
        throw error;
      }
      local = next;
      for (const order of changedOrders(before.orders, next.orders)) {
        pending.set(order.id, order);
        void zero.mutate(mutators.orders.put(order));
      }
      emit();
      return { ok: true };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    reset() {
      base.reset();
      local = base.getState();
      emit();
    },
    reload() {
      emit();
    },
    close() {
      view.destroy();
      void zero.close();
    },
  };
}
