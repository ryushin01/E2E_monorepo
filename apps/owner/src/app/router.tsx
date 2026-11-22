import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";

import { OrdersPage } from "../pages/orders";
import { PlanPage } from "../pages/plan";
import { StockPage } from "../pages/stock";
import { NotFound, RootLayout } from "./layout";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFound });
const routes = [
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: PlanPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/stock", component: StockPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/orders", component: OrdersPage }),
] as const;

/** 웹은 브라우저 주소(/owner/…), 네이티브는 메모리 기록을 씀 */
export function createAppRouter(options: { basepath?: string; history?: RouterHistory } = {}) {
  return createRouter({
    routeTree: rootRoute.addChildren(routes),
    basepath: options.basepath ?? import.meta.env.BASE_URL,
    ...(options.history ? { history: options.history } : {}),
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}
