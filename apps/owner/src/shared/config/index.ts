/**
 * 데모 모드: 기본으로 켜짐(.env 없이도 시드 데이터로 모든 화면이 동작).
 * 빌드할 때 VITE_DEMO=0이면 꺼지고, 카탈로그만 있는 빈 상태로 시작하며 데모 안내가 사라짐.
 */
export const DEMO = import.meta.env.VITE_DEMO !== "0";

/** 웹 데모에서 첫 화면(허브) 주소(사이트 하위 경로) */
export const HUB_URL = import.meta.env.VITE_SITE_BASE;
