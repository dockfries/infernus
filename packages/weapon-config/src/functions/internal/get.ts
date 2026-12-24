import { Player } from "@infernus/core";
import { orig_playerMethods } from "../../hooks/origin";

export function getRotationQuaternion(x: number, y: number, z: number) {
  const toRadians = Math.PI / 180;
  const cx = Math.cos(-0.5 * x * toRadians);
  const sx = Math.sin(-0.5 * x * toRadians);
  const cy = Math.cos(-0.5 * y * toRadians);
  const sy = Math.sin(-0.5 * y * toRadians);
  const cz = Math.cos(-0.5 * z * toRadians);
  const sz = Math.sin(-0.5 * z * toRadians);

  const qw = cx * cy * cz + sx * sy * sz;
  const qx = cx * sy * sz + sx * cy * cz;
  const qy = cx * sy * cz - sx * cy * sz;
  const qz = cx * cy * sz - sx * sy * cz;

  return { qw, qx, qy, qz };
}

export function getPlayerActualSkin(player: Player) {
  let skin = orig_playerMethods.getCustomSkin.call(player);
  if (skin === 0) {
    skin = orig_playerMethods.getSkin.call(player);
  }
  return skin;
}
