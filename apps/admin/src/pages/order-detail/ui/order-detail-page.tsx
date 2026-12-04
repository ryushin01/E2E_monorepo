import { ingredientOf, storeName } from "@eversync/data";
import { useAppState, useAppStore } from "@eversync/data/react";
import {
  calculateOrderAmount,
  expiryLabel,
  formatDateTime,
  formatKRW,
  formatShortDate,
  localToday,
  STATUS_LABEL,
} from "@eversync/domain";
import {
  Button,
  buttonStyle,
  colors,
  dataTable,
  eyebrow,
  PageHeading,
  ruledList,
  StatusBadge,
  StatusMessage,
  TableScroll,
  usePageTitle,
} from "@eversync/ui";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

const route = getRouteApi("/order");

export function OrderDetailPage() {
  const { id: orderId } = route.useSearch();
  const state = useAppState();
  const store = useAppStore();
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>({
    text: "",
    tone: "info",
  });
  const order = state.orders.find((item) => item.id === orderId);
  usePageTitle(order ? `${order.id} 발주` : "발주 없음", "유통사 어드민");

  if (!order) {
    return (
      <div css={{ display: "grid", gap: 24 }}>
        <PageHeading
          eyebrow="Not found"
          title="발주 없음"
          lead={`${orderId} 발주를 찾을 수 없습니다.`}
          size="md"
        />
        <Link to="/orders" css={[buttonStyle("outline"), { justifySelf: "start" }]}>
          발주 목록으로
        </Link>
      </div>
    );
  }

  const today = localToday();
  const amount = calculateOrderAmount(order, state.ingredients);
  const act = (type: "cancelOrder" | "receive", done: string) => {
    const result = store.dispatch({ type, orderId: order.id });
    setMessage(result.ok ? { text: done, tone: "info" } : { text: result.message, tone: "error" });
  };

  return (
    <div css={{ display: "grid", gap: 36 }}>
      <Link to="/orders" css={[buttonStyle("ghost"), { justifySelf: "start", paddingInline: 4 }]}>
        <ArrowLeft size={18} aria-hidden="true" />
        발주 목록
      </Link>
      <PageHeading
        eyebrow={`${order.id} · 영업일 ${formatShortDate(order.serviceDate)}`}
        title={storeName(state, order.storeId)}
        size="md"
      >
        <div css={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <StatusBadge status={order.status} />
          {order.status === "submitted" ? (
            <Button variant="danger" onClick={() => act("cancelOrder", "발주를 취소했습니다.")}>
              접수 취소
            </Button>
          ) : null}
          {order.status === "shipped" ? (
            <Button
              variant="solid"
              onClick={() => act("receive", "납품을 확인했습니다. 매장 재고에 들어갔습니다.")}
            >
              납품 확인(점주 대신)
            </Button>
          ) : null}
        </div>
      </PageHeading>
      <StatusMessage message={message.text} tone={message.tone} />

      <TableScroll label="발주 품목 표">
        <table css={dataTable}>
          <caption>발주 품목 · 공급가 기준</caption>
          <thead>
            <tr>
              <th scope="col">품목</th>
              <th scope="col" className="num">
                발주
              </th>
              <th scope="col" className="num">
                담음
              </th>
              <th scope="col" className="num">
                팩 단가
              </th>
              <th scope="col" className="num">
                금액
              </th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => {
              const ingredient = ingredientOf(state, line.ingredientId);
              const picks = order.picks.filter((pick) => pick.ingredientId === line.ingredientId);
              const picked = picks.reduce((sum, pick) => sum + (pick.pickedPacks ?? 0), 0);
              return (
                <tr key={line.ingredientId}>
                  <th scope="row">
                    {ingredient?.name ?? line.ingredientId}
                    <span css={{ color: colors.muted, fontSize: 13 }}>
                      {" "}
                      · {ingredient?.packLabel}
                    </span>
                  </th>
                  <td className="num">{line.packs}팩</td>
                  <td
                    className="num"
                    css={{ color: picks.length && picked < line.packs ? colors.danger : undefined }}
                  >
                    {picks.length ? `${picked}팩` : "—"}
                  </td>
                  <td className="num">{formatKRW(line.packPrice)}</td>
                  <td className="num">{formatKRW(line.packs * line.packPrice)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={4}>
                발주 금액 / 납품 금액
              </th>
              <td className="num">
                {formatKRW(amount.orderedSupply)} / {formatKRW(amount.deliveredSupply)}
              </td>
            </tr>
          </tfoot>
        </table>
      </TableScroll>

      {order.picks.length > 0 ? (
        <section aria-labelledby="picks-title" css={{ display: "grid", gap: 12 }}>
          <h2 id="picks-title" css={eyebrow}>
            피킹 묶음(FEFO)
          </h2>
          <ul css={ruledList}>
            {order.picks.map((pick) => (
              <li
                key={pick.id}
                css={{ padding: "12px 0", display: "flex", flexWrap: "wrap", gap: "4px 16px" }}
              >
                <strong>{pick.lotId === null ? "결품" : pick.location}</strong>
                <span>{ingredientOf(state, pick.ingredientId)?.name}</span>
                <span css={{ color: colors.muted }}>
                  {pick.pickedPacks ?? "–"} / {pick.packs}팩
                  {pick.expiresOn
                    ? ` · 유통기한 ${pick.expiresOn} (${expiryLabel(pick.expiresOn, today)})`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="history-title" css={{ display: "grid", gap: 12 }}>
        <h2 id="history-title" css={eyebrow}>
          진행 기록
        </h2>
        <ol css={ruledList}>
          {order.history.map((event) => (
            <li
              key={`${event.status}-${event.at}`}
              css={{ padding: "10px 0", display: "flex", gap: 16 }}
            >
              <time dateTime={event.at} css={{ color: colors.muted, minWidth: 120 }}>
                {formatDateTime(event.at)}
              </time>
              <span>{STATUS_LABEL[event.status]}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
