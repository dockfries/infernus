// Admin player netstats display (NetStats_* functions).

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

  const netStatsStr = [
    `IP_Port: ${NetStats.getIpPort(displayPlayer).ipPort}`,
    `Connected Time (ms): ${NetStats.getConnectedTime(displayPlayer)}`,
    `Connection Status: ${NetStats.getConnectionStatus(displayPlayer)}`,
    `Packet Loss: ${NetStats.getPacketLossPercent(displayPlayer).toFixed(2)}`,
    `Messages Recv: ${NetStats.getMessagesReceived(displayPlayer)}`,
    `Messages Sent: ${NetStats.getMessagesSent(displayPlayer)}`,
    `Messages/sec: ${NetStats.getMessagesRecvPerSecond(displayPlayer)}`,
  ].join("\n");

  try {
    await new Dialog({
      style: DialogStylesEnum.MSGBOX,
      caption: "Player NetStats",
      info: netStatsStr,
      button1: "Ok",
    }).show(statsPlayer);
    if (timer) clearInterval(timer);
    timer = null;
    statsPlayer = InvalidEnum.PLAYER_ID;
  } catch {
    /* empty */
  }
}

export const PNetStats2: IFilterScript = {
  name: "pnetstats2",
  load() {
    const command = PlayerEvent.onCommandText("pnetstats2", ({ player, subcommand, next }) => {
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
