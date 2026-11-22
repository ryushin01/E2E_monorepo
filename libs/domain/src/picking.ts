import { addDays } from "./date";
import { allocateFefo, isUsableOn } from "./expiry";
import type { Ingredient, IsoDate, Order, PickLine, StockLot, WarehouseLot } from "./schema";

/** 창고 위치 문자열을 사람이 읽는 순서로 비교(A-2 < A-10) */
export function compareLocation(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true });
}

export interface PickListOptions {
  /** 오늘(이미 만료된 묶음은 집지 않음) */
  today: IsoDate;
}

/**
 * 발주서로 피킹 목록을 만듦. 줄마다 먼저 만료되는 창고 묶음부터(FEFO) 팩을 할당하고,
 * 영업일 전에 만료되는 묶음은 건너뜀. 창고가 모자라면 lotId가 null인 결품 줄을 더함.
 * 결과는 창고 동선(위치) 순서.
 */
export function createPickList(
  order: Pick<Order, "id" | "lines" | "serviceDate">,
  warehouse: readonly WarehouseLot[],
  options: PickListOptions,
): PickLine[] {
  const picks: PickLine[] = [];
  for (const line of order.lines) {
    const lots = warehouse.filter(
      (lot) =>
        lot.ingredientId === line.ingredientId &&
        lot.packs > 0 &&
        isUsableOn(lot.expiresOn, options.today) &&
        isUsableOn(lot.expiresOn, order.serviceDate),
    );
    const { allocations, shortfall } = allocateFefo(lots, line.packs, (lot) => lot.packs);
    for (const allocation of allocations) {
      const lot = lots.find((candidate) => candidate.id === allocation.lotId);
      if (!lot) continue;
      picks.push({
        id: `${order.id}:${lot.id}`,
        ingredientId: line.ingredientId,
        lotId: lot.id,
        location: lot.location,
        expiresOn: lot.expiresOn,
        packs: allocation.amount,
        pickedPacks: null,
      });
    }
    if (shortfall > 0) {
      picks.push({
        id: `${order.id}:${line.ingredientId}:short`,
        ingredientId: line.ingredientId,
        lotId: null,
        location: "",
        expiresOn: null,
        packs: shortfall,
        pickedPacks: 0,
      });
    }
  }
  return picks.sort((a, b) => {
    // 결품 줄은 맨 뒤
    if (a.lotId === null || b.lotId === null)
      return a.lotId === null ? (b.lotId === null ? 0 : 1) : -1;
    return compareLocation(a.location, b.location);
  });
}

/** 담은 팩 수를 기록. 0 이상, 할당된 팩 수 이하 */
export function recordPick(
  picks: readonly PickLine[],
  pickId: string,
  pickedPacks: number,
): PickLine[] {
  return picks.map((pick) => {
    if (pick.id !== pickId) return pick;
    if (pick.lotId === null) throw new Error("결품 줄은 담을 수 없습니다");
    if (!Number.isInteger(pickedPacks) || pickedPacks < 0 || pickedPacks > pick.packs) {
      throw new RangeError(`담은 팩 수는 0~${pick.packs} 사이여야 합니다`);
    }
    return { ...pick, pickedPacks };
  });
}

export interface PickingSummary {
  totalLines: number;
  doneLines: number;
  requestedPacks: number;
  pickedPacks: number;
  /** 결품(창고 부족 + 덜 담음) 팩 수 */
  shortPacks: number;
  complete: boolean;
}

export function summarizePicking(picks: readonly PickLine[]): PickingSummary {
  const actionable = picks.filter((pick) => pick.lotId !== null);
  const doneLines = actionable.filter((pick) => pick.pickedPacks !== null).length;
  const requestedPacks = picks.reduce((sum, pick) => sum + pick.packs, 0);
  const pickedPacks = picks.reduce((sum, pick) => sum + (pick.pickedPacks ?? 0), 0);
  return {
    totalLines: actionable.length,
    doneLines,
    requestedPacks,
    pickedPacks,
    shortPacks: picks.reduce(
      (sum, pick) => sum + (pick.pickedPacks === null ? 0 : pick.packs - pick.pickedPacks),
      0,
    ),
    complete: doneLines === actionable.length,
  };
}

/** 피킹을 마치면 담은 만큼 창고 재고에서 뺌. 빈 묶음은 지움 */
export function deductWarehouse(
  warehouse: readonly WarehouseLot[],
  picks: readonly PickLine[],
): WarehouseLot[] {
  const taken = new Map<string, number>();
  for (const pick of picks) {
    if (pick.lotId === null || !pick.pickedPacks) continue;
    taken.set(pick.lotId, (taken.get(pick.lotId) ?? 0) + pick.pickedPacks);
  }
  return warehouse
    .map((lot) => {
      const minus = taken.get(lot.id) ?? 0;
      if (minus > lot.packs) throw new RangeError(`${lot.id} 묶음의 재고보다 많이 담았습니다`);
      return { ...lot, packs: lot.packs - minus };
    })
    .filter((lot) => lot.packs > 0);
}

/**
 * 납품 검수: 실제로 담겨 온 팩을 매장 재고 묶음(기준 단위)으로 바꿈.
 * 창고 묶음의 유통기한을 그대로 이어받음.
 */
export function receiveIntoStock(
  order: Pick<Order, "id" | "picks">,
  ingredients: readonly Ingredient[],
  receivedOn: IsoDate,
): StockLot[] {
  const lots: StockLot[] = [];
  for (const pick of order.picks) {
    if (!pick.pickedPacks || pick.lotId === null) continue;
    const ingredient = ingredients.find((item) => item.id === pick.ingredientId);
    if (!ingredient) throw new Error(`식자재 정보가 없습니다: ${pick.ingredientId}`);
    lots.push({
      id: `${order.id}:${pick.lotId}`,
      ingredientId: pick.ingredientId,
      amount: pick.pickedPacks * ingredient.packSize,
      expiresOn: pick.expiresOn ?? addDays(receivedOn, ingredient.shelfLifeDays),
      receivedOn,
    });
  }
  return lots;
}
