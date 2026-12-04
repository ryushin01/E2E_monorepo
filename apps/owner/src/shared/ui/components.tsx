import type { ExpiryStatus } from "@eversync/domain";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, family, text } from "./theme";

export function Heading({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
}) {
  return (
    <View style={styles.heading}>
      <Text style={text.eyebrow}>{eyebrow}</Text>
      <Text role="heading" aria-level={1} style={[text.display, styles.title]}>
        {title}
      </Text>
      {lead ? <Text style={text.lead}>{lead}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text role="heading" aria-level={2} style={[text.eyebrow, styles.sectionTitle]}>
      {children}
    </Text>
  );
}

const EXPIRY_COLOR: Record<ExpiryStatus, string> = {
  expired: colors.danger,
  today: colors.danger,
  soon: colors.warn,
  ok: colors.muted,
};

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function ExpiryBadge({ status, label }: { status: ExpiryStatus; label: string }) {
  return <Badge label={label} color={EXPIRY_COLOR[status]} />;
}

/** 구분선 목록의 한 줄 */
export function Row({
  title,
  meta,
  aside,
  children,
}: {
  title: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <View role="listitem" style={styles.row}>
      <View style={styles.rowMain}>
        <View style={styles.rowText}>
          <Text style={[text.display, styles.rowTitle]}>{title}</Text>
          {meta ? <Text style={[text.eyebrow, styles.rowMeta]}>{meta}</Text> : null}
        </View>
        {aside ? <View style={styles.rowAside}>{aside}</View> : null}
      </View>
      {children}
    </View>
  );
}

export function List({ children, label }: { children: ReactNode; label: string }) {
  return (
    <View role="list" aria-label={label} style={styles.list}>
      {children}
    </View>
  );
}

/** 화면 전환 없이 바뀌는 안내 */
export function Announce({ message, tone = "info" }: { message: string; tone?: "info" | "error" }) {
  return (
    <Text
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      style={[text.body, { color: tone === "error" ? colors.danger : colors.ok, minHeight: 24 }]}
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 12, paddingTop: 8, paddingBottom: 20 },
  title: { fontSize: 72, lineHeight: 64, paddingTop: 6 },
  sectionTitle: { marginTop: 28, marginBottom: 10 },
  badge: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" },
  badgeText: { fontFamily: family.display, fontSize: 13, letterSpacing: 1 },
  list: { borderTopWidth: 1, borderColor: colors.line },
  row: { borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 14, gap: 10 },
  rowMain: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { fontSize: 24, lineHeight: 27 },
  rowMeta: { fontSize: 12, lineHeight: 18, textTransform: "none" },
  rowAside: { alignItems: "flex-end" },
});
