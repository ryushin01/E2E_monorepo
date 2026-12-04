// 네이티브 앱 진입점(Metro). 웹 데모는 src/app/main.web.tsx를 씁니다.
import { createMemoryHistory } from "@tanstack/react-router";
import { AppRegistry } from "react-native";

import { App } from "./src/app/app";
import { createAppRouter } from "./src/app/router";

const router = createAppRouter({
  basepath: "/",
  history: createMemoryHistory({ initialEntries: ["/"] }),
});

AppRegistry.registerComponent("EverSyncOwner", () => () => <App router={router} />);
