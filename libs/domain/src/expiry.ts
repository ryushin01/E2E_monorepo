import { daysBetween } from "./date";
import type { IsoDate } from "./schema";

export type ExpiryStatus = "expired" | "today" | "soon" | "ok";

/** 이 일 수 이하로 남으면 '곧 만료' */
export const SOON_DAYS = 2;

/** 유통기한 날짜까지는 쓸 수 있고, 다음 날부터 만료 */
export function expiryStatus(expiresOn: IsoDate, today: IsoDate): ExpiryStatus {
  const left = daysBetween(today, expiresOn);
  if (left < 0) return "expired";
  if (left === 0) return "today";
  if (left <= SOON_DAYS) return "soon";
  return "ok";
}

export function expiryLabel(expiresOn: IsoDate, today: IsoDate): string {
  const left = daysBetween(today, expiresOn);
  if (left < 0) return `${-left}일 지남`;
  if (left === 0) return "오늘까지";
  return `${left}일 남음`;
}

/** 해당 날짜에 아직 쓸 수 있는지(유통기한 당일 포함) */
export function isUsableOn(expiresOn: IsoDate, date: IsoDate): boolean {
  return daysBetween(date, expiresOn) >= 0;
}

interface Dated {
  id: string;
  expiresOn: IsoDate;
}

/** 선입선출이 아니라 먼저 만료되는 것부터(FEFO). 같은 날이면 id 순으로 고정 */
export function sortByExpiry<T extends Dated>(lots: readonly T[]): T[] {
  return [...lots].sort((a, b) =>
    a.expiresOn === b.expiresOn ? a.id.localeCompare(b.id) : a.expiresOn < b.expiresOn ? -1 : 1,
  );
}

export interface Allocation {
  lotId: string;
  amount: number;
}

export interface AllocationResult {
  allocations: Allocation[];
  /** 모자란 양(0이면 다 채움) */
  shortfall: number;
}

/**
 * FEFO 할당: 먼저 만료되는 묶음부터 필요한 양만큼 덜어 냄.
 * `getAmount`로 묶음의 양(기준 단위든 팩 수든)을 읽음.
 */
export function allocateFefo<T extends Dated>(
  lots: readonly T[],
  need: number,
  getAmount: (lot: T) => number,
): AllocationResult {
  if (!Number.isFinite(need) || need < 0)
    throw new RangeError(`필요량이 올바르지 않습니다: ${need}`);
  const allocations: Allocation[] = [];
  let remaining = need;
  for (const lot of sortByExpiry(lots)) {
    if (remaining <= 0) break;
    const available = getAmount(lot);
    if (available <= 0) continue;
    const take = Math.min(available, remaining);
    allocations.push({ lotId: lot.id, amount: take });
    remaining -= take;
  }
  return { allocations, shortfall: Math.max(0, remaining) };
}
