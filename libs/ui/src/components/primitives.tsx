import { css } from "@emotion/react";
import type { ExpiryStatus, OrderStatus } from "@eversync/domain";
import { STATUS_LABEL } from "@eversync/domain";
import { type ButtonHTMLAttributes, type ReactNode, useEffect } from "react";

import { colors, fonts, motion, TOUCH } from "../tokens";

/** 대문자·자간 넓은 작은 머리글(레퍼런스의 캡션 느낌) */
export const eyebrow = css`
  font-family: ${fonts.display};
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${colors.muted};
`;

export const displayTitle = css`
  font-family: ${fonts.display};
  font-weight: 600;
  line-height: 0.86;
  letter-spacing: 0.01em;
  text-transform: uppercase;
  color: ${colors.ink};
`;

export const serifLead = css`
  font-family: ${fonts.serif};
  font-style: italic;
  /* 한글은 가짜 기울임 없이 바로 세움(라틴 글자만 이탤릭) */
  font-synthesis: none;
  color: ${colors.muted};
`;

export type ButtonVariant = "outline" | "solid" | "ghost" | "danger";

const buttonBase = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: ${TOUCH}px;
  min-width: ${TOUCH}px;
  padding: 10px 22px;
  border: 1px solid ${colors.lineStrong};
  border-radius: 0;
  background: transparent;
  color: ${colors.ink};
  font-family: ${fonts.display};
  font-size: 15px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color ${motion.fast} ${motion.ease},
    color ${motion.fast} ${motion.ease},
    border-color ${motion.fast} ${motion.ease},
    transform 0.15s ${motion.ease};
  &:hover {
    background: ${colors.ink};
    border-color: ${colors.ink};
    color: ${colors.onLight};
  }
  &:active {
    transform: translateY(1px);
  }
`;

/** 변형 스타일 뒤에 붙여 어떤 변형이든 같은 비활성 모양(대비 유지) */
const buttonDisabled = css`
  &:disabled,
  &[aria-disabled="true"] {
    cursor: not-allowed;
    background: transparent;
    color: ${colors.muted};
    border-color: ${colors.line};
    border-style: dashed;
  }
`;

const variants: Record<ButtonVariant, ReturnType<typeof css>> = {
  outline: css``,
  solid: css`
    background: ${colors.ink};
    border-color: ${colors.ink};
    color: ${colors.onLight};
    &:hover {
      background: ${colors.signal};
      border-color: ${colors.signal};
    }
  `,
  ghost: css`
    border-color: transparent;
    color: ${colors.muted};
    &:hover {
      background: transparent;
      border-color: ${colors.line};
      color: ${colors.ink};
    }
  `,
  danger: css`
    border-color: ${colors.danger};
    color: ${colors.danger};
    &:hover {
      background: ${colors.danger};
      border-color: ${colors.danger};
      color: ${colors.onLight};
    }
  `,
};

export function buttonStyle(variant: ButtonVariant = "outline") {
  return [buttonBase, variants[variant], buttonDisabled];
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = "outline", type = "button", ...props }: ButtonProps) {
  // eslint 규칙(react/button-has-type)과 같은 이유로 type 기본값을 button으로 둠
  return <button type={type} css={buttonStyle(variant)} {...props} />;
}

const badge = css`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border: 1px solid currentColor;
  font-family: ${fonts.display};
  font-size: 13px;
  letter-spacing: 0.08em;
  white-space: nowrap;
