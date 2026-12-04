import { byServiceDate } from "@eversync/data";
import { useAppState } from "@eversync/data/react";
import { orderStatusSchema, STATUS_LABEL } from "@eversync/domain";
import { PageHeading, SelectField, usePageTitle } from "@eversync/ui";
import { getRouteApi, useNavigate } from "@tanstack/react-router";

import { OrderTable } from "../../../widgets/order-table";

const route = getRouteApi("/orders");

export function OrdersPage() {
  usePageTitle("발주 목록", "유통사 어드민");
  const state = useAppState();
  const { status } = route.useSearch();
  const navigate = useNavigate();
  const orders = [...state.orders]
    .filter((order) => !status || order.status === status)
    .sort(byServiceDate)
    .reverse();

  return (
    <div css={{ display: "grid", gap: 32 }}>
      <PageHeading
        eyebrow="Orders"
        title="발주"
        lead="모든 매장의 발주를 상태별로 봅니다."
        size="md"
      />
      <div css={{ maxWidth: 280 }}>
        <SelectField
          label="상태"
          value={status ?? ""}
          onChange={(event) => {
            const parsed = orderStatusSchema.safeParse(event.target.value);
            void navigate({ to: "/orders", search: parsed.success ? { status: parsed.data } : {} });
          }}
        >
          <option value="">전체</option>
          {orderStatusSchema.options.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABEL[option]}
            </option>
          ))}
        </SelectField>
      </div>
      {orders.length === 0 ? (
        <p role="status">조건에 맞는 발주가 없습니다.</p>
      ) : (
        <OrderTable state={state} orders={orders} caption={`발주 ${orders.length}건`} />
      )}
    </div>
  );
}
