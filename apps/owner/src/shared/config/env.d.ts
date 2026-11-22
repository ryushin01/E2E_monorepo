/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 데모 모드(0이면 끔) */
  readonly VITE_DEMO?: string;
  /** 사이트 하위 경로(vite.config의 siteBaseDefine이 넣음), 예: /E2E_monorepo/ */
  readonly VITE_SITE_BASE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
