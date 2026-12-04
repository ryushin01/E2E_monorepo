import { orderStatusSchema } from "@eversync/domain";
import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";
import { z } from "zod";

import { DashboardPage } from "../pages/dashboard";
import { InventoryPage } from "../pages/inventory";
import { OrderDetailPage } from "../pages/order-detail";
import { OrdersPage } from "../pages/orders";
import { SettlementsPage } from "../pages/settlements";
import { NotFound, RootLayout } from "./layout";

/** 주소의 ?status=는 외부 입력이므로 검증하고, 틀리면 무시 */
const ordersSearchSchema = z.object({ status: orderStatusSchema.optional().catch(undefined) });

const orderSearchSchema = z.object({ id: z.string().max(40).catch("") });

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFound });
const routes = [
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: DashboardPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/orders",
    component: OrdersPage,
    validateSearch: (search) => ordersSearchSchema.parse(search),
  }),
  // 정적 호스팅(Cloudflare Pages)에서 새로 고쳐도 열리도록 주문 번호는 경로가 아니라 ?id=로 받음
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/order",
    component: OrderDetailPage,
    validateSearch: (search: Record<string, unknown>) => orderSearchSchema.parse(search),
  }),
  createRoute({ getParentRoute: () => rootRoute, path: "/inventory", component: InventoryPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/settlements",
    component: SettlementsPage,
  }),
] as const;

export function createAppRouter(options: { basepath?: string; history?: RouterHistory } = {}) {
  return createRouter({
    routeTree: rootRoute.addChildren(routes),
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
