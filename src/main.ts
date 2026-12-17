import { rootServer, RootBotStartState } from "@rootsdk/server-bot";
import { initializeReactionRoles } from "./reaction-roles";

async function onStarting(state: RootBotStartState) {
  initializeReactionRoles();
}

(async () => {
  await rootServer.lifecycle.start(onStarting);
})();
