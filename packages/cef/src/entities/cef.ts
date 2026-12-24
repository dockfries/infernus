import { I18n, InvalidEnum, ObjectMp, Player } from "@infernus/core";
import { CefBrowserSourceInfo } from "../interfaces";
import { CefException } from "../exceptions";
import { INVALID_CEF_ID } from "../constants";
import {
  CefAudioModeEnum,
  CefEscapeMenuModeEnum,
  CefHudComponentEnum,
  CefPlayerListModeEnum,
} from "../enums";
import { playerBrowserPool } from "./pool";

const MAX_CEF_ID = 65536;

function generateId(player: Player) {
  const used = new Set<number>();

  const active = playerBrowserPool.get(player);
  if (active) {
    for (const key of active.keys()) used.add(key);
  }

  if (used.size >= MAX_CEF_ID) {
    return INVALID_CEF_ID;
  }

  let id: number;
  do {
    id = Math.floor(Math.random() * MAX_CEF_ID);
  } while (used.has(id));

  return id;
}

export class CefBrowser {
  private sourceInfo: CefBrowserSourceInfo;
  private browserId: number = INVALID_CEF_ID;

  constructor(browserOptions: CefBrowserSourceInfo) {
    this.sourceInfo = browserOptions;
  }

  /**
   * @throws {CefException} When the browser is already created, or no browser id can be generated.
   */
  create() {
    if (this.browserId !== INVALID_CEF_ID) {
      throw new CefException("Browser is already created");
    }

    const {
      type,
      player,
      url,
      height = 0.0,
      width = 0.0,
      browserId: requestedBrowserId,
    } = this.sourceInfo;

    const browserId = requestedBrowserId ?? generateId(player);
    if (browserId === INVALID_CEF_ID) {
      throw new CefException("Failed to generate browser id");
    }
    if (!Number.isInteger(browserId) || browserId < 0 || browserId >= MAX_CEF_ID) {
      throw new CefException("Invalid browser id");
    }
    if (playerBrowserPool.get(player)?.has(browserId)) {
      throw new CefException("Browser id is already in use");
    }
    if (!CefBrowser.hasPlugin(player)) {
      throw new CefException("CEF plugin is not ready for this player");
    }

    if (type === "2dPlayer") {
      const { focused, controlsChat = true } = this.sourceInfo;
      samp.callNative(
        "CEF_CreateBrowser",
        "iisii",
        player.id,
        browserId,
        url,
        focused,
        controlsChat,
      );
    } else if (type === "3dWorld") {
      const { textureName } = this.sourceInfo;
      samp.callNative(
        "CEF_CreateWorldBrowser",
        "iissff",
        player.id,
        browserId,
        url,
        textureName,
        width,
        height,
      );
    } else {
      const { worldX, worldY, worldZ, offsetZ = 0.0, pivotX = 0.0, pivotY = 0.0 } = this.sourceInfo;
      samp.callNative(
        "CEF_CreateWorld2DBrowser",
        "iisffffffff",
        player.id,
        browserId,
        url,
        worldX,
        worldY,
        worldZ,
        width,
        height,
        offsetZ,
        pivotX,
        pivotY,
      );
    }

    this.browserId = browserId;

    if (!playerBrowserPool.has(player)) {
      playerBrowserPool.set(player, new Map<number, CefBrowser>());
    }
    playerBrowserPool.get(player)!.set(this.browserId, this);
  }

