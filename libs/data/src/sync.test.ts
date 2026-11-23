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
