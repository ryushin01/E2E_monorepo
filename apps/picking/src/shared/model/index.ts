import {
  bindSyncStatus,
  createBrowserStore,
  createDemoState,
  createEmptyState,
  createSwitchableStore,
  storageKeyFor,
} from "@eversync/data";

import { DEMO } from "../config";

/** 앱 전체가 함께 쓰는 저장소(데모면 시드, 아니면 카탈로그만 있는 빈 상태로 시작) */
export const appStore = createSwitchableStore(
  createBrowserStore({
    storageKey: storageKeyFor(DEMO),
    createInitial: (today) => (DEMO ? createDemoState(today) : createEmptyState()),
  }),
);

/**
 * Zero 연결 모드(선택): VITE_SYNC=zero로 빌드했을 때만 동기화 어댑터를 동적으로 불러옵니다.
 * 꺼져 있으면(기본, 공개 데모) 이 분기가 빌드에서 지워져 Zero 코드가 번들에 들어가지 않습니다.
 * 서버에 3초 안에 닿지 않으면 기본 모드로 남고 role="status"로 알립니다(docs/sync-zero.md).
 */
if (import.meta.env.VITE_SYNC === "zero") {
  void appStore.connect((base) =>
    import("@eversync/sync-zero").then((zero) =>
      zero.createZeroStore(base, {
        server: import.meta.env.VITE_ZERO_SERVER ?? "http://localhost:4848",
      }),
    ),
  );
  bindSyncStatus(appStore);
}
