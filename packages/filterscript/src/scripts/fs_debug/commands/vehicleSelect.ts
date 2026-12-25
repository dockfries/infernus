import {
  PlayerEvent,
  Vehicle,
  CameraCutStylesEnum,
  GameText,
  KeysEnum,
  LogLevelEnum,
  Player,
} from "@infernus/core";
import {
  gPlayerStatus,
  COLOR_RED,
  aSelNames,
  MIN_VEHICLE_ID,
  MAX_VEHICLE_ID,
  VEHICLE_DISTANCE,
  curPlayerVehM,
  curPlayerVehI,
  curServerVehP,
  COLOR_GREEN,
  aVehicleNames,
  gPlayerTimers,
} from "../constants";
import { SelStatEnum } from "../enums";
import { CUR_VEHICLE, IFsDebugOptions } from "../interfaces";
import { getVehicleModelIDFromName, getXYInFrontOfPlayer } from "../utils";

function vehicleSelect(player: Player) {
  /*
  // Make sure the player is not in skin selection before continuing
  if (gPlayerStatus.get(player) !== VEHI_SEL_STAT) {
    const timer = skinTimerID.get(player);
    clearInterval(timer);
    skinTimerID.delete(player);
    return;
  }
  */
  const { keys, leftRight } = player.getKeys();

  let p_curPlayerVehM = curPlayerVehM.get(player) || MIN_VEHICLE_ID;

  // Right key increases Vehicle MODELID
  if (leftRight === KeysEnum.KEY_RIGHT) {
    if (p_curPlayerVehM === MAX_VEHICLE_ID) {
      p_curPlayerVehM = MIN_VEHICLE_ID;
    } else {
      p_curPlayerVehM++;
    }

    curPlayerVehM.set(player, p_curPlayerVehM);

    new GameText(
      `Model ID: ${curPlayerVehM}~n~Vehicle Name: ${aVehicleNames[p_curPlayerVehM - MIN_VEHICLE_ID]}`,
      1500,
      3,
    ).forPlayer(player);

    const { z } = player.getPos();

    const { x, y } = getXYInFrontOfPlayer(player, VEHICLE_DISTANCE);
    const angle = player.getFacingAngle().angle;

    try {
      const vehId = curPlayerVehI.get(player)!;
      const oldVeh = Vehicle.getInstance(vehId);
      if (oldVeh) {
        oldVeh.destroy();
        const p_curServerVehP = curServerVehP.get(oldVeh) || ({} as CUR_VEHICLE);
        p_curServerVehP.spawn = false;
        curServerVehP.set(oldVeh, p_curServerVehP);
      }
      const veh = new Vehicle({
        modelId: p_curPlayerVehM,
        x,
        y,
        z: z + 2.0,
        zAngle: angle + 90.0,
        color: [-1, -1],
        respawnDelay: 5000,
      });
      veh.create();

      curPlayerVehI.set(player, veh.id);
      samp.logprint(`vsel vehicle select id = ${veh.id}`, LogLevelEnum.DEBUG);

      veh.linkToInterior(player.getInterior());

      curServerVehP.set(veh, {
        spawn: true,
        vModel: p_curPlayerVehM,
        vInt: player.getInterior(),
      });
    } catch (err) {
      // Vehicle.create() throws on failure; keep the old selection instead of crashing the timer
      samp.logprint(`vsel create vehicle failed: ${err}`, LogLevelEnum.ERROR);
    }
  }

  // Left key decreases Vehicle MODELID
  if (leftRight === KeysEnum.KEY_LEFT) {
    if (p_curPlayerVehM === MIN_VEHICLE_ID) {
      p_curPlayerVehM = MAX_VEHICLE_ID;
    } else {
      p_curPlayerVehM--;
    }

    curPlayerVehM.set(player, p_curPlayerVehM);

    new GameText(
      `Model ID: ${curPlayerVehM}~n~Vehicle Name: ${aVehicleNames[p_curPlayerVehM - MIN_VEHICLE_ID]}`,
      1500,
      3,
    ).forPlayer(player);

    const { z } = player.getPos();

    const { x, y } = getXYInFrontOfPlayer(player, VEHICLE_DISTANCE);
    const angle = player.getFacingAngle().angle;

    try {
      const vehId = curPlayerVehI.get(player)!;
      const oldVeh = Vehicle.getInstance(vehId);
      if (oldVeh) {
        oldVeh.destroy();
        const p_curServerVehP = curServerVehP.get(oldVeh) || ({} as CUR_VEHICLE);
        p_curServerVehP.spawn = false;
        curServerVehP.set(oldVeh, p_curServerVehP);
      }
      const veh = new Vehicle({
        modelId: p_curPlayerVehM,
        x,
        y,
        z: z + 2.0,
        zAngle: angle + 90.0,
        color: [-1, -1],
        respawnDelay: 5000,
      });
      veh.create();

      curPlayerVehI.set(player, veh.id);
      samp.logprint(`vsel vehicle select id = ${veh.id}`, LogLevelEnum.DEBUG);

      veh.linkToInterior(player.getInterior());

      curServerVehP.set(veh, {
        spawn: true,
        vModel: p_curPlayerVehM,
        vInt: player.getInterior(),
      });
    } catch (err) {
      // Vehicle.create() throws on failure; keep the old selection instead of crashing the timer
      samp.logprint(`vsel create vehicle failed: ${err}`, LogLevelEnum.ERROR);
    }
  }

  // Action key exits vehicle selection
  if (keys & KeysEnum.ACTION) {
    const vehId = curPlayerVehI.get(player);
    player.setCameraBehind();
    player.toggleControllable(true);
    player.sendClientMessage(
      COLOR_GREEN,
      `[SUCCESS]: Spawned a "${aVehicleNames[p_curPlayerVehM - MIN_VEHICLE_ID]}" (MODELID: ${p_curPlayerVehM}, VEHICLEID: ${vehId})`,
    );
    gPlayerStatus.delete(player);
    const timer = gPlayerTimers.get(player);
    if (timer) {
      clearInterval(timer);
      gPlayerTimers.delete(player);
    }
  }
}

