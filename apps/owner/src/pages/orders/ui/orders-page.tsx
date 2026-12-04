import { ingredientOf } from "@eversync/data";
import { useAppState, useAppStore } from "@eversync/data/react";
import {
  calculateOrderAmount,
  formatKRW,
  formatShortDate,
  type Order,
  STATUS_FLOW,
  STATUS_LABEL,
  statusStep,
} from "@eversync/domain";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { STORE_ID } from "../../../shared/model";
import {
  Announce,
  Badge,
  Button,
  colors,
  Heading,
  List,
  Row,
  SectionTitle,
  text,
} from "../../../shared/ui";

/** 발주 → 정산 여섯 단계 중 어디까지 왔는지 */
function Steps({ order }: { order: Order }) {
  const step = statusStep(order.status);
  return (
    <View
      role="progressbar"
      aria-label="진행 단계"
      aria-valuemin={1}
      aria-valuemax={STATUS_FLOW.length}
      aria-valuenow={step + 1}
      aria-valuetext={`${STATUS_FLOW.length}단계 중 ${step + 1}단계 · ${STATUS_LABEL[order.status]}`}
      style={styles.steps}
    >
      {STATUS_FLOW.map((status, index) => (
        <View
          key={status}
          style={[styles.step, { backgroundColor: index <= step ? colors.signal : colors.line }]}
        />
      ))}
    </View>
  );
}

export function OrdersPage() {
  const state = useAppState();
  const store = useAppStore();
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>({
    text: "",
    tone: "info",
  });
  const orders = state.orders.filter((order) => order.storeId === STORE_ID);
  const active = orders.filter((order) => !["settled", "cancelled"].includes(order.status));
  const done = orders.filter((order) => ["settled", "cancelled"].includes(order.status));

  const receive = (order: Order) => {
    const result = store.dispatch({ type: "receive", orderId: order.id });
    setMessage(
      result.ok
        ? { text: `${order.id} 납품을 받았습니다. 매장 재고에 들어갔습니다.`, tone: "info" }
        : { text: result.message, tone: "error" },
    );
  };
  const cancel = (order: Order) => {
    const result = store.dispatch({ type: "cancelOrder", orderId: order.id });
    setMessage(
      result.ok
        ? { text: `${order.id} 발주를 취소했습니다.`, tone: "info" }
        : { text: result.message, tone: "error" },
    );
  };

  const row = (order: Order) => {
    const amount = calculateOrderAmount(order, state.ingredients);
    const items = order.lines
      .map(
        (line) =>
          `${ingredientOf(state, line.ingredientId)?.name ?? line.ingredientId} ${line.packs}`,
      )
      .join(", ");
    const shipped = ["shipped", "delivered", "settled"].includes(order.status);
    return (
      <Row
        key={order.id}
        title={order.id}
        meta={`영업일 ${formatShortDate(order.serviceDate)} · ${shipped ? `납품 ${formatKRW(amount.deliveredSupply)}` : `발주 ${formatKRW(amount.orderedSupply)}`}`}
        aside={
          <Badge
            label={STATUS_LABEL[order.status]}
            color={order.status === "shipped" ? colors.signal : colors.muted}
          />
        }
      >
        {order.status !== "cancelled" ? <Steps order={order} /> : null}
        <Text style={text.muted}>{items}</Text>
        {order.status === "shipped" ? (
          <View style={{ alignItems: "flex-start" }}>
            <Button
              label={`${order.id} 납품 받기(검수)`}
              variant="solid"
              onPress={() => receive(order)}
            />
          </View>
        ) : null}
        {order.status === "submitted" ? (
          <View style={{ alignItems: "flex-start" }}>
            <Button label={`${order.id} 발주 취소`} variant="ghost" onPress={() => cancel(order)} />
          </View>
        ) : null}
      </Row>
    );
  };

  return (
    <View>
      <Heading
        eyebrow="한끼 성수점 · 발주 내역"
        title="Orders"
        lead="창고가 담아 보낸 것만 받고, 받은 만큼만 정산됩니다."
      />
      <Announce message={message.text} tone={message.tone} />
      <SectionTitle>진행 중 · {active.length}건</SectionTitle>
      {active.length === 0 ? (
        <Text style={text.muted}>진행 중인 발주가 없습니다.</Text>
      ) : (
        <List label="진행 중인 발주">{active.map(row)}</List>
      )}
      <SectionTitle>끝난 발주 · {done.length}건</SectionTitle>
      {done.length === 0 ? (
        <Text style={text.muted}>아직 없습니다.</Text>
      ) : (
        <List label="끝난 발주">{done.map(row)}</List>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", gap: 4 },
  step: { flex: 1, height: 4 },
});
