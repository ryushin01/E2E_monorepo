import type { ReactNode } from "react";

export type ButtonVariant = "outline" | "solid" | "ghost" | "danger";

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode;
  compact?: boolean;
  /** 아이콘만 보이고 label은 낭독기용 이름으로만 씀 */
  hideLabel?: boolean;
  /** 비활성도 초점은 받게 aria-disabled로 알림 */
  disabled?: boolean;
}

export interface TabButtonProps {
  label: string;
  selected: boolean;
  icon: ReactNode;
  onPress: () => void;
}
