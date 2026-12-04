import { colors, fonts, TOUCH } from "@eversync/ui/tokens";
import { Platform, StyleSheet } from "react-native";

export { colors, TOUCH };

/** 웹에서는 저장소에 든 글꼴(Barlow Condensed·PT Serif), 네이티브는 시스템 글꼴 */
export const family = {
  display: Platform.select({ web: fonts.display, default: undefined }),
  serif: Platform.select({ web: fonts.serif, default: undefined }),
  body: Platform.select({ web: fonts.body, default: undefined }),
};

export const text = StyleSheet.create({
  eyebrow: {
    fontFamily: family.display,
    fontSize: 13,
    letterSpacing: 1.3,
    textTransform: "uppercase",
    color: colors.muted,
  },
  display: {
    fontFamily: family.display,
    fontWeight: "600",
    textTransform: "uppercase",
    color: colors.ink,
    letterSpacing: 0.5,
  },
  body: {
    fontFamily: family.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
  muted: {
    fontFamily: family.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
  lead: {
    fontFamily: family.serif,
    // 한글 문장이라 기울이지 않음(웹 허브의 font-synthesis: none과 같은 모양)
    fontSize: 19,
    lineHeight: 28,
    color: colors.muted,
  },
});
