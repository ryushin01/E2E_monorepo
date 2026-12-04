import { css } from "@emotion/react";
import { useAppStore } from "@eversync/data/react";
import { RotateCcw } from "lucide-react";
import { type ReactNode, useState } from "react";

import { colors, fonts, TOUCH } from "../tokens";
import { Logo } from "./logo";
import { Button, eyebrow } from "./primitives";

const skipLink = css`
  position: absolute;
  left: 12px;
  top: -100px;
  z-index: 100;
  padding: 12px 16px;
  background: ${colors.ink};
  color: ${colors.onLight};
  font-weight: 700;
  &:focus {
    top: 12px;
  }
`;

/** 공개 데모 안내와 데이터 초기화(확인 한 번 더) */
export function DemoBanner() {
  const store = useAppStore();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <section
      aria-label="데모 안내"
      css={css`
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 8px 16px;
        padding: 8px 16px;
        border-bottom: 1px solid ${colors.line};
        background: ${colors.surface};
        color: ${colors.muted};
        font-size: 14px;
        text-align: center;
      `}
    >
      <p>
        <strong css={{ color: colors.signal, fontWeight: 600 }}>공개 데모</strong> · 가상 데이터이며
        이 브라우저에만 저장됩니다. 점주·피킹·어드민 화면이 같은 데이터를 함께 씁니다.
      </p>
      {confirming ? (
        <span css={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
          <span>처음 상태로 되돌릴까요?</span>
          <Button
            variant="danger"
            css={{ minHeight: 36, padding: "4px 14px" }}
            onClick={() => {
              store.reset();
              setConfirming(false);
              setMessage("데모 데이터를 처음 상태로 되돌렸습니다.");
            }}
          >
            되돌리기
          </Button>
          <Button
            variant="ghost"
            css={{ minHeight: 36, padding: "4px 14px" }}
            onClick={() => setConfirming(false)}
          >
            취소
          </Button>
        </span>
      ) : (
        <Button
          variant="ghost"
          css={{ minHeight: 36, padding: "4px 14px" }}
          onClick={() => {
            setMessage("");
            setConfirming(true);
          }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          데이터 초기화
        </Button>
      )}
      <span
        role="status"
        className={message ? undefined : "visually-hidden"}
        css={{ color: colors.ok }}
      >
        {message}
      </span>
    </section>
  );
}

interface ShellProps {
  /** 영문 대문자 앱 이름(머리글) */
  code: string;
  /** 한국어 앱 이름 */
  label: string;
  /** 첫 화면(허브) 주소 */
  hubHref: string;
  demo: boolean;
  nav?: ReactNode;
  /** 본문 최대 폭 */
  width?: number;
  children: ReactNode;
}

/** 웹 앱 공통 틀: 본문 바로가기, 데모 안내, 로고 머리글, 내비게이션, 본문 */
export function Shell({ code, label, hubHref, demo, nav, width = 680, children }: ShellProps) {
  return (
    <>
      <a href="#main" css={skipLink}>
        본문 바로가기
      </a>
      {demo ? <DemoBanner /> : null}
      <header
        css={css`
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px 24px;
          max-width: ${width + 48}px;
          margin: 0 auto;
          padding: 20px 24px;
        `}
      >
        <a
          href={hubHref}
          css={css`
            display: inline-flex;
            align-items: center;
            gap: 12px;
            min-height: ${TOUCH}px;
            text-decoration: none;
          `}
        >
          <Logo size={22} />
          <span
            css={{
              fontFamily: fonts.display,
              fontWeight: 600,
              fontSize: 24,
              letterSpacing: "0.04em",
            }}
          >
            EverSync
          </span>
          <span css={eyebrow}>
            {code} · {label}
          </span>
        </a>
        {nav}
      </header>
      <main
        id="main"
        tabIndex={-1}
        css={css`
          max-width: ${width + 48}px;
          margin: 0 auto;
          padding: 24px 24px 96px;
          outline: none;
        `}
      >
        {children}
      </main>
    </>
  );
}

const navLink = css`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: ${TOUCH}px;
  padding: 0 4px;
  color: ${colors.muted};
  font-family: ${fonts.display};
  font-size: 15px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition:
    color 0.3s,
    border-color 0.3s;
  &:hover,
  &[aria-current="page"] {
    color: ${colors.ink};
    border-bottom-color: ${colors.ink};
  }
`;

/** 내비게이션 링크 스타일(라우터 Link에 css로 넘김) */
export { navLink };
