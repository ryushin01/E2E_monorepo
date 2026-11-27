import { describe, expect, it, vi } from "vitest";

import { createDemoState } from "./seed";
import { createAppStore, createMemoryStorage } from "./store";
import { CONNECTED_MESSAGE, createSwitchableStore, FALLBACK_MESSAGE } from "./sync";

const makeBase = () =>
  createAppStore({
    storage: createMemoryStorage(),
    storageKey: "t",
    createInitial: createDemoState,
  });

describe("연결 모드 선택", () => {
  it("기본 모드에서는 안내가 없고 기본 저장소처럼 동작한다", () => {
    const base = makeBase();
    const store = createSwitchableStore(base);
    expect(store.syncInfo()).toEqual({ mode: "local", message: null });
    expect(store.getState()).toBe(base.getState());
  });

  it("서버가 시간 안에 응답하면 어댑터로 바꾸고 구독자에게 알린다", async () => {
    const store = createSwitchableStore(makeBase());
    const listener = vi.fn();
    store.subscribe(listener);
    const adapter = makeBase();
    await store.connect(() => Promise.resolve(adapter), 50);
    expect(store.syncInfo()).toEqual({ mode: "zero", message: CONNECTED_MESSAGE });
    expect(store.getState()).toBe(adapter.getState());
    expect(listener).toHaveBeenCalled();
  });

  it("연결이 거부되면 기본 모드로 남고 안내한다", async () => {
    const base = makeBase();
    const store = createSwitchableStore(base);
    await store.connect(() => Promise.reject(new Error("refused")), 50);
    expect(store.syncInfo()).toEqual({ mode: "local", message: FALLBACK_MESSAGE });
    expect(store.getState()).toBe(base.getState());
  });

  it("시간 안에 닿지 않으면 기본 모드로 되돌리고, 늦게 붙은 연결은 닫는다", async () => {
    const store = createSwitchableStore(makeBase());
    const close = vi.fn();
    const slow = new Promise<ReturnType<typeof makeBase> & { close: () => void }>((resolve) =>
      setTimeout(() => resolve({ ...makeBase(), close }), 30),
    );
    await store.connect(() => slow, 5);
    expect(store.syncInfo().mode).toBe("local");
    await slow;
    await Promise.resolve();
    expect(close).toHaveBeenCalled();
  });
});

describe("연결 모드 껍데기의 저장소 동작", () => {
  it("연결 뒤에는 dispatch·reset·reload·storageKey가 어댑터로 가고, 구독 해제가 된다", async () => {
    const store = createSwitchableStore(makeBase());
    const adapter = createAppStore({
      storage: createMemoryStorage(),
      storageKey: "zero",
      createInitial: createDemoState,
    });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    await store.connect(() => Promise.resolve(adapter), 50);
    expect(store.storageKey).toBe("zero");

    listener.mockClear();
    const submitted = adapter.getState().orders.find((order) => order.status === "submitted");
    expect(store.dispatch({ type: "cancelOrder", orderId: submitted?.id ?? "" })).toEqual({
      ok: true,
    });
    expect(adapter.getState().orders.find((o) => o.id === submitted?.id)?.status).toBe("cancelled");
    expect(listener).toHaveBeenCalled();
    expect(store.dispatch({ type: "ship", orderId: "없는 주문" }).ok).toBe(false);

    unsubscribe();
    listener.mockClear();
    store.reset();
    store.reload();
    expect(listener).not.toHaveBeenCalled();
    expect(store.getState()).toBe(adapter.getState());
  });

  it("연결 안내가 바뀌면 onSyncChange 구독자에게 알리고, 해제하면 더 알리지 않는다", async () => {
    const store = createSwitchableStore(makeBase());
    const onChange = vi.fn();
    const off = store.onSyncChange(onChange);
    await store.connect(() => Promise.reject(new Error("refused")), 50);
    expect(onChange).toHaveBeenCalledTimes(1);
    off();
    await store.connect(() => Promise.reject(new Error("refused")), 50);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("시간 안에 닿지 않은 연결이 늦게 실패해도 기본 모드 그대로다", async () => {
    const store = createSwitchableStore(makeBase());
    const late = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("late")), 20));
    await store.connect(() => late, 5);
    await late.catch(() => undefined);
    expect(store.syncInfo()).toEqual({ mode: "local", message: FALLBACK_MESSAGE });
  });
});
