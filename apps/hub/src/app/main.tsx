import "@eversync/ui/fonts.css";

import { AppStoreProvider } from "@eversync/data/react";
import { GlobalStyles } from "@eversync/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { LandingPage } from "../pages/landing";
import { appStore } from "../shared/model";

const root = document.getElementById("root");
if (!root) throw new Error("#root가 없습니다");

createRoot(root).render(
  <StrictMode>
    <AppStoreProvider store={appStore}>
      <GlobalStyles />
      <LandingPage />
    </AppStoreProvider>
  </StrictMode>,
);
