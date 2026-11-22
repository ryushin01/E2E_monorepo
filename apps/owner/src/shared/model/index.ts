import {
  createAppStore,
  createBrowserStore,
  createDemoState,
  createEmptyState,
  createMemoryStorage,
  storageKeyFor,
} from "@e2e/data";
import { DEMO_STORE_ID } from "@e2e/domain";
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
export const appStore =
  Platform.OS === "web"
    ? createBrowserStore(options)
    : createAppStore({ ...options, storage: createMemoryStorage() });

/** 점주 앱이 보는 매장 */
export const STORE_ID = DEMO_STORE_ID;
