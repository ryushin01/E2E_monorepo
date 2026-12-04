import {
  type AppState,
  type ClosableStore,
  DomainError,
  reduce,
  type AppStore,
  type Action,
  type DispatchResult,
} from "@eversync/data";
import { localToday, type Order, type Settlement } from "@eversync/domain";
import { Zero } from "@rocicorp/zero";

import { mutators } from "./mutators";
import { changedById, rowsToOrders, rowsToSettlements } from "./orders";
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
 * - 정산서도 Zero가 원천입니다. 창고·매장 재고·판매 예정은 이 브라우저(기본 저장소)에 그대로 둡니다.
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
  const settlementView = zero.materialize(queries.settlements.all());

  // 첫 동기화가 끝날 때까지 기다림(서버가 없으면 여기서 끝나지 않고 바깥 3초 제한이 끊음)
  await Promise.all([
    zero.run(queries.orders.all(), { type: "complete" }),
    zero.run(queries.settlements.all(), { type: "complete" }),
  ]);

  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  view.addListener(emit);
  settlementView.addListener(emit);

  let local: AppState = base.getState();
  const ordersNow = () => rowsToOrders(view.data);
  // useSyncExternalStore는 같은 입력이면 같은 객체를 요구하므로 입력이 바뀔 때만 새로 만듦
  // 방금 낸 변경은 Zero가 낙관적으로 반영하기 전에도 바로 읽혀야 함(화면이 dispatch 직후 getState를 읽음)
  const pending = new Map<string, Order>();
  const pendingSettlements = new Map<string, Settlement>();
  /** 동기화된 값과 같아진 대기 항목은 지우고, 나머지를 덮어 합침 */
  const overlay = <T extends { id: string }>(synced: T[], waiting: Map<string, T>): T[] => {
    for (const item of synced) {
      const mine = waiting.get(item.id);
      if (mine && JSON.stringify(mine) === JSON.stringify(item)) waiting.delete(item.id);
    }
    const merged = new Map(synced.map((item) => [item.id, item]));
    for (const [id, item] of waiting) merged.set(id, item);
    return [...merged.values()];
  };
  let cache: {
    rows: unknown;
    settlementRows: unknown;
    local: AppState;
    pending: number;
    state: AppState;
  } | null = null;
  const compose = (): AppState => {
    const pendingSize = pending.size + pendingSettlements.size;
    if (
      cache &&
      cache.rows === view.data &&
      cache.settlementRows === settlementView.data &&
      cache.local === local &&
      cache.pending === pendingSize
    )
      return cache.state;
    const orders = overlay(ordersNow(), pending).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    const settlements = overlay(rowsToSettlements(settlementView.data), pendingSettlements).sort(
      (a, b) => b.issuedAt.localeCompare(a.issuedAt),
    );
    // 번호 발급용 일련번호: 동기화된 주문·정산 수(동시에 발급하면 겹칠 수 있음, docs/sync-zero.md)
    const state = { ...local, orders, settlements, seq: orders.length + settlements.length };
    cache = {
      rows: view.data,
      settlementRows: settlementView.data,
      local,
      pending: pending.size + pendingSettlements.size,
      state,
    };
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
      for (const settlement of changedById(before.settlements, next.settlements)) {
        pendingSettlements.set(settlement.id, settlement);
        void zero.mutate(mutators.settlements.put(settlement));
      }
      for (const order of changedById(before.orders, next.orders)) {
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
      settlementView.destroy();
      void zero.close();
    },
  };
}
