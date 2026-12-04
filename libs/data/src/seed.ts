import {
  addDays,
  type IsoDate,
  type OrderLine,
  type StockLot,
  type WarehouseLot,
} from "@eversync/domain";

import { type Action, reduce } from "./reducer";
import { type AppState, createEmptyState } from "./state";

function at(date: IsoDate, hhmm: string): string {
  // 한국 시각(UTC+9) 기준 시:분을 UTC로 적음
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const utcHour = h - 9;
  const day = utcHour < 0 ? addDays(date, -1) : date;
  const hour = String((utcHour + 24) % 24).padStart(2, "0");
  return `${day}T${hour}:${String(m).padStart(2, "0")}:00.000Z`;
}

function line(ingredientId: string, packs: number, packPrice: number): OrderLine {
  return { ingredientId, packs, packPrice };
}

/** 데모 창고: 식자재마다 곧 만료되는 묶음과 넉넉한 묶음. 두부는 일부러 모자라게 둠(결품 시연) */
function demoWarehouse(today: IsoDate): WarehouseLot[] {
  const lots: Array<[string, number, number, string]> = [
    ["kimchi", 6, 9, "C-01-1"],
    ["kimchi", 40, 28, "C-01-2"],
    ["pork", 8, 2, "C-02-1"],
    ["pork", 30, 5, "C-02-2"],
    ["tofu", 2, 3, "C-03-1"],
    ["green-onion", 10, 2, "C-04-1"],
    ["green-onion", 25, 6, "C-04-2"],
    ["zucchini", 12, 5, "C-05-1"],
    ["carrot", 15, 12, "C-06-1"],
    ["egg", 20, 18, "C-07-1"],
    ["jeyuk-sauce", 18, 50, "C-08-1"],
    ["onion", 30, 25, "A-01-1"],
    ["doenjang", 12, 160, "A-02-1"],
    ["sesame-oil", 10, 300, "A-03-1"],
    ["rice", 4, 120, "A-04-1"],
    ["rice", 30, 330, "A-04-2"],
  ];
  return lots.map(([ingredientId, packs, days, location], index) => ({
    id: `WL-${String(index + 1).padStart(3, "0")}`,
    ingredientId,
    packs,
    expiresOn: addDays(today, days),
    location,
  }));
}

function lot(
  id: string,
  ingredientId: string,
  amount: number,
  expiresOn: IsoDate,
  receivedOn: IsoDate,
): StockLot {
  return { id, ingredientId, amount, expiresOn, receivedOn };
}

/** 데모 점주 매장(성수점) 재고: 만료된 것·오늘까지·곧 만료·넉넉한 것을 섞음 */
function demoStock(today: IsoDate): Record<string, StockLot[]> {
  const past = addDays(today, -4);
  return {
    seongsu: [
      lot("S-001", "kimchi", 6_000, addDays(today, 20), past),
      lot("S-002", "pork", 800, addDays(today, -1), past),
      lot("S-003", "pork", 1_200, addDays(today, 1), past),
      lot("S-004", "tofu", 1_500, today, past),
      lot("S-005", "green-onion", 400, addDays(today, 3), past),
      lot("S-006", "onion", 7_000, addDays(today, 20), past),
      lot("S-007", "egg", 20, addDays(today, 10), past),
      lot("S-008", "rice", 15_000, addDays(today, 200), past),
      lot("S-009", "jeyuk-sauce", 1_500, addDays(today, 40), past),
      lot("S-010", "doenjang", 2_000, addDays(today, 120), past),
    ],
    hapjeong: [lot("H-001", "rice", 30_000, addDays(today, 200), past)],
    pangyo: [lot("P-001", "kimchi", 12_000, addDays(today, 15), past)],
  };
}

/**
 * 데모 상태: 오늘 기준으로 발주 접수·피킹 중·출고·납품 완료·정산 완료 주문이 고루 있게 만듦.
 * 리듀서로 차례대로 만들어 실제 흐름과 같은 규칙을 거침.
 */
