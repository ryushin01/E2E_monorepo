import { describe, expect, it } from "vitest";

import { addDays, daysBetween, formatShortDate, localToday } from "./date";
import { allocateFefo, expiryLabel, expiryStatus, isUsableOn, sortByExpiry } from "./expiry";

describe("날짜 계산", () => {
  it("월·연도를 넘어 더하고 뺀다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("두 날짜 사이 일 수", () => {
    expect(daysBetween("2026-11-22", "2026-11-25")).toBe(3);
    expect(daysBetween("2026-11-25", "2026-11-22")).toBe(-3);
    expect(daysBetween("2026-11-22", "2026-11-22")).toBe(0);
  });

  it("현지 날짜와 짧은 표기", () => {
    expect(localToday(new Date(2026, 10, 22, 23, 59))).toBe("2026-11-22");
    expect(formatShortDate("2026-11-22")).toBe("11월 22일(일)");
  });

  it("형식이 아닌 날짜는 오류", () => {
    expect(() => addDays("2026", 1)).toThrow(RangeError);
  });
});

describe("expiryStatus", () => {
  const today = "2026-11-22";
  it.each([
    ["2026-11-21", "expired", "1일 지남"],
    ["2026-11-22", "today", "오늘까지"],
    ["2026-11-23", "soon", "1일 남음"],
    ["2026-11-24", "soon", "2일 남음"],
    ["2026-11-25", "ok", "3일 남음"],
  ] as const)("%s → %s", (expiresOn, status, label) => {
    expect(expiryStatus(expiresOn, today)).toBe(status);
    expect(expiryLabel(expiresOn, today)).toBe(label);
  });

  it("유통기한 당일까지는 쓸 수 있다", () => {
    expect(isUsableOn("2026-11-23", "2026-11-23")).toBe(true);
    expect(isUsableOn("2026-11-22", "2026-11-23")).toBe(false);
  });
});

describe("FEFO", () => {
  const lots = [
    { id: "late", expiresOn: "2026-12-01", amount: 500 },
    { id: "early-b", expiresOn: "2026-11-24", amount: 300 },
    { id: "early-a", expiresOn: "2026-11-24", amount: 200 },
    { id: "empty", expiresOn: "2026-11-23", amount: 0 },
  ];

  it("만료가 빠른 순, 같으면 id 순으로 정렬하고 원본은 바꾸지 않는다", () => {
    expect(sortByExpiry(lots).map((lot) => lot.id)).toEqual([
      "empty",
      "early-a",
      "early-b",
      "late",
    ]);
    expect(lots[0]?.id).toBe("late");
  });

  it("먼저 만료되는 묶음부터 필요한 만큼만 덜어 낸다", () => {
    const result = allocateFefo(lots, 600, (lot) => lot.amount);
    expect(result.allocations).toEqual([
      { lotId: "early-a", amount: 200 },
      { lotId: "early-b", amount: 300 },
      { lotId: "late", amount: 100 },
    ]);
    expect(result.shortfall).toBe(0);
  });

  it("모자라면 부족분을 돌려준다", () => {
    const result = allocateFefo(lots, 1200, (lot) => lot.amount);
    expect(result.allocations).toHaveLength(3);
    expect(result.shortfall).toBe(200);
  });

  it("필요량이 0이면 아무것도 덜지 않고, 음수면 오류", () => {
    expect(allocateFefo(lots, 0, (lot) => lot.amount)).toEqual({ allocations: [], shortfall: 0 });
    expect(() => allocateFefo(lots, -1, (lot) => lot.amount)).toThrow(RangeError);
  });
});