  /**
   * @throws {CefException} When the browser is not a World2DBrowser (`type !== "2dWorld"`).
   */
  setPos(x: number, y: number, z: number) {
    this.throwIfInvalid();

    if (this.sourceInfo.type !== "2dWorld") {
      throw new CefException("setPos can only be used with World2DBrowser");
    }

    const { player } = this.sourceInfo;
    return samp.callNative(
      "CEF_SetWorld2DBrowserPos",
      "iifff",
      player.id,
      this.browserId,
      x,
      y,
      z,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  setVisible(visible: boolean) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_SetBrowserVisible",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      visible,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  setLayer(layer: number) {
    if (this.browserId === INVALID_CEF_ID) {
      throw new CefException("Browser is not created");
    }
    return samp.callNative(
      "CEF_SetBrowserLayer",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      layer,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  destroy() {
    if (this.browserId === INVALID_CEF_ID) {
      throw new CefException("Browser is not created");
    }
    const { browserId } = this;
    const ret = samp.callNative(
      "CEF_DestroyBrowser",
      "ii",
      this.sourceInfo.player.id,
      this.browserId,
    ) as number;

    const group = playerBrowserPool.get(this.sourceInfo.player);
    group?.delete(browserId);

    if (group && group.size === 0) {
      playerBrowserPool.delete(this.sourceInfo.player);
    }

    this.browserId = INVALID_CEF_ID;
    return ret;
  }

  // on("eventName", raw: string) => {
  //   const decodeData = new TextDecoder(JSON.parse(raw)).decode();
  //   const jsonData = JSON.parse(decodeData);
  //   ...
  // }
  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  emitEvent(eventName: string, data: any) {
    this.throwIfInvalid();

    const buf = I18n.encodeToBuf(JSON.stringify(data), "utf8").slice(0, -1);
    const str = JSON.stringify(buf);

    return samp.callPublic(
      "patchCefEmitEvent",
      "iiss",
      this.sourceInfo.player.id,
      this.browserId,
      eventName,
      str,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  reloadBrowser(ignoreCache = false) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_ReloadBrowser",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      ignoreCache,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  focusBrowser(focused: boolean) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_FocusBrowser",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      focused,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  enableDevTools(enabled: boolean) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_EnableDevTools",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      enabled,
    ) as number;
  }

  /**
   * @throws {CefException} When `object` is not valid, or is not a global object.
   */
  attachToObject(object: ObjectMp) {
    this.throwIfInvalid();
    if (!object.isValid()) {
      throw new CefException("Object is not valid");
    }
    if (!object.isGlobal()) {
      throw new CefException("Object is not global");
    }
    return samp.callNative(
      "CEF_AttachBrowserToObject",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      object.id,
    ) as number;
  }

  /**
   * @throws {CefException} When `object` is not valid, or is not a global object.
   */
  detachFromObject(object: ObjectMp) {
    this.throwIfInvalid();
    if (!object.isValid()) {
      throw new CefException("Object is not valid");
    }
    if (!object.isGlobal()) {
      throw new CefException("Object is not global");
    }
    return samp.callNative(
      "CEF_DetachBrowserFromObject",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      object.id,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  setMuted(mute: boolean) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_SetBrowserMuted",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      mute,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  setAudioMode(mode: CefAudioModeEnum) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_SetBrowserAudioMode",
      "iii",
      this.sourceInfo.player.id,
      this.browserId,
      mode,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  setAudioSettings(maxDistance: number, referenceDistance: number) {
    this.throwIfInvalid();
    return samp.callNative(
      "CEF_SetBrowserAudioSettings",
      "iiff",
      this.sourceInfo.player.id,
      this.browserId,
      maxDistance,
      referenceDistance,
    ) as number;
  }

  /**
   * @throws {CefException} When the browser is not valid (not created).
   */
  loadUrl(url: string) {
    this.throwIfInvalid();
    this.sourceInfo.url = url;
    return samp.callNative(
      "CEF_LoadUrl",
      "iis",
      this.sourceInfo.player.id,
      this.browserId,
      url,
    ) as number;
  }

  getId() {
    return this.browserId;
  }

  getType() {
    return this.sourceInfo.type;
  }

  getWidth() {
    return this.sourceInfo.width ?? 0;
  }

  getHeight() {
    return this.sourceInfo.height ?? 0;
  }

  getPlayer() {
    return this.sourceInfo.player;
  }

  getUrl() {
    return this.sourceInfo.url;
  }

  isValid() {
    return CefBrowser.isValid(this.sourceInfo.player, this.browserId);
  }

  private throwIfInvalid(message?: string) {
    if (!this.isValid()) {
      throw new CefException(message || "Browser is not created");
    }
  }

  static isValid(player: Player, browserId: number) {
    return !!playerBrowserPool.get(player)?.has(browserId);
  }

  static hasPlugin(player: Player) {
    return !!samp.callNative("CEF_PlayerHasPlugin", "i", player.id);
  }

  static addResource(resourceName: string) {
    samp.callNative("CEF_AddResource", "s", resourceName);
  }

  static toggleHudComponent(player: Player, componentId: CefHudComponentEnum, toggle: boolean) {
    return samp.callNative(
      "CEF_ToggleHudComponent",
      "iii",
      player.id,
      componentId,
      toggle,
    ) as number;
  }

  static toggleSpawnScreen(player: Player, toggle: boolean) {
    return samp.callNative("CEF_ToggleSpawnScreen", "ii", player.id, toggle) as number;
  }

  static clearChat(player: Player) {
    return samp.callNative("CEF_ClearChat", "i", player.id) as number;
  }

  static toggleChatInput(player: Player, toggle: boolean) {
    return samp.callNative("CEF_ToggleChatInput", "ii", player.id, toggle) as number;
  }

  static isChatInputOpen(player: Player) {
    return !!samp.callNative("CEF_IsChatInputOpen", "i", player.id);
  }

  static enableKey(player: Player, key: number, enabled: boolean) {
    return samp.callNative("CEF_EnableKey", "iii", player.id, key, enabled) as number;
  }

  static setKeyCapture(player: Player, enabled: boolean) {
    return samp.callNative("CEF_SetKeyCapture", "ii", player.id, enabled) as number;
  }

  static exitGame(player: Player) {
    return samp.callNative("CEF_ExitGame", "i", player.id) as number;
  }

  static setEscapeMenuMode(player: Player, mode: CefEscapeMenuModeEnum) {
    return samp.callNative("CEF_SetEscapeMenuMode", "ii", player.id, mode) as number;
  }

  static setPlayerListMode(player: Player, mode: CefPlayerListModeEnum) {
    return samp.callNative("CEF_SetPlayerListMode", "ii", player.id, mode) as number;
  }

  static getInstance(browserId: number, player: Player) {
    return playerBrowserPool.get(player)?.get(browserId);
  }

  static getInstances() {
    return [...playerBrowserPool.entries()];
  }

  static getPlayerInstances(player: Player) {
    if (player.id === InvalidEnum.PLAYER_ID) return [];
    return [...(playerBrowserPool.get(player)?.values() || [])];
  }
}
