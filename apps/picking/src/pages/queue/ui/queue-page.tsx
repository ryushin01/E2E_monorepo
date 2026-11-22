import { useAppState, useAppStore } from "@e2e/data/react";
import { formatShortDate, localToday, summarizePicking, type Order } from "@e2e/domain";
import {
  Button,
  buttonStyle,
  colors,
  eyebrow,
  PageHeading,
  RuledRow,
  ruledList,
  StatusMessage,
  usePageTitle,
} from "@e2e/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { byServiceDate, orderPacks, storeName } from "@e2e/data";

function Section({
  id,
  title,
  empty,
  children,
}: {
  id: string;
  title: string;
  empty: string;
  children: ReactNode[];
}) {
  return (
    <section aria-labelledby={id} css={{ display: "grid", gap: 14 }}>
      <h2 id={id} css={eyebrow}>
        {title} <span css={{ color: colors.ink }}>{children.length}</span>
      </h2>
      {children.length === 0 ? (
        <p css={{ color: colors.muted, paddingBlock: 12, borderTop: `1px solid ${colors.line}` }}>
          {empty}
        </p>
      ) : (
        <ul css={ruledList}>{children}</ul>
      )}
    </section>
  );
}

export function QueuePage() {
  usePageTitle("피킹 대기열", "피킹 태블릿");
  const state = useAppState();
  const store = useAppStore();
  const navigate = useNavigate();
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>({
    text: "",
    tone: "info",
  });
  const today = localToday();
  const sorted = [...state.orders].sort(byServiceDate);
  const of = (status: Order["status"]) => sorted.filter((order) => order.status === status);
  const meta = (order: Order) =>
    `${order.id} · 영업일 ${formatShortDate(order.serviceDate)} · ${order.lines.length}품목 ${orderPacks(order)}팩`;

  const start = (order: Order) => {
    const result = store.dispatch({ type: "startPicking", orderId: order.id });
    if (!result.ok) return setMessage({ text: result.message, tone: "error" });
    void navigate({ to: "/orders/$orderId", params: { orderId: order.id } });
  };
  const ship = (order: Order) => {
    const result = store.dispatch({ type: "ship", orderId: order.id });
    setMessage(
      result.ok
        ? { text: `${storeName(state, order.storeId)} ${order.id}를 출고했습니다.`, tone: "info" }
        : { text: result.message, tone: "error" },
    );
  };

  return (
    <div css={{ display: "grid", gap: 48 }}>
      <PageHeading
        eyebrow={`Warehouse · ${formatShortDate(today)}`}
        title="Picking"
        lead="먼저 만료되는 묶음부터, 창고 동선 순서대로 담습니다."
      />
      <StatusMessage message={message.text} tone={message.tone} />

      <Section id="q-submitted" title="접수된 발주" empty="새로 들어온 발주가 없습니다.">
        {of("submitted").map((order) => (
          <li key={order.id}>
            <RuledRow
              title={storeName(state, order.storeId)}
              meta={meta(order)}
              aside={
                <Button variant="solid" onClick={() => start(order)}>
                  피킹 시작<span className="visually-hidden"> · {order.id}</span>
                </Button>
              }
            />
          </li>
        ))}
      </Section>

      <Section id="q-picking" title="피킹 중" empty="담고 있는 주문이 없습니다.">
        {of("picking").map((order) => {
          const summary = summarizePicking(order.picks);
          return (
            <li key={order.id}>
              <RuledRow
                title={storeName(state, order.storeId)}
                meta={`${meta(order)} · ${summary.doneLines}/${summary.totalLines}줄 담음`}
                aside={
                  <Link
                    to="/orders/$orderId"
                    params={{ orderId: order.id }}
                    css={buttonStyle("outline")}
                  >
                    이어서 담기<span className="visually-hidden"> · {order.id}</span>
                  </Link>
                }
              />
            </li>
          );
        })}
      </Section>

      <Section id="q-picked" title="출고 대기" empty="출고를 기다리는 주문이 없습니다.">
        {of("picked").map((order) => (
          <li key={order.id}>
            <RuledRow
              title={storeName(state, order.storeId)}
              meta={meta(order)}
              aside={
                <Button variant="solid" onClick={() => ship(order)}>
                  출고 처리<span className="visually-hidden"> · {order.id}</span>
                </Button>
              }
            />
          </li>
        ))}
      </Section>

      <Section id="q-shipped" title="출고됨 · 납품 대기" empty="배송 중인 주문이 없습니다.">
        {of("shipped").map((order) => (
          <li key={order.id}>
            <RuledRow
              title={storeName(state, order.storeId)}
              meta={meta(order)}
              aside={
                <Link
                  to="/orders/$orderId"
                  params={{ orderId: order.id }}
                  css={buttonStyle("ghost")}
                >
                  내역<span className="visually-hidden"> · {order.id}</span>
                </Link>
              }
            />
          </li>
        ))}
      </Section>
    </div>
  );
}
