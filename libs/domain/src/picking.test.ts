import { describe, expect, it } from "vitest";

import { INGREDIENTS } from "./catalog";
import { STATUS_FLOW, statusStep, transition } from "./order-status";
import {
  compareLocation,
  createPickList,
  deductWarehouse,
  receiveIntoStock,
  recordPick,
  summarizePicking,
} from "./picking";
import type { WarehouseLot } from "./schema";

const today = "2026-11-22";
const order = {
  id: "PO-1",
  serviceDate: "2026-11-23",
  lines: [
    { ingredientId: "pork", packs: 3, packPrice: 26_000 },
    { ingredientId: "tofu", packs: 1, packPrice: 9_000 },
  ],
};

const warehouse: WarehouseLot[] = [
  { id: "pork-late", ingredientId: "pork", packs: 10, expiresOn: "2026-11-27", location: "C-10-1" },
  { id: "pork-soon", ingredientId: "pork", packs: 2, expiresOn: "2026-11-24", location: "C-02-1" },
  { id: "pork-gone", ingredientId: "pork", packs: 5, expiresOn: "2026-11-21", location: "C-01-1" },
  { id: "pork-eve", ingredientId: "pork", packs: 5, expiresOn: "2026-11-22", location: "C-01-2" },
  { id: "egg", ingredientId: "egg", packs: 4, expiresOn: "2026-12-10", location: "C-03-1" },
];

describe("createPickList", () => {
  it("만료됐거나 영업일 전에 만료되는 묶음은 건너뛰고 FEFO로 할당한다", () => {
    const picks = createPickList(order, warehouse, { today });
    const pork = picks.filter((pick) => pick.ingredientId === "pork");
    expect(pork.map((pick) => [pick.lotId, pick.packs])).toEqual([
      ["pork-soon", 2],
      ["pork-late", 1],
    ]);
  });

  it("창고 동선 순서(숫자 크기 비교)로 정렬하고 결품 줄은 맨 뒤에 둔다", () => {
    const picks = createPickList(order, warehouse, { today });
    expect(picks.map((pick) => pick.location)).toEqual(["C-02-1", "C-10-1", ""]);
    const short = picks.at(-1);
    expect(short).toMatchObject({ ingredientId: "tofu", lotId: null, packs: 1, pickedPacks: 0 });
  });

  it("위치 비교는 사람이 읽는 순서", () => {
    expect(["A-10", "A-2", "B-1"].sort(compareLocation)).toEqual(["A-2", "A-10", "B-1"]);
  });
});

describe("피킹 기록과 요약", () => {
  const picks = createPickList(order, warehouse, { today });
  const first = picks[0];
  const second = picks[1];
  const short = picks[2];

  it("처음에는 아무것도 담지 않았고 결품 1팩", () => {
    expect(summarizePicking(picks)).toEqual({
      totalLines: 2,
      doneLines: 0,
      requestedPacks: 4,
      pickedPacks: 0,
      shortPacks: 1,
      complete: false,
    });
  });

  it("모두 담으면 완료, 덜 담으면 그만큼 결품", () => {
    if (!first || !second) throw new Error("줄이 없습니다");
    const done = recordPick(recordPick(picks, first.id, 2), second.id, 0);
    expect(summarizePicking(done)).toMatchObject({
      doneLines: 2,
      pickedPacks: 2,
      shortPacks: 2,
      complete: true,
    });
  });

  it("범위를 벗어난 수와 결품 줄은 기록할 수 없다", () => {
    if (!first || !short) throw new Error("줄이 없습니다");
    expect(() => recordPick(picks, first.id, 3)).toThrow(RangeError);
    expect(() => recordPick(picks, first.id, -1)).toThrow(RangeError);
    expect(() => recordPick(picks, first.id, 1.5)).toThrow(RangeError);
    expect(() => recordPick(picks, short.id, 0)).toThrow("결품 줄");
  });

  it("담은 만큼 창고에서 빼고 빈 묶음은 지운다", () => {
    if (!first || !second) throw new Error("줄이 없습니다");
    const done = recordPick(recordPick(picks, first.id, 2), second.id, 1);
    const after = deductWarehouse(warehouse, done);
    expect(after.find((lot) => lot.id === "pork-soon")).toBeUndefined();
    expect(after.find((lot) => lot.id === "pork-late")?.packs).toBe(9);
    expect(after.find((lot) => lot.id === "egg")?.packs).toBe(4);
  });

  it("재고보다 많이 빼면 오류", () => {
    const tooMany = [{ ...picks[0]!, lotId: "egg", packs: 9, pickedPacks: 9 }];
    expect(() => deductWarehouse(warehouse, tooMany)).toThrow(RangeError);
  });

  it("납품 검수: 담겨 온 팩을 기준 단위 재고로 바꾸고 창고 유통기한을 이어받는다", () => {
    if (!first || !second) throw new Error("줄이 없습니다");
    const done = recordPick(recordPick(picks, first.id, 2), second.id, 1);
    const lots = receiveIntoStock({ id: "PO-1", picks: done }, INGREDIENTS, today);
    expect(lots).toEqual([
      {
        id: "PO-1:pork-soon",
        ingredientId: "pork",
        amount: 4000,
        expiresOn: "2026-11-24",
        receivedOn: today,
      },
      {
        id: "PO-1:pork-late",
        ingredientId: "pork",
        amount: 2000,
        expiresOn: "2026-11-27",
        receivedOn: today,
      },
    ]);
  });

  it("카탈로그에 없는 식자재를 받으면 오류", () => {
    const unknown = [{ ...picks[0]!, ingredientId: "unknown", pickedPacks: 1 }];
    expect(() => receiveIntoStock({ id: "x", picks: unknown }, INGREDIENTS, today)).toThrow(
      "식자재 정보",
    );
  });
});

describe("주문 상태 전이", () => {
  it("발주 → 피킹 → 피킹 완료 → 출고 → 납품 → 정산 순서로만 간다", () => {
    let status = STATUS_FLOW[0]!;
    for (const event of ["startPicking", "completePicking", "ship", "deliver", "settle"] as const) {
      const result = transition(status, event);
      if (!result.ok) throw new Error(result.reason);
      status = result.status;
    }
    expect(status).toBe("settled");
  });

  it("단계를 건너뛸 수 없고 이유를 알려 준다", () => {
    const result = transition("submitted", "ship");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("피킹 완료");
  });

  it("취소는 접수 단계에서만", () => {
    expect(transition("submitted", "cancel")).toEqual({ ok: true, status: "cancelled" });
    expect(transition("picking", "cancel").ok).toBe(false);
  });

  it("진행 단계 위치", () => {
    expect(statusStep("submitted")).toBe(0);
    expect(statusStep("settled")).toBe(5);
    expect(statusStep("cancelled")).toBe(-1);
  });
});
