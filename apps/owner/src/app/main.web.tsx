import "@eversync/ui/fonts.css";
import "./web.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { createAppRouter } from "./router";

const root = document.getElementById("root");
if (!root) throw new Error("#root가 없습니다");

// react-native 가져오기는 Vite 설정에서 react-native-web으로 바뀌어 DOM으로 그려짐
createRoot(root).render(
  <StrictMode>
    <App router={createAppRouter()} />
  </StrictMode>,
);
