import { useAppState, useAppStore } from "@eversync/data/react";
import {
  addDays,
  formatAmount,
  formatKRW,
  formatShortDate,
  localToday,
  planOrder,
  type SalesPlanEntry,
  toOrderLines,
} from "@eversync/domain";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { STORE_ID } from "../../../shared/model";
import {
  Announce,
  Button,
  colors,
  family,
  Heading,
  Icons,
  List,
  Row,
  SectionTitle,
  text,
  TOUCH,
} from "../../../shared/ui";

const MAX = 9999;

/** 입력 문자열을 판매 예정 개수로. 숫자만 남기고 0~9999 사이인지 봄 */
export function parseQuantity(raw: string): { value: number; error: string | null } {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits === "") return { value: 0, error: null };
  const value = Number(digits);
  if (value > MAX) return { value: MAX, error: `${MAX}개 이하로 입력하세요` };
  return { value, error: null };
}

export function PlanPage() {
  const state = useAppState();
  const store = useAppStore();
  const navigate = useNavigate();
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>({
    text: "",
    tone: "info",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const today = localToday();
  const serviceDate = addDays(today, 1);
  const saved = state.salesPlans[STORE_ID] ?? [];
  const quantityOf = (menuId: string) =>
    saved.find((entry) => entry.menuId === menuId)?.quantity ?? 0;

  const setQuantity = (menuId: string, quantity: number) => {
    const entries: SalesPlanEntry[] = state.menus.map((menu) => ({
      menuId: menu.id,
      quantity: menu.id === menuId ? quantity : quantityOf(menu.id),
    }));
    store.dispatch({ type: "savePlan", storeId: STORE_ID, entries });
    setMessage({ text: "", tone: "info" });
  };

  const plan = planOrder({
    plan: saved,
    menus: state.menus,
    ingredients: state.ingredients,
    stock: state.storeStock[STORE_ID] ?? [],
    serviceDate,
  });
  const lines = toOrderLines(plan);
  const servings = saved.reduce((sum, entry) => sum + entry.quantity, 0);

  const submit = () => {
    const result = store.dispatch({ type: "placeOrder", storeId: STORE_ID, serviceDate, lines });
    if (!result.ok) return setMessage({ text: result.message, tone: "error" });
    setMessage({
      text: `발주 ${store.getState().orders[0]?.id ?? ""}를 넣었습니다. 창고 피킹을 기다립니다.`,
      tone: "info",
    });
  };

  return (
    <View>
      <Heading
        eyebrow={`내일 영업 · ${formatShortDate(serviceDate)}`}
        title="Order"
        lead="내일 팔 만큼만 사고, 먼저 상할 것부터 씁니다."
      />

      <SectionTitle>판매 예정 · 메뉴 {state.menus.length}개</SectionTitle>
      <List label="메뉴별 판매 예정 개수">
        {state.menus.map((menu) => {
          const quantity = quantityOf(menu.id);
          const label = `${menu.name} 판매 예정 개수`;
          return (
            <Row
              key={menu.id}
              title={menu.name}
              meta={`재료 ${menu.recipe.length}가지`}
              aside={
                <View style={styles.stepper}>
                  <Button
                    label={`${menu.name} 1개 줄이기`}
                    hideLabel
                    compact
                    icon={<Icons.Minus size={18} color={colors.ink} aria-hidden />}
                    disabled={quantity <= 0}
                    onPress={() => setQuantity(menu.id, Math.max(0, quantity - 1))}
                  />
                  <TextInput
                    aria-label={label}
                    inputMode="numeric"
                    value={String(quantity)}
                    onChangeText={(raw) => {
                      const parsed = parseQuantity(raw);
                      setErrors((prev) => ({ ...prev, [menu.id]: parsed.error ?? "" }));
                      setQuantity(menu.id, parsed.value);
                    }}
                    selectTextOnFocus
                    style={styles.input}
                  />
                  <Button
                    label={`${menu.name} 1개 늘리기`}
                    hideLabel
                    compact
                    icon={<Icons.Plus size={18} color={colors.ink} aria-hidden />}
                    disabled={quantity >= MAX}
                    onPress={() => setQuantity(menu.id, Math.min(MAX, quantity + 1))}
                  />
                </View>
              }
            >
              {errors[menu.id] ? (
                <Text role="alert" style={[text.muted, { color: colors.danger }]}>
                  {errors[menu.id]}
                </Text>
              ) : null}
            </Row>
          );
        })}
      </List>

      <SectionTitle>계산한 발주 · 안전 재고 10% 포함</SectionTitle>
      {plan.lines.length === 0 ? (
        <Text style={text.muted}>판매 예정 개수를 넣으면 필요한 식자재가 여기에 계산됩니다.</Text>
      ) : (
        <List label="식자재별 필요량과 발주">
          {plan.lines.map((line) => {
            const unit = line.ingredient.unit;
            const notes = [
              `필요 ${formatAmount(line.required, unit)}`,
              `쓸 수 있는 재고 ${formatAmount(line.usable, unit)}`,
            ];
            if (line.expiringBeforeService > 0)
              notes.push(`영업일 전 만료 ${formatAmount(line.expiringBeforeService, unit)}`);
            return (
              <Row
                key={line.ingredient.id}
                title={line.ingredient.name}
                meta={notes.join(" · ")}
                aside={
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={[
                        text.display,
                        { fontSize: 26, color: line.packs > 0 ? colors.signal : colors.muted },
                      ]}
                    >
                      {line.packs > 0 ? `${line.packs}팩` : "충분"}
                    </Text>
                    {line.packs > 0 ? (
                      <Text style={text.muted}>{line.ingredient.packLabel}</Text>
                    ) : null}
                  </View>
                }
              />
            );
          })}
        </List>
      )}

      <View style={styles.total}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={text.eyebrow}>
            {servings}인분 · {lines.length}품목 {plan.totalPacks}팩
          </Text>
          <Text style={[text.display, { fontSize: 34 }]}>{formatKRW(plan.totalCost)}</Text>
          <Text style={text.muted}>공급가(부가세 별도)</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Button label="발주 넣기" variant="solid" disabled={lines.length === 0} onPress={submit} />
        {message.text && message.tone === "info" ? (
          <Button label="주문 보기" onPress={() => void navigate({ to: "/orders" })} />
        ) : null}
      </View>
      {lines.length === 0 ? (
        <Text style={text.muted}>
          {servings === 0
            ? "판매 예정 개수를 넣어 주세요."
            : "지금 재고로 충분해 발주할 것이 없습니다."}
        </Text>
      ) : null}
      <Announce message={message.text} tone={message.tone} />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  input: {
    width: 64,
    minHeight: TOUCH,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    color: colors.ink,
    textAlign: "center",
    fontFamily: family.display,
    fontSize: 20,
    backgroundColor: colors.surface,
  },
  total: {
    marginTop: 28,
    paddingTop: 18,
    borderTopWidth: 1,
    borderColor: colors.lineStrong,
    flexDirection: "row",
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16, marginBottom: 8 },
});
