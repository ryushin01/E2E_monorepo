import { ingredientOf } from "@eversync/data";
import { useAppState, useAppStore } from "@eversync/data/react";
import {
  expiryLabel,
  expiryStatus,
  formatAmount,
  localToday,
  sortByExpiry,
} from "@eversync/domain";
import { useState } from "react";
import { Text, View } from "react-native";

import { STORE_ID } from "../../../shared/model";
import {
  Announce,
  Button,
  ExpiryBadge,
  Heading,
  List,
  Row,
  SectionTitle,
  text,
} from "../../../shared/ui";

export function StockPage() {
  const state = useAppState();
  const store = useAppStore();
  const [message, setMessage] = useState("");
  const today = localToday();
  const lots = sortByExpiry(state.storeStock[STORE_ID] ?? []);
  const expired = lots.filter((lot) => expiryStatus(lot.expiresOn, today) === "expired");
  const usable = lots.filter((lot) => expiryStatus(lot.expiresOn, today) !== "expired");

  const discard = (lotId: string, name: string) => {
    const result = store.dispatch({ type: "discardStock", storeId: STORE_ID, lotId });
    setMessage(result.ok ? `${name} 묶음을 폐기했습니다.` : result.message);
  };

  const row = (lot: (typeof lots)[number]) => {
    const ingredient = ingredientOf(state, lot.ingredientId);
    const name = ingredient?.name ?? lot.ingredientId;
    const status = expiryStatus(lot.expiresOn, today);
    return (
      <Row
        key={lot.id}
        title={name}
        meta={`${ingredient ? formatAmount(lot.amount, ingredient.unit) : lot.amount} · 입고 ${lot.receivedOn}`}
        aside={
          <ExpiryBadge
            status={status}
            label={`${lot.expiresOn.slice(5).replace("-", ".")} · ${expiryLabel(lot.expiresOn, today)}`}
          />
        }
      >
        {status === "expired" ? (
          <View style={{ alignItems: "flex-start" }}>
            <Button label={`${name} 폐기`} variant="danger" onPress={() => discard(lot.id, name)} />
          </View>
        ) : null}
      </Row>
    );
  };

  return (
    <View>
      <Heading
        eyebrow="매장 재고 · 먼저 만료되는 순"
        title="Stock"
        lead="유통기한이 지난 재고는 발주 계산에서 빠집니다."
      />
      <Announce message={message} />
      {expired.length > 0 ? (
        <>
          <SectionTitle>유통기한 지남 · {expired.length}묶음</SectionTitle>
          <List label="유통기한이 지난 재고">{expired.map(row)}</List>
        </>
      ) : null}
      <SectionTitle>쓸 수 있는 재고 · {usable.length}묶음</SectionTitle>
      {usable.length === 0 ? (
        <Text style={text.muted}>재고가 없습니다. 납품을 받으면 여기에 쌓입니다.</Text>
      ) : (
        <List label="쓸 수 있는 재고">{usable.map(row)}</List>
      )}
    </View>
  );
}