export function registerVehicleSelect(options?: IFsDebugOptions) {
  if (options?.vehicleSelect === false) return [];

  const vehicle = PlayerEvent.onCommandText(["v", "vehicle"], ({ player, subcommand }) => {
    const status = gPlayerStatus.get(player);
    if (status) {
      player.sendClientMessage(
        COLOR_RED,
        `[ERROR]: You are already using "${aSelNames[status - 1]}".`,
      );
      return true;
    }
    if (!subcommand[0]) {
      player.sendClientMessage(COLOR_RED, "[USAGE]: /v MODELID/NAME or /vehicle MODELID/NAME");
      return true;
    }
    //***************
    // Fix by Mike! *
    //***************
    let idx = getVehicleModelIDFromName(subcommand.join(" "));
    if (idx === -1) {
      idx = Number.parseInt(subcommand[0], 10) || 0;
      if (idx < MIN_VEHICLE_ID || idx > MAX_VEHICLE_ID) {
        player.sendClientMessage(COLOR_RED, "[ERROR]: Invalid MODELID/NAME");
        return true;
      }
    }
    const { z } = player.getPos();
    const { x, y } = getXYInFrontOfPlayer(player, VEHICLE_DISTANCE);
    const a = player.getFacingAngle().angle;
    curPlayerVehM.set(player, idx);
    const veh = new Vehicle({
      modelId: idx,
      x,
      y,
      z: z + 2.0,
      zAngle: a + 90.0,
      color: [-1, -1],
      respawnDelay: 5000,
    });
    veh.create();
    curPlayerVehI.set(player, veh.id);
    veh.linkToInterior(player.getInterior());

    curServerVehP.set(veh, {
      spawn: true,
      vModel: idx,
      vInt: player.getInterior(),
    });

    player.sendClientMessage(
      COLOR_GREEN,
      `[SUCCESS]: Spawned a "${aVehicleNames[idx - MIN_VEHICLE_ID]}" (MODELID: ${idx}, VEHICLEID: ${veh.id})`,
    );
    return true;
  });

  const vehicleSel = PlayerEvent.onCommandText("vsel", ({ player }) => {
    // /vsel allows players to select a vehicle using playerkeys.
    const status = gPlayerStatus.get(player);
    if (status) {
      player.sendClientMessage(
        COLOR_RED,
        `[ERROR]: You are already using "${aSelNames[status - 1]}".`,
      );
      return true;
    }
    gPlayerStatus.set(player, SelStatEnum.VEHICLE);
    const pos = player.getPos();
    let { x, y } = pos;
    const z = pos.z;
    player.setCameraPos(x, y, z + 3.0);
    const frontXY = getXYInFrontOfPlayer(player, VEHICLE_DISTANCE);
    x = frontXY.x;
    y = frontXY.y;
    player.setCameraLookAt(x, y, z, CameraCutStylesEnum.CUT);
    player.toggleControllable(false);
    const a = player.getFacingAngle().angle;

    const idx = curPlayerVehM.get(player)!;

    const beforeVeh = curPlayerVehI.get(player);
    if (beforeVeh) {
      const veh = Vehicle.getInstance(beforeVeh);
      if (veh) {
        veh.destroy();
        curServerVehP.delete(veh);
      }
      curPlayerVehI.delete(player);
    }

    const veh = new Vehicle({
      modelId: idx,
      x,
      y,
      z: z + 2.0,
      zAngle: a + 90.0,
      color: [-1, -1],
      respawnDelay: 5000,
    });
    veh.create();
    veh.linkToInterior(player.getInterior());
    samp.logprint(`vsel vehicle start id = ${veh.id}`, LogLevelEnum.DEBUG);

    curPlayerVehI.set(player, veh.id);

    curServerVehP.set(veh, {
      spawn: true,
      vModel: idx,
      vInt: player.getInterior(),
    });

    gPlayerTimers.set(
      player,
      setInterval(() => {
        vehicleSelect(player);
      }, 200),
    );
    return true;
  });

  return [vehicle, vehicleSel];
}
