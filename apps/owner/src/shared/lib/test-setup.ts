import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

// jsdom에는 스크롤이 없음(라우터 스크롤 복원용)
window.scrollTo = () => undefined;
