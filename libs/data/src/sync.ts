import type { Action } from "./reducer";
import type { AppStore, DispatchResult } from "./store";

/** local: 브라우저 저장소(기본), zero: Zero 연결 모드 */
export type SyncMode = "local" | "zero";

/** 연결 모드 저장소는 정리할 자원(소켓 등)이 있을 수 있음 */
export type ClosableStore = AppStore & { close?: () => void };

export interface SyncInfo {
  mode: SyncMode;
  /** 사용자에게 알릴 안내(없으면 null). 기본 모드에서는 늘 null */
  message: string | null;
}

export interface SwitchableStore extends AppStore {
  syncInfo(): SyncInfo;
  onSyncChange(listener: () => void): () => void;
  /** 서버에 3초 안에 닿으면 어댑터로 바꾸고, 못 닿으면 기본 모드로 남기고 안내를 띄움 */
  connect(factory: (base: AppStore) => Promise<ClosableStore>, timeoutMs?: number): Promise<void>;
}

export const FALLBACK_MESSAGE = "동기화 서버에 닿지 않아 이 브라우저 저장소로 보여 드립니다.";
export const CONNECTED_MESSAGE = "Zero 연결 모드: 다른 기기와 발주가 실시간으로 동기화됩니다.";

/** 저장소 인터페이스는 그대로 두고 안쪽 구현만 바꿀 수 있는 껍데기 */
export function createSwitchableStore(base: AppStore): SwitchableStore {
  let current: AppStore = base;
  let info: SyncInfo = { mode: "local", message: null };
  const listeners = new Set<() => void>();
  const syncListeners = new Set<() => void>();
  let unsubscribeCurrent = base.subscribe(() => emit());
  const emit = () => {
    for (const listener of listeners) listener();
  };

  return {
    get storageKey() {
      return current.storageKey;
    },
    getState: () => current.getState(),
    dispatch: (action: Action): DispatchResult => current.dispatch(action),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    reset: () => current.reset(),
    reload: () => current.reload(),
    syncInfo: () => info,
    onSyncChange(listener) {
      syncListeners.add(listener);
      return () => void syncListeners.delete(listener);
    },
    async connect(factory, timeoutMs = 3000) {
      const setInfo = (next: SyncInfo) => {
        info = next;
        for (const listener of syncListeners) listener();
      };
      let timer: ReturnType<typeof setTimeout> | undefined;
      let timedOut = false;
      const attempt = factory(base);
      try {
        const connected = await Promise.race([
          attempt,
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              timedOut = true;
              reject(new Error("timeout"));
            }, timeoutMs);
          }),
        ]);
        unsubscribeCurrent();
        current = connected;
        unsubscribeCurrent = connected.subscribe(() => emit());
        setInfo({ mode: "zero", message: CONNECTED_MESSAGE });
        emit();
      } catch {
        // 늦게 붙은 연결은 닫아 기본 모드와 섞이지 않게 함
        if (timedOut)
          void attempt.then(
            (late) => late.close?.(),
            () => undefined,
          );
        setInfo({ mode: "local", message: FALLBACK_MESSAGE });
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

/**
 * 연결 모드 안내를 `role="status"` 영역에 보여 줌. 기본 모드에서는 아무것도 만들지 않음
 * (화면·DOM 변화 없음). 안내가 생길 때만 화면 아래에 작은 띠를 만듦.
 */
export function bindSyncStatus(store: SwitchableStore, doc: Document = document): () => void {
  let el: HTMLElement | null = null;
  const render = () => {
    const { message, mode } = store.syncInfo();
    if (message === null) return;
    if (!el) {
      el = doc.createElement("div");
      el.setAttribute("role", "status");
      el.setAttribute("data-sync-status", "");
      el.style.cssText =
        "position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:50;" +
        "max-width:90vw;padding:6px 12px;border-radius:6px;font:13px/1.4 system-ui,sans-serif;" +
        "background:#1f2937;color:#fff;";
      doc.body.append(el);
    }
    el.dataset["mode"] = mode;
    el.textContent = message;
  };
  render();
  return store.onSyncChange(render);
}
