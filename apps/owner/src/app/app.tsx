import { AppStoreProvider } from "@e2e/data/react";
import { RouterProvider } from "@tanstack/react-router";

import { appStore } from "../shared/model";
import type { AppRouter } from "./router";

export function App({ router }: { router: AppRouter }) {
  return (
    <AppStoreProvider store={appStore}>
      <RouterProvider router={router} />
    </AppStoreProvider>
  );
}
