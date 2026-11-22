import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";

import { PickPage } from "../pages/pick";
import { QueuePage } from "../pages/queue";
import { NotFound, RootLayout } from "./layout";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFound });
const queueRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: QueuePage,
});
const pickRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders/$orderId",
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
