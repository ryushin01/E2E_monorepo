import {
  createBrowserStore,
  createDemoState,
  createEmptyState,
  storageKeyFor,
} from "@eversync/data";

import { DEMO } from "../config";

/** 앱 전체가 함께 쓰는 저장소(데모면 시드, 아니면 카탈로그만 있는 빈 상태로 시작) */
export const appStore = createBrowserStore({
  storageKey: storageKeyFor(DEMO),
  createInitial: (today) => (DEMO ? createDemoState(today) : createEmptyState()),
});
