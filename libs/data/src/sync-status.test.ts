// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { createDemoState } from "./seed";
import { createAppStore, createBrowserStore, createMemoryStorage } from "./store";
import { bindSyncStatus, CONNECTED_MESSAGE, createSwitchableStore, FALLBACK_MESSAGE } from "./sync";

const makeBase = () =>
  createAppStore({
    storage: createMemoryStorage(),
    storageKey: "t",
    createInitial: createDemoState,
  });

afterEach(() => {
  document.body.innerHTML = "";
  window.localStorage.clear();
});

describe("bindSyncStatus", () => {
  it("기본 모드에서는 아무것도 그리지 않는다", () => {
    const store = createSwitchableStore(makeBase());
    bindSyncStatus(store);
    expect(document.querySelector('[role="status"]')).toBeNull();
  });

  it("연결하지 못하면 role=status로 안내하고, 연결되면 같은 영역의 문구를 바꾼다", async () => {
    const store = createSwitchableStore(makeBase());
    const off = bindSyncStatus(store);
    await store.connect(() => Promise.reject(new Error("refused")), 20);
    const status = document.querySelector<HTMLElement>('[role="status"]');
    expect(status?.textContent).toBe(FALLBACK_MESSAGE);
    expect(status?.dataset["mode"]).toBe("local");

    await store.connect(() => Promise.resolve(makeBase()), 20);
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(1);
    expect(status?.textContent).toBe(CONNECTED_MESSAGE);
    expect(status?.dataset["mode"]).toBe("zero");
    off();
  });
});

describe("createBrowserStore", () => {
  const options = { storageKey: "e2e:test", createInitial: createDemoState };

  it("localStorage에 저장하고, 다른 탭이 같은 키를 바꾸면 다시 읽는다", () => {
    const store = createBrowserStore(options);
    expect(window.localStorage.getItem("e2e:test")).not.toBeNull();
    const other = createBrowserStore(options);
    const submitted = other.getState().orders.find((order) => order.status === "submitted");
    other.dispatch({ type: "cancelOrder", orderId: submitted?.id ?? "" });

    let notified = 0;
    store.subscribe(() => (notified += 1));
    window.dispatchEvent(new StorageEvent("storage", { key: "다른 키" }));
    expect(notified).toBe(0);
    window.dispatchEvent(new StorageEvent("storage", { key: "e2e:test" }));
    expect(notified).toBe(1);
    expect(store.getState().orders.find((o) => o.id === submitted?.id)?.status).toBe("cancelled");
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(notified).toBe(2);
  });

  it("localStorage를 쓸 수 없으면 메모리에 둔다", () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("blocked");
      },
    });
    try {
      const store = createBrowserStore(options);
      expect(store.getState().orders.length).toBeGreaterThan(0);
    } finally {
      if (original) Object.defineProperty(window, "localStorage", original);
    }
  });
});
