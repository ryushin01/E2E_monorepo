import { useAppStore } from "@eversync/data/react";
import { Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { DEMO, HUB_URL } from "../shared/config";
import { Button, colors, Icons, Logo, TabButton, text, TOUCH } from "../shared/ui";

const TABS = [
  { to: "/", label: "발주", icon: Icons.ShoppingBasket, title: "발주 계산" },
  { to: "/stock", label: "재고", icon: Icons.Package, title: "매장 재고" },
  { to: "/orders", label: "주문", icon: Icons.ClipboardList, title: "발주 내역" },
] as const;

/** 공개 데모 안내와 데이터 초기화(확인 한 번 더) */
function DemoBar() {
  const store = useAppStore();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <View role="region" aria-label="데모 안내" style={styles.demo}>
      <Text style={[text.muted, { textAlign: "center" }]}>
        <Text style={{ color: colors.signal, fontWeight: "600" }}>공개 데모</Text> · 가상 데이터, 이
        브라우저에만 저장
      </Text>
      <View style={styles.demoActions}>
        {confirming ? (
          <>
            <Text style={text.muted}>처음 상태로 되돌릴까요?</Text>
            <Button
              label="되돌리기"
              variant="danger"
              compact
              onPress={() => {
                store.reset();
                setConfirming(false);
                setMessage("데모 데이터를 처음 상태로 되돌렸습니다.");
              }}
            />
            <Button label="취소" variant="ghost" compact onPress={() => setConfirming(false)} />
          </>
        ) : (
          <Button
            label="데이터 초기화"
            variant="ghost"
            compact
            onPress={() => {
              setMessage("");
              setConfirming(true);
            }}
          />
        )}
      </View>
      <Text role="status" style={[text.muted, { color: colors.ok }]}>
        {message}
      </Text>
    </View>
  );
}

export function RootLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  // 새로 고침하면 정적 호스팅이 끝에 /를 붙이므로(…/stock/) 떼고 비교
  const path = pathname.replace(/\/+$/, "");
  const current = TABS.find((tab) => tab.to !== "/" && path.endsWith(tab.to)) ?? TABS[0];

  useEffect(() => {
    if (Platform.OS === "web") document.title = `${current.title} · 점주 앱 · EverSync`;
  }, [current.title]);

  return (
    <View style={styles.root}>
      {DEMO ? <DemoBar /> : null}
      <View role="banner" style={styles.header}>
        <Pressable
          role="link"
          accessibilityLabel="EverSync 첫 화면"
          onPress={() => {
            if (Platform.OS === "web") window.location.assign(HUB_URL);
          }}
          style={styles.brand}
        >
          <Logo size={20} />
          <Text style={[text.display, { fontSize: 22 }]}>EverSync</Text>
        </Pressable>
        <Text style={text.eyebrow}>Owner · 한끼 성수점</Text>
      </View>
      {/* 본문만 스크롤하므로, 안에 버튼이 하나도 없을 때도 키보드로 스크롤하도록 초점을 받게 함(WCAG 2.1.1) */}
      <ScrollView
        role="main"
        nativeID="main"
        focusable
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <Outlet />
      </ScrollView>
      <View role="navigation" aria-label="점주 메뉴" style={styles.tabbar}>
        <View role="tablist" style={styles.tabs}>
          {TABS.map((tab) => {
            const selected = tab.to === current.to;
            const Icon = tab.icon;
            return (
              <TabButton
                key={tab.to}
                label={tab.label}
                selected={selected}
                icon={<Icon size={22} color={selected ? colors.ink : colors.muted} aria-hidden />}
                onPress={() => void navigate({ to: tab.to })}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function NotFound() {
  const navigate = useNavigate();
  return (
    <View style={{ gap: 16 }}>
      <Text role="heading" aria-level={1} style={[text.display, { fontSize: 56 }]}>
        없는 화면
      </Text>
      <Text style={text.muted}>주소를 다시 확인해 주세요.</Text>
      <View style={{ alignItems: "flex-start" }}>
        <Button label="발주로" onPress={() => void navigate({ to: "/" })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, maxWidth: 560, width: "100%", alignSelf: "center" },
  demo: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: "center",
    gap: 2,
  },
  demoActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: TOUCH },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48 },
  tabbar: { borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.bg },
  tabs: { flexDirection: "row" },
});
