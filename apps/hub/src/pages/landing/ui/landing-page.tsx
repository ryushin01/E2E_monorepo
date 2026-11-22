import { css, keyframes } from "@emotion/react";
import { useAppState, useAppStore } from "@e2e/data/react";
import { groupUnsettledByStore } from "@e2e/domain";
import {
  Button,
  buttonStyle,
  colors,
  displayTitle,
  eyebrow,
  fonts,
  Logo,
  motion,
  ruledList,
  serifLead,
  usePageTitle,
} from "@e2e/ui";
import { logoCredit } from "@e2e/ui/brand";
import { ArrowRight, Monitor, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";

import { DEMO, ROUTES } from "../../../shared/config";

const rise = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
`;

/** 레퍼런스처럼 요소가 차례로 떠오름(움직임 줄이기면 바로 보임) */
function stagger(index: number) {
  return css`
    animation: ${rise} ${motion.slow} ${motion.enter} both;
    animation-delay: ${0.15 + index * 0.18}s;
  `;
}

const intro = css`
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 28px;
  min-height: 100vh;
  min-height: 100svh;
  padding: 64px 24px 72px;
  text-align: center;
  overflow: hidden;
  &::before {
    /* 가운데로 떨어지는 희미한 빛(이미지 없이 그라데이션으로) */
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      radial-gradient(60% 55% at 50% 42%, rgba(236, 230, 220, 0.07), transparent 70%),
      conic-gradient(
        from 180deg at 50% 18%,
        transparent 160deg,
        rgba(236, 230, 220, 0.05) 180deg,
        transparent 200deg
      ),
      radial-gradient(140% 100% at 50% 50%, transparent 40%, rgba(0, 0, 0, 0.75) 100%);
  }
`;

const ENTRIES = [
  {
    href: ROUTES.owner,
    demo: "점주로 둘러보기",
    plain: "점주 앱 열기",
    code: "OWNER",
    meta: "점주 모바일 앱 · React Native · 판매 예정으로 발주",
    icon: Smartphone,
  },
  {
    href: ROUTES.picking,
    demo: "피커로 둘러보기",
    plain: "피킹 앱 열기",
    code: "PICKING",
    meta: "창고 피킹 태블릿 · 먼저 만료되는 묶음부터 동선 순서로",
    icon: Tablet,
  },
  {
    href: ROUTES.admin,
    demo: "유통사로 둘러보기",
    plain: "어드민 열기",
    code: "DISTRIBUTOR",
    meta: "유통사 어드민 웹 · 흐름·창고 재고·정산",
    icon: Monitor,
  },
] as const;

const FLOW = [
  ["ORDER", "발주", "판매 예정 × 레시피 − 유통기한이 남은 재고 → 팩 단위 발주"],
  ["PICK", "피킹", "먼저 만료되는 창고 묶음부터, 창고 동선 순서로 담기 · 결품 기록"],
  ["SHIP", "출고", "담은 만큼 창고 재고에서 빠지고 매장으로 떠남"],
  ["DELIVER", "납품", "점주가 검수하면 유통기한을 이어받아 매장 재고가 됨"],
  ["SETTLE", "정산", "담아 보낸 양만 청구 · 과세 품목만 부가세 10% · 입금 확인"],
] as const;

const rowLink = css`
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 16px;
  padding: 18px 0 16px;
  text-decoration: none;
  & svg {
    opacity: 0;
    transform: translateX(-8px);
    transition:
      opacity ${motion.fast} ${motion.ease},
      transform ${motion.fast} ${motion.ease};
  }
  &:hover svg,
  &:focus-visible svg {
    opacity: 1;
    transform: none;
  }
  &:hover .row-title {
    color: ${colors.signal};
  }
`;

const rowTitle = css`
  ${displayTitle};
  font-size: clamp(22px, 2.6vw, 26px);
  line-height: 1.1;
  transition: color ${motion.fast} ${motion.ease};
`;

const caption = css`
  ${eyebrow};
  font-size: 12px;
  line-height: 1.7;
`;

export function LandingPage() {
  usePageTitle("발주에서 정산까지", "첫 화면");
  const state = useAppState();
  const store = useAppStore();
  const [resetMessage, setResetMessage] = useState("");
  const count = (status: string) => state.orders.filter((order) => order.status === status).length;
  const unsettled = [...groupUnsettledByStore(state.orders).values()].flat().length;

  return (
    <>
      <a
        href="#main"
        css={css`
          position: absolute;
          left: 12px;
          top: -100px;
          z-index: 10;
          padding: 12px 16px;
          background: ${colors.ink};
          color: ${colors.onLight};
          &:focus {
            top: 12px;
          }
        `}
      >
        본문 바로가기
      </a>
      <main id="main" tabIndex={-1} css={{ outline: "none" }}>
        <section css={intro} aria-labelledby="hub-title">
          <div css={stagger(0)}>
            <Logo size={104} labelled />
          </div>
          <h1
            id="hub-title"
            css={[displayTitle, stagger(1), { fontSize: "clamp(72px, 13vw, 132px)" }]}
          >
            <span lang="en">End to</span>
            <br />
            <span lang="en">End</span>
          </h1>
          <p
            css={[
              serifLead,
              stagger(2),
              { fontSize: "clamp(19px, 2.4vw, 23px)", fontSynthesis: "none", maxWidth: 560 },
            ]}
          >
            내일 팔 만큼만 사고, 먼저 상할 것부터 씁니다.
          </p>
          <nav aria-label="화면 축 둘러보기" css={stagger(3)}>
            <ul css={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
              {ENTRIES.map((entry) => (
                <li key={entry.href}>
                  <a href={entry.href} css={buttonStyle("outline")}>
                    {DEMO ? entry.demo : entry.plain}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <p css={[caption, stagger(4), { display: "inline-flex", alignItems: "center", gap: 8 }]}>
            <Smartphone size={15} aria-hidden="true" />
            휴대폰 · 태블릿 · PC — 세 화면이 같은 데이터를 함께 씁니다
          </p>
          {DEMO ? (
            <div css={[stagger(5), { display: "grid", gap: 6, justifyItems: "center" }]}>
              <p css={[caption, { color: colors.subtle }]}>
                공개 데모 · 가상 데이터 · 이 브라우저에만 저장
              </p>
              <Button
                variant="ghost"
                css={{ minHeight: 36, padding: "2px 10px", fontSize: 13 }}
                onClick={() => {
                  store.reset();
                  setResetMessage("데모 데이터를 처음 상태로 되돌렸습니다.");
                }}
              >
                데이터 초기화
              </Button>
              <p role="status" css={[caption, { color: colors.ok, minHeight: "1.7em" }]}>
                {resetMessage}
              </p>
            </div>
          ) : null}
        </section>

        <div
          css={css`
            max-width: 728px;
            margin: 0 auto;
            padding: 24px 24px 120px;
            display: grid;
            gap: 72px;
          `}
        >
          <section
            aria-labelledby="about-title"
            className="e2e-enter"
            css={{ display: "grid", gap: 16 }}
          >
            <h2 id="about-title" css={[displayTitle, { fontSize: "clamp(44px, 6vw, 60px)" }]}>
              <span lang="en">The daily loop</span>
            </h2>
            <p css={[caption, { color: colors.muted, maxWidth: 650 }]}>
              식당이 내일 팔 메뉴 수를 넣으면 레시피로 필요한 식자재 양을 계산하고, 영업일까지
              유통기한이 남은 재고를 뺀 만큼 발주합니다. 그 발주가 창고 피킹, 출고, 납품, 정산까지
              끊기지 않고 이어집니다.
            </p>
          </section>

          <section aria-labelledby="flow-title" css={{ display: "grid", gap: 18 }}>
            <h2 id="flow-title" css={eyebrow}>
              <span lang="en">The flow</span> · 다섯 단계
            </h2>
            <ol css={ruledList}>
              {FLOW.map(([code, label, meta], index) => (
                <li key={code} css={{ display: "grid", gap: 4, padding: "18px 0 16px" }}>
                  <span css={rowTitle}>
                    <span css={{ color: colors.subtle, marginRight: 12 }}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span lang="en">{code}</span> {label}
                  </span>
                  <span css={caption}>{meta}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="screens-title" css={{ display: "grid", gap: 18 }}>
            <h2 id="screens-title" css={eyebrow}>
              <span lang="en">The screens</span> · 세 화면 축
            </h2>
            <ul css={ruledList}>
              {ENTRIES.map((entry) => (
                <li key={entry.href}>
                  <a href={entry.href} css={rowLink}>
                    <span css={{ display: "grid", gap: 4 }}>
                      <span className="row-title" css={rowTitle}>
                        <span lang="en">{entry.code}</span>
                      </span>
                      <span css={caption}>{entry.meta}</span>
                    </span>
                    <ArrowRight size={22} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="now-title" css={{ display: "grid", gap: 18 }}>
            <h2 id="now-title" css={eyebrow}>
              <span lang="en">Right now</span> · 지금 이 브라우저의 데이터
            </h2>
            <dl
              css={css`
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
                border-top: 1px solid ${colors.line};
              `}
            >
              {[
                ["접수", count("submitted")],
                ["피킹 중", count("picking")],
                ["출고", count("shipped")],
                ["정산 대기", unsettled],
              ].map(([label, value]) => (
                <div key={label} css={{ padding: "18px 0", display: "grid", gap: 4 }}>
                  <dt css={caption}>{label}</dt>
                  <dd css={[displayTitle, { fontSize: 44, lineHeight: 1 }]}>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <footer
            css={[
              caption,
              {
                color: colors.subtle,
                fontFamily: fonts.display,
                display: "grid",
                gap: 6,
                "& a": { color: colors.muted, textUnderlineOffset: 3 },
                "& a:hover": { color: colors.ink },
              },
            ]}
          >
            <p>
              E2E · 포트폴리오 프로젝트 · 매장·식자재·주문은 모두 가상의 한식 체인 ‘한끼’의
              데이터입니다
            </p>
            <p>
              로고 일러스트:{" "}
              <a href={logoCredit.url} lang="en">
                {logoCredit.title}
              </a>{" "}
              · <span lang="en">{logoCredit.author}</span> ·{" "}
              <a href={logoCredit.siteUrl} lang="en">
                {logoCredit.site}
              </a>{" "}
              (무료 라이선스, 저작자 표기)
            </p>
          </footer>
        </div>
      </main>
    </>
  );
}
