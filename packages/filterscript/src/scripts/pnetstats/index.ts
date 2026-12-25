// Admin player netstats display (GetPlayerNetworkStats).

import type { IFilterScript } from "@infernus/core";
import {
  Dialog,
  DialogStylesEnum,
  InvalidEnum,
  LogLevelEnum,
  NetStats,
  Player,
  PlayerEvent,
} from "@infernus/core";

let statsPlayer: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID;
let displayPlayer: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID;
let timer: NodeJS.Timeout | null = null;

async function display() {
  if (statsPlayer === InvalidEnum.PLAYER_ID || displayPlayer === InvalidEnum.PLAYER_ID) return;

  const netStatsStr = NetStats.getPlayerNetworkStats(displayPlayer);
  try {
    await new Dialog({
      style: DialogStylesEnum.MSGBOX,
      caption: "Player NetStats",
      info: netStatsStr.stats,
      button1: "Ok",
    }).show(statsPlayer);
    if (timer) clearInterval(timer);
    timer = null;
    statsPlayer = InvalidEnum.PLAYER_ID;
  } catch {
    /* empty */
  }
}

export const PNetStats: IFilterScript = {
  name: "pnetstats",
  load() {
    const command = PlayerEvent.onCommandText("pnetstats", ({ player, subcommand, next }) => {
      if (!player.isAdmin()) return false;

      const [id] = subcommand;
      if (!id || !Player.isConnected(+id)) return next();

      if (timer) clearInterval(timer);
      statsPlayer = player;
      displayPlayer = Player.getInstance(+id)!;
      void display();
      timer = setInterval(display, 3000);

      return next();
    });

    samp.logprint("\n--Admin Netstats FS loaded.\n", LogLevelEnum.INFO);
    return [command];
  },
  unload() {
    if (timer) clearInterval(timer);
    timer = null;
    statsPlayer = InvalidEnum.PLAYER_ID;
    displayPlayer = InvalidEnum.PLAYER_ID;
  },
};
