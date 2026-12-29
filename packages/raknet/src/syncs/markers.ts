import { BitStream } from "raknet/bitStream";
import { SyncId, SyncReader, SyncWriter } from "raknet/decorators";
import { PacketIdList, PacketRpcValueType } from "raknet/enums";
import type { IMarkersSync, IPacketListSync } from "raknet/interfaces";
import { LimitsEnum } from "@infernus/core";

@SyncId(PacketIdList.MarkersSync)
export class MarkersSync extends BitStream implements IPacketListSync {
  constructor(private bs: BitStream) {
    super(bs);
  }

  @SyncReader
  readSync() {
    const data: Partial<IMarkersSync> = {};

    data.playerPositionX = new Array(LimitsEnum.MAX_PLAYERS).fill(0);
    data.playerPositionY = new Array(LimitsEnum.MAX_PLAYERS).fill(0);
    data.playerPositionZ = new Array(LimitsEnum.MAX_PLAYERS).fill(0);
    data.playerIsParticipant = new Array(LimitsEnum.MAX_PLAYERS).fill(false);
    data.playerIsActive = new Array(LimitsEnum.MAX_PLAYERS).fill(false);

    const [numberOfPlayers] = this.bs.readInt32();

    if (numberOfPlayers < 0 || numberOfPlayers > LimitsEnum.MAX_PLAYERS) {
      return null;
    }

    data.numberOfPlayers = numberOfPlayers;

    for (let i = 0; i < numberOfPlayers; i++) {
      const [playerId] = this.bs.readUint16();

      if (playerId >= LimitsEnum.MAX_PLAYERS) {
        return null;
      }

      data.playerIsParticipant[playerId] = true;

      const [isActive] = this.bs.readCompressedBool();

      if (isActive) {
        data.playerIsActive[playerId] = true;

        const [x, y, z] = this.bs.readValue(
          [PacketRpcValueType.Int16],
          [PacketRpcValueType.Int16],
          [PacketRpcValueType.Int16],
        );

        data.playerPositionX[playerId] = x;
        data.playerPositionY[playerId] = y;
        data.playerPositionZ[playerId] = z;
      }
    }
    return data as IMarkersSync | null;
  }

  @SyncWriter
  writeSync(data: IMarkersSync) {
    this.bs.writeValue(PacketRpcValueType.Int32, data.numberOfPlayers);

    for (let i = 0; i < LimitsEnum.MAX_PLAYERS; i++) {
      if (!data.playerIsParticipant[i]) {
        continue;
      }

      this.bs.writeValue(
        [PacketRpcValueType.UInt16, i],
        [PacketRpcValueType.CBool, data.playerIsActive[i]],
      );

      if (data.playerIsActive[i]) {
        this.bs.writeValue(
          [PacketRpcValueType.Int16, data.playerPositionX[i]],
          [PacketRpcValueType.Int16, data.playerPositionY[i]],
          [PacketRpcValueType.Int16, data.playerPositionZ[i]],
        );
      }
    }
  }
}
