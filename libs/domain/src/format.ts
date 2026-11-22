import type { Unit } from "./schema";

const numberFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });

/** 12,300원 */
export function formatKRW(amount: number): string {
  return `${new Intl.NumberFormat("ko-KR").format(Math.round(amount))}원`;
}

/**
 * 기준 단위 양을 읽기 쉬운 단위로 바꿈.
 * 1000g 이상은 kg, 1000ml 이상은 L, 낱개는 개.
 */
export function formatAmount(amount: number, unit: Unit): string {
  if (unit === "ea") return `${numberFormat.format(amount)}개`;
  const big = unit === "g" ? "kg" : "L";
  if (Math.abs(amount) >= 1000) return `${numberFormat.format(amount / 1000)}${big}`;
  return `${numberFormat.format(amount)}${unit}`;
}

export function formatPacks(packs: number, packLabel: string): string {
  return `${numberFormat.format(packs)}팩(${packLabel})`;
}

const dateTimeFormat = new Intl.DateTimeFormat("ko-KR", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Seoul",
});

/** ISO 시각을 한국 시각 "11. 22. 09:30"으로 */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}
