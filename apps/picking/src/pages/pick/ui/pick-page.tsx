import { css } from "@emotion/react";
import { useAppState, useAppStore } from "@eversync/data/react";
import { formatShortDate, localToday, STATUS_LABEL, summarizePicking } from "@eversync/domain";
import {
  Button,
  buttonStyle,
  card,
  colors,
  displayTitle,
  eyebrow,
  PageHeading,
  ruledList,
  StatusBadge,
  StatusMessage,
  usePageTitle,
} from "@eversync/ui";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

import { ingredientOf, storeName } from "@eversync/data";
import { PickLineControl } from "./pick-line-control";

const route = getRouteApi("/order");

export function PickPage() {
  const { id: orderId } = route.useSearch();
  const state = useAppState();
  const store = useAppStore();
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>({
    text: "",
    tone: "info",
  });
  const today = localToday();
  const order = state.orders.find((item) => item.id === orderId);
  usePageTitle(order ? `${order.id} 피킹` : "주문 없음", "피킹 태블릿");

  if (!order) {
    return (
      <div css={{ display: "grid", gap: 24 }}>
        <PageHeading
          eyebrow="Not found"
          title="주문 없음"
          lead={`${orderId} 주문을 찾을 수 없습니다.`}
          size="md"
        />
        <Link to="/" css={buttonStyle("outline")}>
          대기열로
        </Link>
      </div>
    );
  }

  const summary = summarizePicking(order.picks);
  const percent =
    summary.requestedPacks === 0
      ? 0
      : Math.round((summary.pickedPacks / summary.requestedPacks) * 100);
  const report = (ok: boolean, text: string, fail: string) =>
    setMessage(ok ? { text, tone: "info" } : { text: fail, tone: "error" });

  const complete = () => {
    const result = store.dispatch({ type: "completePicking", orderId: order.id });
    report(
      result.ok,
      "피킹을 마쳤습니다. 담은 만큼 창고 재고에서 뺐습니다.",
      result.ok ? "" : result.message,
    );
  };
  const ship = () => {
    const result = store.dispatch({ type: "ship", orderId: order.id });
    report(
      result.ok,
      `${storeName(state, order.storeId)} 주문을 출고했습니다.`,
      result.ok ? "" : result.message,
    );
  };

  return (
    <div css={{ display: "grid", gap: 32 }}>
      <Link to="/" css={[buttonStyle("ghost"), { justifySelf: "start", paddingInline: 4 }]}>
        <ArrowLeft size={18} aria-hidden="true" />
        대기열
      </Link>
      <PageHeading
        eyebrow={`${order.id} · 영업일 ${formatShortDate(order.serviceDate)}`}
        title={storeName(state, order.storeId)}
        size="md"
      >
        <StatusBadge status={order.status} />
      </PageHeading>

      <div
        css={css`
          display: grid;
          grid-template-columns: minmax(0, 1fr) 300px;
          gap: 40px;
          align-items: start;
          @media (max-width: 960px) {
            grid-template-columns: 1fr;
          }
        `}
      >
        <section aria-labelledby="pick-list-title">
          <h2 id="pick-list-title" css={[eyebrow, { marginBottom: 12 }]}>
            피킹 목록 · 창고 동선 순서
          </h2>
          <ol css={ruledList}>
            {order.picks.map((pick) => (
              <li key={pick.id}>
                <PickLineControl
                  orderId={order.id}
                  pick={pick}
                  ingredient={ingredientOf(state, pick.ingredientId)}
                  today={today}
                  editable={order.status === "picking"}
                  onError={(text) => setMessage({ text, tone: "error" })}
                />
              </li>
            ))}
          </ol>
        </section>

        <aside
          aria-labelledby="pick-summary-title"
          css={[
            card,
            css`
              position: sticky;
              top: 16px;
              display: grid;
              gap: 18px;
            `,
          ]}
        >
          <h2 id="pick-summary-title" css={eyebrow}>
            진행
          </h2>
          <p css={[displayTitle, { fontSize: 56, lineHeight: 1 }]}>
            {summary.doneLines}
            <span css={{ color: colors.muted }}> / {summary.totalLines}줄</span>
          </p>
          <div
            role="progressbar"
            aria-label="담은 팩 비율"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${summary.requestedPacks}팩 중 ${summary.pickedPacks}팩 담음`}
            css={{ height: 6, background: colors.line }}
          >
            <div
              css={{
                width: `${percent}%`,
                height: "100%",
                background: colors.signal,
                transition: "width 0.3s",
              }}
            />
          </div>
          <dl
            css={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: "6px 12px",
              fontSize: 15,
            }}
          >
            <dt css={{ color: colors.muted }}>요청</dt>
            <dd>{summary.requestedPacks}팩</dd>
            <dt css={{ color: colors.muted }}>담음</dt>
            <dd>{summary.pickedPacks}팩</dd>
            <dt css={{ color: colors.muted }}>결품</dt>
            <dd css={{ color: summary.shortPacks > 0 ? colors.danger : colors.ink }}>
              {summary.shortPacks}팩
            </dd>
          </dl>
          {order.status === "picking" ? (
            <>
              <Button
                variant="solid"
                onClick={complete}
                aria-disabled={!summary.complete}
                aria-describedby="complete-hint"
              >
                피킹 완료
              </Button>
              <p id="complete-hint" css={{ color: colors.muted, fontSize: 14 }}>
                {summary.complete
                  ? "결품은 정산에서 청구하지 않습니다."
                  : "모든 줄을 담아야 마칠 수 있습니다."}
              </p>
            </>
          ) : null}
          {order.status === "picked" ? (
            <Button variant="solid" onClick={ship}>
              출고 처리
            </Button>
          ) : null}
          {order.status !== "picking" && order.status !== "picked" ? (
            <p css={{ color: colors.muted, fontSize: 14 }}>
              {STATUS_LABEL[order.status]} 상태라 고칠 수 없습니다.
            </p>
          ) : null}
          <StatusMessage message={message.text} tone={message.tone} />
        </aside>
      </div>
    </div>
  );
}
