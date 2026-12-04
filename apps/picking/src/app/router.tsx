import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";
import { z } from "zod";

import { PickPage } from "../pages/pick";
import { QueuePage } from "../pages/queue";
import { NotFound, RootLayout } from "./layout";

/** 주소의 ?id=는 외부 입력이므로 검증(없거나 틀리면 빈 문자열 → "주문 없음") */
const orderSearchSchema = z.object({ id: z.string().max(40).catch("") });

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFound });
const queueRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: QueuePage,
});
const pickRoute = createRoute({
  getParentRoute: () => rootRoute,
  // 정적 호스팅(Cloudflare Pages)에서 새로 고쳐도 열리도록 주문 번호는 경로가 아니라 ?id=로 받음
  path: "/order",
  validateSearch: (search: Record<string, unknown>) => orderSearchSchema.parse(search),
  component: PickPage,
});

export function createAppRouter(options: { basepath?: string; history?: RouterHistory } = {}) {
  return createRouter({
    routeTree: rootRoute.addChildren([queueRoute, pickRoute]),
    basepath: options.basepath ?? import.meta.env.BASE_URL,
    scrollRestoration: true,
    ...(options.history ? { history: options.history } : {}),
  });
}

export const router = createAppRouter();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
