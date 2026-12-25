import type { ICommonOptions } from "filterscript/interfaces";
import type { KeysEnum } from "@infernus/core";
import { LimitsEnum, LogLevelEnum, Player, Vehicle, VehicleModelInfoEnum } from "@infernus/core";
import { degreesToRadians } from "shared/utils/convert";

export const isKeyJustDown = (key: KeysEnum, newKeys: KeysEnum, oldKeys: KeysEnum) => {
  if (newKeys & key && !(oldKeys & key)) return true;
  return false;
};

export const playSoundForAll = (soundId: number, x: number, y: number, z: number) => {
  Player.getInstances().forEach((p) => {
    if (p.isConnected()) p.playSound(soundId, x, y, z);
  });
};

export const playSoundForPlayersInRange = (
  soundId: number,
  range: number,
  x: number,
  y: number,
  z: number,
) => {
  Player.getInstances().forEach((p) => {
    if (p.isConnected() && p.isInRangeOfPoint(range, x, y, z)) p.playSound(soundId, x, y, z);
  });
};

export const log = (options: ICommonOptions, msg: string) => {
  if (options.debug) samp.logprint(msg, LogLevelEnum.DEBUG);
};

export const RETURN_USER_FAILURE = -1;
export const RETURN_USER_MULTIPLE = -2;

export function returnUser(idOrName: string) {
  const text = idOrName.trimStart();
  if (!text) return RETURN_USER_FAILURE;

  if (/^[+-]?\d+$/.test(text)) {
    const userid = Number(text);
    if (userid >= 0 && userid < LimitsEnum.MAX_PLAYERS) {
      return Player.getInstance(userid) ? userid : RETURN_USER_FAILURE;
    }
  }

  let count = 0;
  let userid = RETURN_USER_FAILURE;
  const lowerText = text.toLowerCase();
  for (const player of Player.getInstances()) {
    const name = player.getName().name;
    if (!name.toLowerCase().startsWith(lowerText)) continue;
    if (name.length === text.length) return player.id;
    count++;
    userid = player.id;
  }

  if (count === 0) return RETURN_USER_FAILURE;
  if (count > 1) return RETURN_USER_MULTIPLE;
  return userid;
}

export function spawnVehicleInFrontOfPlayer(
  player: Player,
  vehicleModel: number,
  color1: number,
  color2: number,
) {
  const { x, y, z } = player.getPos();

  let facing = player.getFacingAngle().angle;

  const { x: size_x, z: size_z } = Vehicle.getModelInfo(vehicleModel, VehicleModelInfoEnum.SIZE);

  const distance = size_x + 0.5;

  const _x = x + distance * Math.sin(degreesToRadians(-facing));
  const _y = y + distance * Math.cos(degreesToRadians(-facing));

  facing += 90.0;
  if (facing > 360.0) facing -= 360.0;

  const veh = new Vehicle({
    modelId: vehicleModel,
    x: _x,
    y: _y,
    z: z + size_z * 0.25,
    zAngle: facing,
    color: [color1, color2],
    respawnDelay: -1,
  });
  veh.create();
  return veh;
}
