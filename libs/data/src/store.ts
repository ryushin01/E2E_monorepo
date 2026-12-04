import { type IsoDate, localToday } from "@eversync/domain";

import { type Action, DomainError, reduce } from "./reducer";
import { type AppState, appStateSchema } from "./state";

/** localStorage와 같은 모양. 테스트·네이티브에서는 메모리 구현을 넣음 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

export type DispatchResult = { ok: true } | { ok: false; message: string };

export interface AppStore {
  getState(): AppState;
  dispatch(action: Action): DispatchResult;
  subscribe(listener: () => void): () => void;
  /** 처음 상태(데모면 시드)로 되돌림 */
  reset(): void;
  /** 저장소에서 다시 읽음(다른 탭이 바꿨을 때) */
  reload(): void;
  readonly storageKey: string;
}

export interface CreateStoreOptions {
  storage: KeyValueStorage;
  storageKey: string;
  createInitial: (today: IsoDate) => AppState;
  clock?: () => Date;
}

/** 저장된 JSON을 스키마로 검증. 깨졌거나 버전이 다르면 null */
export function parseStoredState(raw: string | null): AppState | null {
  if (raw === null) return null;
  try {
    const result = appStateSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function createAppStore(options: CreateStoreOptions): AppStore {
  const clock = options.clock ?? (() => new Date());
  const listeners = new Set<() => void>();

  const initial = () => options.createInitial(localToday(clock()));
  const load = (): AppState => {
    const stored = parseStoredState(options.storage.getItem(options.storageKey));
    if (stored) return stored;
    const fresh = initial();
    persist(fresh);
    return fresh;
  };
  const persist = (next: AppState) => {
    try {
      options.storage.setItem(options.storageKey, JSON.stringify(next));
    } catch {
      // 저장 공간이 가득 차도 화면은 계속 동작(새로 고치면 사라짐)
    }
  };

  let state = load();
  const emit = () => {
    for (const listener of listeners) listener();
  };

  return {
    storageKey: options.storageKey,
    getState: () => state,
    dispatch(action) {
      const now = clock();
      try {
        state = reduce(state, action, { now: now.toISOString(), today: localToday(now) });
      } catch (error) {
        if (error instanceof DomainError) return { ok: false, message: error.message };
        throw error;
      }
      persist(state);
      emit();
      return { ok: true };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    reset() {
      state = initial();
      persist(state);
      emit();
    },
    reload() {
      state = load();
      emit();
    },
  };
}

/**
 * 브라우저용 저장소를 만들고, 같은 출처의 다른 탭(점주·피킹·어드민)이 바꾸면 따라 갱신.
 * localStorage를 쓸 수 없으면(사생활 보호 모드 등) 메모리에만 둠.
 */
export function createBrowserStore(options: Omit<CreateStoreOptions, "storage">): AppStore {
  let storage: KeyValueStorage;
  try {
    storage = window.localStorage;
    storage.getItem(options.storageKey);
  } catch {
    storage = createMemoryStorage();
  }
  const store = createAppStore({ ...options, storage });
  window.addEventListener("storage", (event) => {
    if (event.key === options.storageKey || event.key === null) store.reload();
  });
  return store;
}

/** 데모 모드와 일반 모드가 서로의 데이터를 읽지 않도록 키를 나눔 */
export function storageKeyFor(demo: boolean): string {
  return demo ? "e2e:demo:v1" : "e2e:v1";
}
