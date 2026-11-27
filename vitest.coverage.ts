import type { ViteUserConfig } from "vitest/config";

type Coverage = NonNullable<NonNullable<ViteUserConfig["test"]>["coverage"]>;
type Thresholds = Record<"statements" | "branches" | "functions" | "lines", number>;

/** 로직 계층(발주·피킹·재고·정산 규칙, 저장소 전환)이 지켜야 할 기준 */
export const LOGIC: Thresholds = { statements: 80, branches: 80, functions: 80, lines: 80 };

/**
 * 프로젝트마다 같은 방식으로 커버리지를 잽니다(v8, 무료).
 * - `baseline`: 이 값 아래로 내려가면 `pnpm test`가 실패(도입할 때 잰 값을 내림한 기준선)
 * - `files`: 파일 묶음(glob)별 기준. 로직 계층은 LOGIC(80%)
 * 결과는 `<프로젝트>/coverage/coverage-summary.json`에 남고 `scripts/coverage-summary.mjs`가 표로 모읍니다.
 */
export function coverage(baseline: Thresholds, files: Record<string, Thresholds> = {}): Coverage {
  return {
    enabled: true,
    provider: "v8",
    include: ["src/**/*.{ts,tsx}"],
    exclude: ["src/**/*.test.{ts,tsx}", "src/**/test-setup.ts", "src/**/*.d.ts"],
    reporter: ["text-summary", "json-summary"],
    reportsDirectory: "coverage",
    thresholds: { ...baseline, ...files },
  };
}
