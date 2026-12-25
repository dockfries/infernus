import { PlayerEvent, Player } from "@infernus/core";
import { COLOR_RED, COLOR_GREEN, aWeaponNames } from "../constants";
import { IFsDebugOptions } from "../interfaces";
import { getXYInFrontOfPlayer, getWeaponModelIDFromName } from "../utils";

export function registerMiscCommands(options?: IFsDebugOptions) {
  if (options?.miscCommands === false) return [];

  const goto = PlayerEvent.onCommandText(["goto", "warpto"], ({ player, subcommand }) => {
    if (!subcommand[0]) {
      player.sendClientMessage(COLOR_RED, "[USAGE]: /goto PLAYERID (X_OFFSET Y_OFFSET Z_OFFSET)");
      return true;
    }
    const id = Number.parseInt(subcommand[0], 10) || 0;
    if (!Player.isConnected(id)) {
      player.sendClientMessage(COLOR_RED, "[ERROR]: Not connected PLAYERID.");
      return true;
    }
    const pInstance = Player.getInstance(id)!;
    const interior = pInstance.getInterior();
    const pos = pInstance.getPos();
    let x = pos.x;
    let y = pos.y;
    let z = pos.z;
    if (!subcommand[1]) {
      const frontXY = getXYInFrontOfPlayer(pInstance, 1.5);
      x = frontXY.x;
      y = frontXY.y;
      player.setInterior(interior);
      player.setPos(x, y, z);
      const pName = pInstance.getName().name;
      player.sendClientMessage(COLOR_GREEN, `[SUCCESS]: You have warped to ${pName} (ID: ${id}).`);
      return true;
    }
    x += Number.parseFloat(subcommand[1]) || 0;
    if (subcommand[2]) {
      y += Number.parseFloat(subcommand[2]) || 0;
    }
    if (subcommand[3]) {
      z += Number.parseFloat(subcommand[3]) || 0;
    }
    const pVeh = player.getVehicle();
    if (pVeh) {
      pVeh.setPos(x, y, z);
      pVeh.linkToInterior(interior);
    } else {
      player.setPos(x, y, z);
    }
    player.setInterior(interior);
    const pName = pInstance.getName().name;
    player.sendClientMessage(COLOR_GREEN, `[SUCCESS]: You have warped to ${pName} (ID: ${id}).`);
    return true;
  });

  const setLocation = PlayerEvent.onCommandText("setloc", ({ player, subcommand }) => {
    if (!subcommand[0]) {
      player.sendClientMessage(COLOR_RED, "[USAGE]: /setloc X Y Z INTERIOR");
      return true;
    }
    const x = Number.parseFloat(subcommand[0]) || 0;
    const y = Number.parseFloat(subcommand[1]) || 0;
    const z = Number.parseFloat(subcommand[2]) || 0;
    const interior = Number.parseInt(subcommand[3], 10) || 0;
    const pVeh = player.getVehicle();
    if (pVeh) {
      pVeh.setPos(x, y, z);
      pVeh.linkToInterior(interior);
    } else {
      player.setPos(x, y, z);
    }
    player.setInterior(interior);
    return true;
  });

  const bring = PlayerEvent.onCommandText("bring", ({ player, subcommand }) => {
    if (!subcommand[0]) {
      player.sendClientMessage(COLOR_RED, "[USAGE]: /bring PLAYERID (X_OFFSET Y_OFFSET Z_OFFSET)");
      return true;
    }
    const id = Number.parseInt(subcommand[0], 10) || 0;
    if (!Player.isConnected(id)) {
      player.sendClientMessage(COLOR_RED, "[ERROR]: Not connected PLAYERID.");
      return true;
    }
    const pInstance = Player.getInstance(id)!;
    const interior = player.getInterior();
    const pos = player.getPos();
    let x = pos.x;
    let y = pos.y;
    let z = pos.z;
    if (!subcommand[1]) {
      const frontXY = getXYInFrontOfPlayer(player, 1.5);
      x = frontXY.x;
      y = frontXY.y;
      pInstance.setInterior(interior);
      pInstance.setPos(x, y, z);
      const pName = pInstance.getName().name;
      player.sendClientMessage(
        COLOR_GREEN,
        `[SUCCESS]: You have brought ${pName} (ID: ${id}) to you.`,
      );
      return true;
    }
    x += Number.parseFloat(subcommand[1]) || 0;
    if (subcommand[2]) {
      y += Number.parseFloat(subcommand[2]) || 0;
    }
    if (subcommand[3]) {
      z += Number.parseFloat(subcommand[3]) || 0;
    }
    const pVeh = pInstance.getVehicle();
    if (pVeh) {
      pVeh.setPos(x, y, z);
      pVeh.linkToInterior(interior);
    } else {
      pInstance.setPos(x, y, z);
    }
    pInstance.setInterior(interior);
    const pName = pInstance.getName().name;
    player.sendClientMessage(
      COLOR_GREEN,
      `[SUCCESS]: You have brought ${pName} (ID: ${id}) to you.`,
    );
    return true;
  });

  const weapon = PlayerEvent.onCommandText(["weapon", "w2"], ({ player, subcommand }) => {
    if (!subcommand[0]) {
      player.sendClientMessage(
        COLOR_RED,
        "[USAGE]: /w2 WEAPONID/NAME (AMMO) or /weapon WEAPONID/NAME (AMMO)",
      );
      return true;
    }
    let weaponId = getWeaponModelIDFromName(subcommand[0]);
    if (weaponId === -1) {
      weaponId = Number.parseInt(subcommand[0], 10) || 0;
      if (weaponId < 0 || weaponId > 47) {
        player.sendClientMessage(COLOR_RED, "[ERROR]: Invalid WEAPONID/NAME");
        return true;
      }
    }
    if (!subcommand[1]) {
      player.giveWeapon(weaponId, 500);
      player.sendClientMessage(
        COLOR_GREEN,
        `[SUCCESS]: You were given weapon ${aWeaponNames[weaponId]} (ID: ${weaponId}) with 500 ammo.`,
      );
      return true;
    }
    const idx = Number.parseInt(subcommand[1], 10) || 0;
    player.giveWeapon(weaponId, idx);
    player.sendClientMessage(
      COLOR_GREEN,
      `[SUCCESS]: You were given weapon ${aWeaponNames[weaponId]} (ID: ${weaponId}) with ${idx} ammo.`,
    );
    return true;
  });

  return [goto, setLocation, bring, weapon];
}
