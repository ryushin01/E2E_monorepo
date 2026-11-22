import type { IsoDate } from "./schema";

const DAY_MS = 86_400_000;

function toUtcMs(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined) {
    throw new RangeError(`날짜 형식이 아닙니다: ${date}`);
  }
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** 달력 날짜에 일 수를 더함(시간대·서머타임 영향 없음) */
export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcMs(toUtcMs(date) + days * DAY_MS);
}

/** to - from 일 수 (같은 날이면 0) */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

/** 사용자의 현지 시각 기준 오늘 날짜 */
export function localToday(now: Date = new Date()): IsoDate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 5월 3일(토) 같은 짧은 한국어 표기 */
export function formatShortDate(date: IsoDate): string {
  const ms = toUtcMs(date);
  const day = new Date(ms);
  const weekday = ["일", "월", "화", "수", "목", "금", "토"][day.getUTCDay()] ?? "";
  return `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일(${weekday})`;
}
