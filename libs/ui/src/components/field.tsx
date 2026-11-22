import { css } from "@emotion/react";
import { type InputHTMLAttributes, type SelectHTMLAttributes, useId } from "react";

import { colors, TOUCH } from "../tokens";
import { eyebrow } from "./primitives";

const control = css`
  width: 100%;
  min-height: ${TOUCH}px;
  padding: 8px 12px;
  border: 1px solid ${colors.lineStrong};
  border-radius: 0;
  background: ${colors.surface};
  color: ${colors.ink};
  &[aria-invalid="true"] {
    border-color: ${colors.danger};
  }
`;

interface BaseFieldProps {
  label: string;
  error?: string | undefined;
  hint?: string;
}

function useFieldIds(error: string | undefined, hint: string | undefined) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return { id, errorId, hintId, describedBy };
}

function Messages({
  error,
  hint,
  errorId,
  hintId,
}: {
  error?: string | undefined;
  hint?: string | undefined;
  errorId: string;
  hintId: string;
}) {
  return (
    <>
      {hint ? (
        <span id={hintId} css={{ color: colors.muted, fontSize: 14 }}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} css={{ color: colors.danger, fontSize: 14 }}>
          {error}
        </span>
      ) : null}
    </>
  );
}

const wrap = css`
  display: grid;
  gap: 6px;
`;

/** 레이블·힌트·오류가 연결된 입력칸(aria-invalid, aria-describedby) */
export function TextField({
  label,
  error,
  hint,
  type = "text",
  ...props
}: BaseFieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const ids = useFieldIds(error, hint);
  return (
    <div css={wrap}>
      <label htmlFor={ids.id} css={eyebrow}>
        {label}
      </label>
      <input
        id={ids.id}
        type={type}
        css={control}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        {...props}
      />
      <Messages error={error} hint={hint} errorId={ids.errorId} hintId={ids.hintId} />
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  children,
  ...props
}: BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const ids = useFieldIds(error, hint);
  return (
    <div css={wrap}>
      <label htmlFor={ids.id} css={eyebrow}>
        {label}
      </label>
      <select
        id={ids.id}
        css={control}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        {...props}
      >
        {children}
      </select>
      <Messages error={error} hint={hint} errorId={ids.errorId} hintId={ids.hintId} />
    </div>
  );
}
