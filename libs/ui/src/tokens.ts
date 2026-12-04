/**
 * 디자인 토큰(웹·React Native 공통).
 * 거의 검은 바탕에 따뜻한 크림색 글자, 압축된 대문자 제목과 세리프 부제, 가는 선으로 나눈 목록.
 * 대비: ink 16.9:1, muted 8.6:1, subtle 5.0:1 (모두 bg 기준, WCAG AA 4.5:1 이상)
 */
export const colors = {
  bg: "#050608",
  surface: "#0d0f13",
  surfaceRaised: "#15181d",
  ink: "#ece6dc",
  muted: "#aaa59d",
  subtle: "#8a867f",
  line: "rgba(236, 230, 220, 0.16)",
  lineStrong: "rgba(236, 230, 220, 0.68)",
  /** 신호색(프라이머리, 로고의 무한대 색): 진행·초점. bg 대비 7.4:1, 그 위 onLight 글자 7.4:1 */
  signal: "#00a6ed",
  warn: "#f2a65a",
  danger: "#ff7a6b",
  ok: "#8fd4a4",
  /** 밝은 바탕 위 글자 */
  onLight: "#050608",
} as const;

export const fonts = {
  /** 영문 대문자 제목·숫자. 한글은 시스템 고딕으로 떨어짐 */
  display: `"Barlow Condensed", "Arial Narrow", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`,
  serif: `"PT Serif", "AppleMyungjo", "Nanum Myeongjo", "Noto Serif KR", Georgia, serif`,
  body: `"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`,
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 40, xxl: 72 } as const;

export const motion = {
  /** 버튼·색 바뀜 */
  ease: "cubic-bezier(0.2, 0, 0, 1)",
  /** 화면 등장 */
  enter: "cubic-bezier(0.22, 1, 0.36, 1)",
  fast: "0.3s",
  slow: "1s",
} as const;

/** 터치 대상 최소 크기(권장 44px) */
export const TOUCH = 44;
