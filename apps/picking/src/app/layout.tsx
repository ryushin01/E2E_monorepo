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

export function RootLayout() {
  useFocusMainOnNavigate();
  return (
    <Shell
      code="Picking"
      label="피킹 태블릿"
      hubHref={ROUTES.hub}
      demo={DEMO}
      width={1080}
      nav={
        <nav aria-label="피킹 메뉴">
          <Link to="/" css={navLink} activeOptions={{ exact: true }}>
            대기열
          </Link>
        </nav>
      }
    >
      <Outlet />
    </Shell>
  );
}

export function NotFound() {
  usePageTitle("없는 화면", "피킹 태블릿");
  return (
    <div css={{ display: "grid", gap: 24 }}>
      <PageHeading eyebrow="404" title="없는 화면" lead="주소를 다시 확인해 주세요." size="md" />
      <Link to="/" css={[buttonStyle("outline"), { justifySelf: "start" }]}>
        대기열로
      </Link>
    </div>
  );
}
