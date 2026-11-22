import "@e2e/ui/fonts.css";

import { AppStoreProvider } from "@e2e/data/react";
import { GlobalStyles } from "@e2e/ui";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { appStore } from "../shared/model";
import { router } from "./router";

const root = document.getElementById("root");
if (!root) throw new Error("#root가 없습니다");

createRoot(root).render(
  <StrictMode>
    <AppStoreProvider store={appStore}>
      <GlobalStyles />
      <RouterProvider router={router} />
    </AppStoreProvider>
  </StrictMode>,
);
