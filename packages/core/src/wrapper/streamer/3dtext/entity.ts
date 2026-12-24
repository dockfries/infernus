import { InvalidEnum } from "core/enums";
import type { IDynamic3DTextLabel } from "core/interfaces";
import { rgba } from "core/utils/color";
import {
  CreateDynamic3DTextLabel,
  CreateDynamic3DTextLabelEx,
  GetDynamic3DTextLabelText,
  UpdateDynamic3DTextLabelText,
} from "core/utils/helper";
import {
  DestroyDynamic3DTextLabel,
  E_STREAMER,
  IsValidDynamic3DTextLabel,
  StreamerDistances,
  StreamerItemTypes,
  StreamerMiscellaneous,
} from "@infernus/streamer";
import { Streamer } from "../common";
import { INTERNAL_FLAGS } from "core/components/gamemode/event";
import { Player, Vehicle } from "core/components";
import { dynamic3DTextLabelPool } from "core/utils/pools";
import { DynamicTextLabelException } from "core/exceptions";

export class Dynamic3DTextLabel {
  private sourceInfo: IDynamic3DTextLabel | null = null;

  private _id: number = StreamerMiscellaneous.INVALID_ID;
  get id(): number {
    return this._id;
  }

  /**
   * @throws {DynamicTextLabelException} When constructed with an invalid id.
   */
  constructor(textLabelOrId: IDynamic3DTextLabel | number) {
    if (typeof textLabelOrId === "number") {
      if (textLabelOrId === StreamerMiscellaneous.INVALID_ID) {
        throw new DynamicTextLabelException("Invalid id");
      }

      const obj = Dynamic3DTextLabel.getInstance(textLabelOrId);
      if (obj) {
        return obj;
      }
      this._id = textLabelOrId;
      dynamic3DTextLabelPool.set(this._id, this);
    } else {
      this.sourceInfo = textLabelOrId;
    }
  }
  /**
   * @throws {DynamicTextLabelException} When `create()` is called twice or without source info. Note: a failed native creation does not throw — later method calls will.
   */
  create(): this {
    if (this.id !== StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot create again");
    if (!this.sourceInfo) throw new DynamicTextLabelException("Cannot create with only id");
    let {
      attachedPlayer,
      attachedVehicle,
      testLOS,
      streamDistance,
      worldId,
      interiorId,
      playerId,
      areaId,
      priority,
    } = this.sourceInfo;
    const { charset, text, color, drawDistance, x, y, z, extended } = this.sourceInfo;

    attachedPlayer ??= InvalidEnum.PLAYER_ID;
    attachedVehicle ??= InvalidEnum.VEHICLE_ID;
    streamDistance ??= StreamerDistances.TEXT_3D_LABEL_SD;
    testLOS ??= false;
    priority ??= 0;

    if (extended) {
      if (typeof worldId === "number") worldId = [worldId];
      else worldId ??= [-1];
      if (typeof interiorId === "number") interiorId = [interiorId];
      else interiorId ??= [-1];
      if (typeof playerId === "number") playerId = [playerId];
      else playerId ??= [-1];
      if (typeof areaId === "number") areaId = [areaId];
      else areaId ??= [-1];

      this._id = Dynamic3DTextLabel.__inject__.createEx(
        text,
        rgba(color),
        x,
        y,
        z,
        drawDistance,
        attachedPlayer,
        attachedVehicle,
        testLOS,
        streamDistance,
        worldId,
        interiorId,
        playerId,
        areaId,
        priority,
        charset || "utf8",
      );
    } else {
      if (Array.isArray(worldId)) worldId = -1;
      else worldId ??= -1;
      if (Array.isArray(interiorId)) interiorId = -1;
      else interiorId ??= -1;
      if (Array.isArray(playerId)) playerId = -1;
      else playerId ??= -1;
      if (Array.isArray(areaId)) areaId = -1;
      else areaId ??= -1;

      this._id = Dynamic3DTextLabel.__inject__.create(
        charset || "utf8",
        text,
        rgba(color),
        x,
        y,
        z,
        drawDistance,
        attachedPlayer,
        attachedVehicle,
        testLOS,
        worldId,
        interiorId,
        playerId,
        streamDistance,
        areaId,
        priority,
      );
    }
    dynamic3DTextLabelPool.set(this.id, this);
    return this;
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   */
  destroy(): this {
    if (this.id === StreamerMiscellaneous.INVALID_ID && !INTERNAL_FLAGS.skip)
      throw new DynamicTextLabelException("Cannot destroy before create");
    if (!INTERNAL_FLAGS.skip) {
      Dynamic3DTextLabel.__inject__.destroy(this.id);
    }
    dynamic3DTextLabelPool.delete(this.id);
    this._id = StreamerMiscellaneous.INVALID_ID;
    return this;
  }
  isValid(): boolean {
    if (INTERNAL_FLAGS.skip && this.id !== StreamerMiscellaneous.INVALID_ID) return true;
    return Dynamic3DTextLabel.isValid(this.id);
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   */
  getColor(): string | number {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot get color before create");
    if (!this.sourceInfo) {
      return Streamer.getIntData(StreamerItemTypes.TEXT_3D_LABEL, this._id, E_STREAMER.COLOR);
    }
    return this.sourceInfo.color;
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   */
  getCharset(): void | string {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot get charset before create");
    return this.sourceInfo?.charset;
  }
  getText() {
    return Dynamic3DTextLabel.__inject__.getText(this.id, this.sourceInfo?.charset || "utf8");
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   * @throws {I18nException} When `charset` is an unknown character encoding.
   */
  updateText(color: string | number, text: string, charset?: string): number {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot update text before create");
    const _charset = charset || this.sourceInfo?.charset || "utf8";
    if (this.sourceInfo) {
      this.sourceInfo.charset = _charset;
    }
    const ret = Dynamic3DTextLabel.__inject__.updateText(this.id, rgba(color), text, _charset);
    if (ret && this.sourceInfo) this.sourceInfo.color = color;
    return ret;
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   */
  toggleCallbacks(toggle = true): number {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot toggle callbacks before create");
    return Streamer.toggleItemCallbacks(StreamerItemTypes.TEXT_3D_LABEL, this.id, toggle);
  }
  isToggleCallbacks(): boolean {
    if (this.id === StreamerMiscellaneous.INVALID_ID) return false;
    return Streamer.isToggleItemCallbacks(StreamerItemTypes.TEXT_3D_LABEL, this.id);
  }
  setOffsets(offsetX: number, offsetY: number, offsetZ: number) {
    if (this.id === StreamerMiscellaneous.INVALID_ID) return 0;
    const ret = Streamer.setFloatData(
      StreamerItemTypes.TEXT_3D_LABEL,
      this.id,
      E_STREAMER.ATTACH_OFFSET_X,
      offsetX,
    );
    Streamer.setFloatData(
      StreamerItemTypes.TEXT_3D_LABEL,
      this.id,
      E_STREAMER.ATTACH_OFFSET_Y,
      offsetY,
    );
    Streamer.setFloatData(
      StreamerItemTypes.TEXT_3D_LABEL,
      this.id,
      E_STREAMER.ATTACH_OFFSET_Z,
      offsetZ,
    );
    if (this.sourceInfo) {
      this.sourceInfo.x = offsetX;
      this.sourceInfo.y = offsetY;
      this.sourceInfo.z = offsetZ;
    }
    return ret;
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   */
  attachToPlayer(
    player: Player | InvalidEnum.PLAYER_ID,
    offsetX: number,
    offsetY: number,
    offsetZ: number,
  ): number {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot attachToPlayer before created");
    const playerId = typeof player === "number" ? player : player.id;
    const ret = Streamer.setIntData(
      StreamerItemTypes.TEXT_3D_LABEL,
      this.id,
      E_STREAMER.ATTACHED_PLAYER,
      playerId,
    );
    if (playerId !== InvalidEnum.PLAYER_ID) {
      this.setOffsets(offsetX, offsetY, offsetZ);
    }
    if (this.sourceInfo) {
      this.sourceInfo.attachedPlayer = playerId;
    }
    return ret;
  }
  /**
   * @throws {DynamicTextLabelException} When called before `create`().
   */
  attachToVehicle(
    vehicle: Vehicle | InvalidEnum.VEHICLE_ID,
    offsetX: number,
    offsetY: number,
    offsetZ: number,
  ): number {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicTextLabelException("Cannot attachToVehicle before created");
    const vehicleId = typeof vehicle === "number" ? vehicle : vehicle.id;
    const ret = Streamer.setIntData(
      StreamerItemTypes.TEXT_3D_LABEL,
      this.id,
      E_STREAMER.ATTACHED_VEHICLE,
      vehicleId,
    );
    if (vehicleId !== InvalidEnum.VEHICLE_ID) {
      this.setOffsets(offsetX, offsetY, offsetZ);
    }
    if (this.sourceInfo) {
      this.sourceInfo.attachedVehicle = vehicleId;
    }
    return ret;
  }
  static isValid = IsValidDynamic3DTextLabel;
  static togglePlayerUpdate(player: Player, update = true) {
    return Streamer.toggleItemUpdate(player, StreamerItemTypes.TEXT_3D_LABEL, update);
  }
  static hideForPlayer(player: Player, z = -50000) {
    Streamer.updateEx(player, 0, 0, z);
    return this.togglePlayerUpdate(player, false);
  }
  static showForPlayer(player: Player, z = -50000) {
    const pos = player.getPos();
    if (pos.ret) {
      Streamer.updateEx(player, pos.x, pos.y, pos.z);
    } else {
      Streamer.updateEx(player, 0, 0, z);
    }
    return this.togglePlayerUpdate(player, true);
  }
  static getInstance(id: number) {
    return dynamic3DTextLabelPool.get(id);
  }
  static getInstances() {
    return [...dynamic3DTextLabelPool.values()];
  }

  static __inject__ = {
    create: CreateDynamic3DTextLabel,
    createEx: CreateDynamic3DTextLabelEx,
    getText: GetDynamic3DTextLabelText,
    updateText: UpdateDynamic3DTextLabelText,
    destroy: DestroyDynamic3DTextLabel,
    isValid: IsValidDynamic3DTextLabel,
  };
}
