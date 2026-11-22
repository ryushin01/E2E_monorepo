import { orderStatusSchema } from "@e2e/domain";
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

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFound });
const routes = [
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: DashboardPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/orders",
    component: OrdersPage,
    validateSearch: (search) => ordersSearchSchema.parse(search),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/orders/$orderId",
    component: OrderDetailPage,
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