export function createDemoState(today: IsoDate): AppState {
  let state: AppState = {
    ...createEmptyState(),
    warehouse: demoWarehouse(today),
    storeStock: demoStock(today),
    salesPlans: {
      seongsu: [
        { menuId: "kimchi-stew", quantity: 40 },
        { menuId: "jeyuk", quantity: 30 },
        { menuId: "doenjang-stew", quantity: 25 },
        { menuId: "rolled-omelet", quantity: 15 },
        { menuId: "rice-bowl", quantity: 80 },
      ],
    },
  };

  const apply = (date: IsoDate, time: string, action: Action) => {
    state = reduce(state, action, { now: at(date, time), today: date });
  };
  const place = (
    date: IsoDate,
    time: string,
    storeId: string,
    serviceDate: IsoDate,
    lines: OrderLine[],
  ) => {
    apply(date, time, { type: "placeOrder", storeId, serviceDate, lines });
    const order = state.orders[0];
    if (!order) throw new Error("데모 주문을 만들지 못했습니다");
    return order.id;
  };
  /** 피킹을 시작해 앞에서부터 `count`줄(기본 전부)을 할당량대로 담음 */
  const pick = (date: IsoDate, time: string, orderId: string, count = Infinity) => {
    apply(date, time, { type: "startPicking", orderId });
    const picks = state.orders.find((order) => order.id === orderId)?.picks ?? [];
    for (const item of picks.filter((p) => p.lotId !== null).slice(0, count)) {
      apply(date, time, { type: "recordPick", orderId, pickId: item.id, pickedPacks: item.packs });
    }
    if (count === Infinity) apply(date, time, { type: "completePicking", orderId });
  };

  const d3 = addDays(today, -3);
  const d2 = addDays(today, -2);
  const d1 = addDays(today, -1);

  // 1. 성수점: 정산·입금까지 끝난 주문
  const o1 = place(d3, "21:10", "seongsu", d2, [
    line("pork", 3, 26_000),
    line("green-onion", 1, 4_500),
    line("sesame-oil", 1, 21_000),
  ]);
  pick(d3, "23:00", o1);
  apply(d2, "05:30", { type: "ship", orderId: o1 });
  apply(d2, "09:10", { type: "receive", orderId: o1 });

  // 2. 합정점: 납품 완료, 정산 대기
  const o2 = place(d2, "20:40", "hapjeong", d1, [
    line("kimchi", 1, 42_000),
    line("pork", 2, 26_000),
    line("doenjang", 1, 15_000),
  ]);
  pick(d2, "23:20", o2);
  apply(d1, "05:40", { type: "ship", orderId: o2 });
  apply(d1, "08:50", { type: "receive", orderId: o2 });

  apply(d1, "18:00", { type: "issueSettlement", storeId: "seongsu", orderIds: [o1] });

  // 3. 판교점: 납품 완료, 정산 대기 / 4. 성수점: 출고됨(점주가 납품을 받으면 됨)
  const o3 = place(d1, "19:55", "pangyo", today, [
    line("onion", 1, 8_000),
    line("jeyuk-sauce", 2, 14_000),
    line("carrot", 1, 5_000),
  ]);
  const o4 = place(d1, "21:30", "seongsu", today, [
    line("zucchini", 1, 7_000),
    line("egg", 2, 8_900),
  ]);
  pick(d1, "22:50", o3);
  pick(d1, "23:40", o4);
  apply(today, "05:20", { type: "ship", orderId: o3 });
  apply(today, "05:25", { type: "ship", orderId: o4 });
  apply(today, "08:30", { type: "receive", orderId: o3 });

  // 5. 판교점: 피킹 중(앞의 두 줄만 담음, 두부는 창고가 모자라 결품)
  const o5 = place(today, "06:10", "pangyo", addDays(today, 1), [
    line("pork", 4, 26_000),
    line("tofu", 3, 9_000),
    line("green-onion", 2, 4_500),
    line("rice", 1, 62_000),
  ]);
  pick(today, "07:00", o5, 2);

  // 6. 합정점: 막 접수됨
  place(today, "06:40", "hapjeong", addDays(today, 1), [
    line("kimchi", 1, 42_000),
    line("egg", 2, 8_900),
    line("onion", 1, 8_000),
  ]);

  const settlement = state.settlements[0];
  if (settlement) apply(today, "10:00", { type: "markPaid", settlementId: settlement.id });
  return state;
}
