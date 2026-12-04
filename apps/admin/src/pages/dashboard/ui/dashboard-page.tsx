import { css } from "@emotion/react";
import { storeName } from "@eversync/data";
import { useAppState } from "@eversync/data/react";
import {
  calculateOrderAmount,
  expiryStatus,
  formatKRW,
  formatShortDate,
  groupUnsettledByStore,
  localToday,
  STATUS_LABEL,
  type OrderStatus,
} from "@eversync/domain";
import {
  colors,
  eyebrow,
  PageHeading,
  RuledRow,
  ruledList,
  Stat,
  StatusBadge,
  usePageTitle,
} from "@eversync/ui";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

const PIPELINE: OrderStatus[] = ["submitted", "picking", "picked", "shipped", "delivered"];

export function DashboardPage() {
  usePageTitle("오늘의 흐름", "유통사 어드민");
  const state = useAppState();
  const today = localToday();
  const unsettled = [...groupUnsettledByStore(state.orders).values()].flat();
  const unsettledAmount = unsettled.reduce(
    (sum, order) => sum + calculateOrderAmount(order, state.ingredients).deliveredSupply,
    0,
  );
  const expiring = state.warehouse.filter((lot) => expiryStatus(lot.expiresOn, today) !== "ok");
  const count = (status: OrderStatus) =>
    state.orders.filter((order) => order.status === status).length;

  return (
    <div css={{ display: "grid", gap: 56 }}>
      <PageHeading
        eyebrow={`Distributor · ${formatShortDate(today)}`}
        title="The flow"
        lead="매장의 발주가 창고를 거쳐 정산까지 가는 길을 한눈에 봅니다."
      />

      <dl
        css={css`
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 0 32px;
        `}
      >
        <Stat label="접수" value={count("submitted")} hint="피킹을 기다림" />
        <Stat
          label="창고 작업"
          value={count("picking") + count("picked")}
          hint="피킹 중·출고 대기"
        />
        <Stat label="배송" value={count("shipped")} hint="점주 검수 대기" />
        <Stat
          label="정산 대기"
          value={formatKRW(unsettledAmount)}
          hint={`${unsettled.length}건 · 공급가`}
        />
      </dl>

      {expiring.length > 0 ? (
        <p
          css={css`
            display: flex;
            flex-wrap: wrap;
            gap: 8px 16px;
            align-items: center;
            padding: 14px 18px;
            border: 1px solid ${colors.warn};
            color: ${colors.warn};
          `}
        >
          창고 재고 {expiring.length}묶음이 2일 안에 만료됩니다(지난 것 포함).
          <Link to="/inventory" css={{ color: colors.ink }}>
            창고 재고 보기
          </Link>
        </p>
      ) : null}

      <div css={{ display: "grid", gap: 40 }}>
        {PIPELINE.map((status) => {
          const orders = state.orders.filter((order) => order.status === status);
          return (
            <section
              key={status}
              aria-labelledby={`flow-${status}`}
              css={{ display: "grid", gap: 12 }}
            >
              <h2 id={`flow-${status}`} css={eyebrow}>
                {STATUS_LABEL[status]} <span css={{ color: colors.ink }}>{orders.length}</span>
              </h2>
              {orders.length === 0 ? (
                <p
                  css={{
                    color: colors.muted,
                    borderTop: `1px solid ${colors.line}`,
                    paddingTop: 12,
                  }}
                >
                  없음
                </p>
              ) : (
                <ul css={ruledList}>
                  {orders.map((order) => (
                    <li key={order.id}>
                      <RuledRow
                        title={
                          <Link
                            to="/order"
                            search={{ id: order.id }}
                            css={{
                              textDecoration: "none",
                              display: "inline-flex",
                              gap: 10,
                              alignItems: "center",
                            }}
                          >
                            {storeName(state, order.storeId)}
                            <ArrowRight size={18} aria-hidden="true" />
                          </Link>
                        }
                        meta={`${order.id} · 영업일 ${formatShortDate(order.serviceDate)} · ${formatKRW(
                          calculateOrderAmount(order, state.ingredients).orderedSupply,
                        )}`}
                        aside={<StatusBadge status={order.status} />}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
