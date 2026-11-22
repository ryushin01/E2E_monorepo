// 네이티브: Pressable. 웹 데모는 button.web.tsx(실제 <button>)
import { Pressable, type PressableStateCallbackType, StyleSheet, Text } from "react-native";

import type { ButtonProps, TabButtonProps } from "./button-types";
import { colors, family, TOUCH } from "./theme";

/** 외곽선 대문자 버튼(누르면 신호색으로 채워짐) */
export function Button({
  label,
  onPress,
  variant = "outline",
  icon,
  compact,
  hideLabel,
  disabled,
}: ButtonProps) {
  const color = (state: PressableStateCallbackType) =>
    disabled
      ? colors.muted
      : variant === "solid" || state.pressed
        ? colors.onLight
        : variant === "danger"
          ? colors.danger
          : variant === "ghost"
            ? colors.muted
            : colors.ink;
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      aria-disabled={disabled ?? false}
      onPress={disabled ? undefined : onPress}
      style={(state) => [
        styles.button,
        compact ? styles.compact : null,
        variant === "solid" ? styles.solid : null,
        variant === "ghost" ? styles.ghost : null,
        variant === "danger" ? styles.danger : null,
        state.pressed && !disabled ? styles.active : null,
        disabled ? styles.disabled : null,
      ]}
    >
      {(state) => (
        <Text style={[styles.text, { color: color(state) }]}>
          {icon}
          {hideLabel ? null : icon ? ` ${label}` : label}
        </Text>
      )}
    </Pressable>
  );
}

export function TabButton({ label, selected, icon, onPress }: TabButtonProps) {
  return (
    <Pressable
      role="tab"
      aria-selected={selected}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.tab}
    >
      {icon}
      <Text
        style={[
          styles.tabText,
          {
            color: selected ? colors.ink : colors.muted,
            borderColor: selected ? colors.signal : "transparent",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH,
    minWidth: TOUCH,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    justifyContent: "center",
    alignItems: "center",
  },
  compact: { paddingHorizontal: 10 },
  text: {
    fontFamily: family.display,
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  solid: { backgroundColor: colors.ink, borderColor: colors.ink },
  ghost: { borderColor: "transparent" },
  danger: { borderColor: colors.danger },
  active: { backgroundColor: colors.signal, borderColor: colors.signal },
  disabled: { backgroundColor: "transparent", borderColor: colors.line, borderStyle: "dashed" },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 60,
    paddingTop: 8,
  },
  tabText: {
    fontFamily: family.display,
    fontSize: 14,
    letterSpacing: 1.2,
    borderBottomWidth: 2,
    paddingBottom: 2,
  },
});
