/**
 * 데모 모드: 기본으로 켜짐(.env 없이도 시드 데이터로 모든 화면이 동작).
 * 빌드할 때 VITE_DEMO=0이면 꺼지고, 카탈로그만 있는 빈 상태로 시작하며 데모 안내·둘러보기 버튼이 사라짐.
 */
export const DEMO = import.meta.env.VITE_DEMO !== "0";

/** 세 화면 축의 주소. 같은 출처에 두어 브라우저 저장소를 함께 씀 */
export const ROUTES = {
  hub: "/",
  owner: "/owner/",
  picking: "/picking/",
  admin: "/admin/",
} as const;
