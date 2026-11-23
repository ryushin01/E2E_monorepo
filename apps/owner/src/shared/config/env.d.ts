/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 데모 모드(0이면 끔) */
  readonly VITE_DEMO?: string;
  /** 사이트 하위 경로(vite.config의 siteBaseDefine이 넣음), 예: /E2E_monorepo/ */
  /** `zero`면 Zero 연결 모드(선택, 로컬 Docker 필요). 비우면 기본 모드 */
  readonly VITE_SYNC?: string;
  /** zero-cache 주소(기본 http://localhost:4848) */
  readonly VITE_ZERO_SERVER?: string;
  readonly VITE_SITE_BASE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
