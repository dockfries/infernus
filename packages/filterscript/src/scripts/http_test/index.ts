// HTTP test - uses fetch instead of the SA-MP HTTP native.

import type { IFilterScript } from "@infernus/core";
import { LogLevelEnum, PlayerEvent } from "@infernus/core";

const HTTP_TEST_URL = "http://sa-mp.com/return.txt";

let active = false;
const pendingRequests = new Set<AbortController>();

function abortPendingRequests() {
  active = false;
  for (const controller of pendingRequests) controller.abort();
  pendingRequests.clear();
}

export const HttpTest: IFilterScript = {
  name: "http_test",
  load() {
    active = true;

    const command = PlayerEvent.onCommandText("httptest", ({ player, next }) => {
      const controller = new AbortController();
      pendingRequests.add(controller);

      void (async () => {
        try {
          const response = await fetch(HTTP_TEST_URL, { signal: controller.signal });
          const data = await response.text();
          if (!active || !player.isConnected()) return;
          player.sendClientMessage(
            0xffffffff,
            `Index: ${player.id} ResponseCode: ${response.status} Data: ${data}`,
          );
        } catch (error) {
          if (!active) return;
          const message = error instanceof Error ? error.message : String(error);
          samp.logprint(`HTTP test error: ${message}`, LogLevelEnum.ERROR);
        } finally {
          pendingRequests.delete(controller);
        }
      })();

      return next();
    });

    samp.logprint("\n--HTTP Test Loaded.\n", LogLevelEnum.INFO);
    return [command, abortPendingRequests];
  },
  unload() {
    abortPendingRequests();
  },
};
