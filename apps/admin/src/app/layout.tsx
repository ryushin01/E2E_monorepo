import { buttonStyle, navLink, PageHeading, Shell, usePageTitle } from "@eversync/ui";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { DEMO, ROUTES } from "../shared/config";

/** 화면을 옮기면 본문으로 초점을 옮겨 낭독기가 새 화면을 읽게 함(첫 화면 제외) */
function useFocusMainOnNavigate() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.getElementById("main")?.focus();
  }, [pathname]);
}

const NAV = [
  ["/", "흐름"],
  ["/orders", "발주"],
  ["/inventory", "창고 재고"],
  ["/settlements", "정산"],
] as const;

export function RootLayout() {
  useFocusMainOnNavigate();
  return (
    <Shell
      code="Distributor"
      label="유통사 어드민"
      hubHref={ROUTES.hub}
      demo={DEMO}
      width={1080}
      nav={
        <nav aria-label="어드민 메뉴">
          <ul css={{ display: "flex", flexWrap: "wrap", gap: "0 20px" }}>
            {NAV.map(([to, label]) => (
              <li key={to}>
                <Link to={to} css={navLink} activeOptions={{ exact: to === "/" }}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      }
    >
      <Outlet />
    </Shell>
  );
}

export function NotFound() {
  usePageTitle("없는 화면", "유통사 어드민");
  return (
    <div css={{ display: "grid", gap: 24 }}>
      <PageHeading eyebrow="404" title="없는 화면" lead="주소를 다시 확인해 주세요." size="md" />
      <Link to="/" css={[buttonStyle("outline"), { justifySelf: "start" }]}>
        흐름으로
      </Link>
    </div>
  );
}
