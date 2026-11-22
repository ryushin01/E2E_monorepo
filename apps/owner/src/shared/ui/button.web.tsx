// 웹 데모: react-native-web은 role="button"인 Pressable을 <button>으로, 그 안의 Text를 <div>로 그려
// HTML 규칙(<button> 안에는 문구 요소만)에 어긋나므로 웹에서는 실제 <button>과 <span>으로 그림. 모양은 web.css
import type { ButtonProps, TabButtonProps } from "./button-types";

export function Button({
  label,
  onPress,
  variant = "outline",
  icon,
  compact,
  hideLabel,
  disabled,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`rn-btn rn-btn--${variant}${compact ? " rn-btn--compact" : ""}`}
      aria-label={hideLabel ? label : undefined}
      aria-disabled={disabled ? true : undefined}
      onClick={() => {
        if (!disabled) onPress?.();
      }}
    >
      {icon}
      {hideLabel ? null : <span>{label}</span>}
    </button>
  );
}

export function TabButton({ label, selected, icon, onPress }: TabButtonProps) {
  return (
    <button type="button" role="tab" aria-selected={selected} className="rn-tab" onClick={onPress}>
      {icon}
      <span>{label}</span>
    </button>
  );
}
