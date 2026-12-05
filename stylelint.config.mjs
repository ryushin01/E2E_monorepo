/** @type {import("stylelint").Config} */
const config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // BEM 클래스(.rn-btn--solid)를 씁니다.
    "selector-class-pattern": null,
    // Vite가 패키지 경로를 해석하는 문자열 형태(@import "@fontsource/…")를 유지합니다.
    "import-notation": "string",
  },
  ignoreFiles: [
    "**/node_modules/**",
    "**/dist/**",
    "**/.nx/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
  ],
};

export default config;
