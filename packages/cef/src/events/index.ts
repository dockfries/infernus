import { defineEvent, GameMode, I18n, Player, PlayerEvent } from "@infernus/core";
import { CefBrowser } from "../entities/cef";
import { CefCreateStatusEnum, CefInitReasonEnum } from "../enums";
import { playerBrowserPool } from "../entities/pool";

PlayerEvent.onDisconnect(({ player, next }) => {
  if (playerBrowserPool.has(player)) {
    for (const browser of CefBrowser.getPlayerInstances(player)) {
      try {
        browser.destroy();
      } catch {
        // Continue with the remaining browsers during disconnect cleanup.
      }
    }
    playerBrowserPool.delete(player);
  }
  return next();
}, true);

GameMode.onInit(({ next }) => {
  samp.callPublic("patchCefRegisterEvent", "");
  return next();
}, true);

GameMode.onExit(({ next }) => {
  for (const [, group] of CefBrowser.getInstances()) {
    for (const browser of group.values()) {
      try {
        browser.destroy();
      } catch {
        // Continue with the remaining browsers during mode-exit cleanup.
      }
    }
  }
  playerBrowserPool.clear();
  return next();
}, true);

const [onInitialize] = defineEvent({
  name: "OnCefInitialize",
  identifier: "iiis",
  beforeEach(playerId: number, success: number, reason: CefInitReasonEnum, message: string) {
    return {
      player: Player.getInstance(playerId)!,
      success: !!success,
      reason,
      message,
    };
  },
});

const [onDownloadStart] = defineEvent({
  name: "OnCefDownloadStart",
  identifier: "i",
  beforeEach(playerId: number) {
    return {
      player: Player.getInstance(playerId)!,
    };
  },
});

const [onDownloadFinish] = defineEvent({
  name: "OnCefDownloadFinish",
  identifier: "i",
  beforeEach(playerId: number) {
    return {
      player: Player.getInstance(playerId)!,
    };
  },
});

const [onReady] = defineEvent({
  name: "OnCefReady",
  identifier: "i",
  beforeEach(playerId: number) {
    return {
      player: Player.getInstance(playerId)!,
    };
  },
});

const [onBrowserCreated] = defineEvent({
  name: "OnCefBrowserCreated",
  identifier: "iiiis",
  beforeEach(
    playerId: number,
    browserId: number,
    success: number,
    code: CefCreateStatusEnum,
    reason: string,
  ) {
    const player = Player.getInstance(playerId)!;
    return {
      player,
      browserId,
      browser: CefBrowser.getInstance(browserId, player)!,
      success: !!success,
      code,
      reason,
    };
  },
});

const [onPressKey] = defineEvent({
  name: "OnCefPressKey",
  identifier: "iiiiii",
  beforeEach(
    playerId: number,
    key: number,
    scanCode: number,
    modifiers: number,
    down: number,
    repeat: number,
  ) {
    return {
      player: Player.getInstance(playerId)!,
      key,
      scanCode,
      modifiers,
      down: !!down,
      repeat: !!repeat,
    };
  },
});

const [onChatInputState] = defineEvent({
  name: "OnCefChatInputState",
  identifier: "ii",
  beforeEach(playerId: number, open: number) {
    return {
      player: Player.getInstance(playerId)!,
      open: !!open,
    };
  },
});

// const rawData = {example: "test"};
// const stringifyData = JSON.stringify(rawData);
// const buf = new TextEncoder().encode(stringifyData);
// const payload = JSON.stringify(buf);
// emit("sampnode:cef," payload);
const [onRecv] = defineEvent({
  name: "OnSampNodeCefRecv",
  identifier: "iis",
  beforeEach(playerId: number, browserId: number, raw: string) {
    const player = Player.getInstance(playerId)!;
    let buffer: number[] | undefined;
    let data: string | undefined;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.every(
          (value) =>
            typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 255,
        )
      ) {
        buffer = parsed;
        data = I18n.decodeFromBuf(buffer);
      }
    } catch {
      // Keep malformed client payloads deliverable through raw.
    }
    return {
      player,
      browserId,
      browser: CefBrowser.getInstance(browserId, player),
      raw,
      data,
      buffer,
    };
  },
});

const [onDownloadProgress] = defineEvent({
  name: "OnCefDownloadProgress",
  identifier: "isiiiiii",
  beforeEach(
    playerId: number,
    fileName: string,
    filePercent: number,
    totalPercent: number,
    fileDownloadedKb: number,
    fileTotalKb: number,
    totalDownloadedKb: number,
    totalKb: number,
  ) {
    const player = Player.getInstance(playerId)!;
    return {
      player,
      fileName,
      filePercent,
      totalPercent,
      fileDownloadedKb,
      fileTotalKb,
      totalDownloadedKb,
      totalKb,
    };
  },
});

export const CefEvent = {
  onInitialize,
  onDownloadStart,
  onDownloadFinish,
  onReady,
  onBrowserCreated,
  onPressKey,
  onChatInputState,
  onRecv,
  onDownloadProgress,
};
