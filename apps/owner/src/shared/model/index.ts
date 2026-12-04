import {
  bindSyncStatus,
  createAppStore,
  createBrowserStore,
  createDemoState,
  createEmptyState,
  createMemoryStorage,
  createSwitchableStore,
  storageKeyFor,
} from "@eversync/data";
import { DEMO_STORE_ID } from "@eversync/domain";
import { Platform } from "react-native";

import { DEMO } from "../config";

const options = {
  storageKey: storageKeyFor(DEMO),
  createInitial: (today: string) => (DEMO ? createDemoState(today) : createEmptyState()),
};

/**
 * 웹 데모는 브라우저 저장소를 피킹·어드민과 함께 쓰고,
 * 네이티브 앱은 백엔드가 없으므로 메모리에 둠(앱을 다시 열면 처음 상태).
 */
export const appStore = createSwitchableStore(
  Platform.OS === "web"
    ? createBrowserStore(options)
    : createAppStore({ ...options, storage: createMemoryStorage() }),
);

/**
 * Zero 연결 모드(선택): VITE_SYNC=zero로 빌드했을 때만 동기화 어댑터를 동적으로 불러옵니다.
 * 꺼져 있으면(기본, 공개 데모) 이 분기가 빌드에서 지워져 Zero 코드가 번들에 들어가지 않습니다.
 * 서버에 3초 안에 닿지 않으면 기본 모드로 남고 role="status"로 알립니다(docs/sync-zero.md).
 */
if (Platform.OS === "web" && import.meta.env.VITE_SYNC === "zero") {
  void appStore.connect((base) =>
    import("@eversync/sync-zero").then((zero) =>
      zero.createZeroStore(base, {
        server: import.meta.env.VITE_ZERO_SERVER ?? "http://localhost:4848",
      }),
    ),
  );
  bindSyncStatus(appStore);
}

/** 점주 앱이 보는 매장 */
export const STORE_ID = DEMO_STORE_ID;
