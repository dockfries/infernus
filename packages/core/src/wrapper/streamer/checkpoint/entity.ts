import type { Player } from "core/components/player";
import type { IDynamicCheckPoint } from "core/interfaces";
import {
  CreateDynamicCP,
  CreateDynamicCPEx,
  DestroyDynamicCP,
  GetPlayerVisibleDynamicCP,
  IsPlayerInDynamicCP,
  IsValidDynamicCP,
  StreamerDistances,
  StreamerItemTypes,
  StreamerMiscellaneous,
  TogglePlayerAllDynamicCPs,
  TogglePlayerDynamicCP,
} from "@infernus/streamer";
import { Streamer } from "../common";
import { INTERNAL_FLAGS } from "core/components/gamemode/event";
import { dynamicCheckpointPool } from "core/utils/pools";
import { DynamicCheckPointException } from "core/exceptions";

export class DynamicCheckpoint {
  private sourceInfo: IDynamicCheckPoint | null = null;
  private _id: number = StreamerMiscellaneous.INVALID_ID;
  get id(): number {
    return this._id;
  }
  /**
   * @throws {DynamicCheckPointException} When constructed with an invalid id.
   */
  constructor(checkPointOrId: IDynamicCheckPoint | number) {
    if (typeof checkPointOrId === "number") {
      if (checkPointOrId === StreamerMiscellaneous.INVALID_ID) {
        throw new DynamicCheckPointException("Invalid id");
      }

      const obj = DynamicCheckpoint.getInstance(checkPointOrId);
      if (obj) {
        return obj;
      }
      this._id = checkPointOrId;
      dynamicCheckpointPool.set(this._id, this);
    } else {
      this.sourceInfo = checkPointOrId;
    }
  }
  /**
   * @throws {DynamicCheckPointException} When `size` is less than 0.
   */
  create(): this {
    if (this.id !== StreamerMiscellaneous.INVALID_ID)
      throw new DynamicCheckPointException("Cannot create again");
    if (!this.sourceInfo) throw new DynamicCheckPointException("Cannot create with only id");
    let { streamDistance, worldId, interiorId, playerId, areaId, priority } = this.sourceInfo;
    const { size, x, y, z, extended } = this.sourceInfo;

    if (size < 0) throw new DynamicCheckPointException("Invalid checkpoint size");

    streamDistance ??= StreamerDistances.CP_SD;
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

      this._id = DynamicCheckpoint.__inject__.createEx(
        x,
        y,
        z,
        size,
        streamDistance,
        worldId,
        interiorId,
        playerId,
        areaId,
        priority,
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

      this._id = DynamicCheckpoint.__inject__.create(
        x,
        y,
        z,
        size,
        worldId,
        interiorId,
        playerId,
        streamDistance,
        areaId,
        priority,
      );
    }

    dynamicCheckpointPool.set(this._id, this);
    return this;
  }
  /**
   * @throws {DynamicCheckPointException} When called before `create`().
   */
  destroy(): this {
    if (this.id === StreamerMiscellaneous.INVALID_ID && !INTERNAL_FLAGS.skip)
      throw new DynamicCheckPointException("Cannot destroy the checkpoint before create");
    if (!INTERNAL_FLAGS.skip) {
      DynamicCheckpoint.__inject__.destroy(this.id);
    }
    dynamicCheckpointPool.delete(this.id);
    this._id = StreamerMiscellaneous.INVALID_ID;
    return this;
  }
  isValid(): boolean {
    if (INTERNAL_FLAGS.skip && this.id !== StreamerMiscellaneous.INVALID_ID) return true;
    return DynamicCheckpoint.isValid(this.id);
  }
  /**
   * @throws {DynamicCheckPointException} When called before `create`().
   */
  togglePlayer(player: Player, toggle: boolean): this {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicCheckPointException("Cannot toggle the player before create");
    DynamicCheckpoint.__inject__.togglePlayer(player.id, this.id, toggle);
    return this;
  }
  isPlayerIn(player: Player): boolean {
    if (this.id === StreamerMiscellaneous.INVALID_ID) return false;
    return DynamicCheckpoint.__inject__.isPlayerIn(player.id, this.id);
  }
  /**
   * @throws {DynamicCheckPointException} When called before `create`().
   */
  toggleCallbacks(toggle = true): number {
    if (this.id === StreamerMiscellaneous.INVALID_ID)
      throw new DynamicCheckPointException("Cannot toggle callbacks before create");
    return Streamer.toggleItemCallbacks(StreamerItemTypes.CP, this.id, toggle);
  }
  isToggleCallbacks(): boolean {
    if (this.id === StreamerMiscellaneous.INVALID_ID) return false;
    return Streamer.isToggleItemCallbacks(StreamerItemTypes.CP, this.id);
  }
  static isValid = IsValidDynamicCP;
  static togglePlayerAll(player: Player, toggle: boolean, exceptions: number[] = [-1]): number {
    return DynamicCheckpoint.__inject__.togglePlayerAll(player.id, toggle, exceptions);
  }
  static getPlayerVisible(player: Player) {
    return dynamicCheckpointPool.get(DynamicCheckpoint.__inject__.getPlayerVisible(player.id));
  }
  static togglePlayerUpdate(player: Player, update = true) {
    return Streamer.toggleItemUpdate(player, StreamerItemTypes.CP, update);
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
    return dynamicCheckpointPool.get(id);
  }
  static getInstances() {
    return [...dynamicCheckpointPool.values()];
  }

  static __inject__ = {
    create: CreateDynamicCP,
    createEx: CreateDynamicCPEx,
    destroy: DestroyDynamicCP,
    getPlayerVisible: GetPlayerVisibleDynamicCP,
    isPlayerIn: IsPlayerInDynamicCP,
    togglePlayerAll: TogglePlayerAllDynamicCPs,
    togglePlayer: TogglePlayerDynamicCP,
  };
}