`;

const STATUS_COLOR: Record<OrderStatus, string> = {
  submitted: colors.signal,
  picking: colors.warn,
  picked: colors.warn,
  shipped: colors.ink,
  delivered: colors.ok,
  settled: colors.muted,
  cancelled: colors.muted,
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span css={[badge, { color: STATUS_COLOR[status] }]}>{STATUS_LABEL[status]}</span>;
}

const EXPIRY_COLOR: Record<ExpiryStatus, string> = {
  expired: colors.danger,
  today: colors.danger,
  soon: colors.warn,
  ok: colors.muted,
};

export function ExpiryBadge({ status, children }: { status: ExpiryStatus; children: ReactNode }) {
  return <span css={[badge, { color: EXPIRY_COLOR[status] }]}>{children}</span>;
}

interface PageHeadingProps {
  eyebrow?: string;
  title: string;
  lead?: ReactNode;
  /** 제목 크기 단계 */
  size?: "xl" | "lg" | "md";
  children?: ReactNode;
}

const sizes = {
  xl: "clamp(64px, 14vw, 156px)",
  lg: "clamp(40px, 7vw, 88px)",
  md: "clamp(30px, 4.5vw, 52px)",
};

export function PageHeading({
  eyebrow: kicker,
  title,
  lead,
  size = "lg",
  children,
}: PageHeadingProps) {
  return (
    <header
      className="eversync-enter"
      css={css`
        display: grid;
        justify-items: start;
        gap: 14px;
        padding-block: 8px 28px;
      `}
    >
      {kicker ? <p css={eyebrow}>{kicker}</p> : null}
      <h1 css={[displayTitle, { fontSize: sizes[size] }]}>{title}</h1>
      {lead ? <p css={[serifLead, { fontSize: "clamp(17px, 2vw, 22px)" }]}>{lead}</p> : null}
      {children}
    </header>
  );
}

/** 화면마다 다른 <title> */
export function usePageTitle(title: string, app: string) {
  useEffect(() => {
    document.title = `${title} · ${app} · EverSync`;
  }, [title, app]);
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div
      css={css`
        display: grid;
        gap: 6px;
        padding: 18px 0;
        border-top: 1px solid ${colors.line};
      `}
    >
      <dt css={eyebrow}>{label}</dt>
      <dd css={[displayTitle, { fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1 }]}>{value}</dd>
      {hint ? <dd css={{ color: colors.muted, fontSize: 14 }}>{hint}</dd> : null}
    </div>
  );
}

/** 화면 전환 없이 바뀌는 안내(낭독기가 읽음) */
export function StatusMessage({
  message,
  tone = "info",
}: {
  message: string;
  tone?: "info" | "error";
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      css={css`
        min-height: 1.6em;
        color: ${tone === "error" ? colors.danger : colors.ok};
        font-size: 15px;
      `}
    >
      {message}
    </p>
  );
}

/** 구분선으로 나눈 목록(레퍼런스의 장소 목록 구도) */
export const ruledList = css`
  display: grid;
  border-top: 1px solid ${colors.line};
  & > li {
    border-bottom: 1px solid ${colors.line};
  }
`;

export const card = css`
  background: ${colors.surface};
  border: 1px solid ${colors.line};
  padding: 20px;
`;

interface RuledRowProps {
  title: ReactNode;
  meta?: ReactNode;
  /** 오른쪽 끝(상태·버튼 등) */
  aside?: ReactNode;
  children?: ReactNode;
}

/** 구분선 목록의 한 줄: 큰 압축 대문자 제목 + 작은 대문자 설명(레퍼런스의 장소 목록) */
export function RuledRow({ title, meta, aside, children }: RuledRowProps) {
  return (
    <div
      css={css`
        display: grid;
        grid-template-columns: 1fr auto;
        align-items: center;
        gap: 6px 16px;
        padding: 16px 0 14px;
      `}
    >
      <div css={{ display: "grid", gap: 4, minWidth: 0 }}>
        <span css={[displayTitle, { fontSize: "clamp(22px, 2.6vw, 26px)", lineHeight: 1.1 }]}>
          {title}
        </span>
        {meta ? <span css={[eyebrow, { fontSize: 12, textTransform: "none" }]}>{meta}</span> : null}
      </div>
      {aside ? <div css={{ justifySelf: "end" }}>{aside}</div> : null}
      {children ? <div css={{ gridColumn: "1 / -1" }}>{children}</div> : null}
    </div>
  );
}

/** 데이터 표: 가는 가로줄, 대문자 머리글, 숫자 오른쪽 정렬(.num) */
export const dataTable = css`
  width: 100%;
  font-size: 15px;
  caption {
    ${eyebrow};
    text-align: left;
    padding-bottom: 12px;
  }
  th,
  td {
    padding: 12px 10px;
    border-bottom: 1px solid ${colors.line};
    text-align: left;
    vertical-align: middle;
  }
  thead th {
    ${eyebrow};
    font-size: 12px;
    border-bottom-color: ${colors.lineStrong};
  }
  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  tbody tr:hover {
    background: ${colors.surface};
  }
`;

/** 넓은 표를 좁은 화면에서 가로로 밀어 보게 함(키보드로도 스크롤) */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} css={{ overflowX: "auto" }}>
      {children}
    </div>
  );
}
