//-------------------------------------------------
//
//  NPC initialisation for Grand Larceny
//
//-------------------------------------------------

import { LogLevelEnum, Vehicle, GameMode, Npc, PlayerEvent, PlayerStateEnum } from "@infernus/core";
import { npcNames, spawnInfo, vehCreateInfo } from "./constants";
import type { IGlNpcsFS } from "./interfaces";
import { initNpcModes } from "./npcmodes";

function setVehicleTireStatus(vehicle: Vehicle, tireStatus: number) {
  const { panels, doors, lights } = vehicle.getDamageStatus();
  vehicle.updateDamageStatus(panels, doors, lights, tireStatus);
}

export const GlNpcs: IGlNpcsFS = {
  name: "gl_npcs",
  load(options) {
    //-------------------------------------------------
    // IMPORTANT: This restricts NPCs connecting from
    // an IP address outside this server. If you need
    // to connect NPCs externally you will need to modify
    // the code in this callback.

    const vehCreatedInfo: Record<string, Vehicle> = {};

    Object.entries(vehCreateInfo).forEach(([npcName, vehInfo]) => {
      try {
        vehCreatedInfo[npcName] = new Vehicle(vehInfo, true);
        vehCreatedInfo[npcName].create();
      } catch (err) {
        samp.logprint(`NPC vehicle create failed for ${npcName}: ${err}`, LogLevelEnum.ERROR);
      }
    });

    const offConnect = PlayerEvent.onConnect(({ player, next }) => {
      if (!player.isNpc()) return next();
      let ip_addr_server =
        GameMode.getConsoleVarAsString("network.bind").consoleVar ||
        GameMode.getConsoleVarAsString("bind").consoleVar;
      const ip_addr_npc = player.getIp().ip;

      if (!ip_addr_server) ip_addr_server = "127.0.0.1";

      if (ip_addr_npc.toLowerCase() !== ip_addr_server.toLowerCase()) {
        // this bot is remote connecting
        samp.logprint(
          `NPC: Got a remote NPC connecting from ${ip_addr_npc} and I'm kicking it.`,
          LogLevelEnum.WARNING,
        );
        player.kick();
        return false;
      }

      samp.logprint(`NPC: Connection from ${ip_addr_npc} is allowed.`, LogLevelEnum.INFO);
      return next();
    });

    const offRequestClass = PlayerEvent.onRequestClass(({ player, next }) => {
      if (!player.isNpc()) return next(); // We only deal with NPC players in this script

      const playerName = player.getName().name;

      if (playerName in spawnInfo) {
        const [team, skin, x, y, z, rotation] = spawnInfo[playerName as keyof typeof spawnInfo];
        player.setSpawnInfo(team, skin, x, y, z, rotation, -1, -1, -1, -1, -1, -1);
      }

      return next();
    });

    const offStateChange = PlayerEvent.onStateChange(({ player, newState, next }) => {
      if (!player.isNpc()) return next();

      if (newState !== PlayerStateEnum.ONFOOT) return next();

      const playerName = player.getName().name;

      if (playerName in vehCreatedInfo) {
        player.setColor(0xffffffff);

        const veh = vehCreatedInfo[playerName];
        if (!veh.isValid()) return next();

        Npc.getInstance(player.id)!.putInVehicle(veh, 0);

        if (playerName === "DriverTest2") {
          setVehicleTireStatus(veh!, 0xff);
        }
      }

      return next();
    });

    npcNames.slice(0, 6).forEach((name) => {
      new Npc(name).create().spawn();
    });

    // Testing
    if (options && options.test) {
      npcNames.slice(6).forEach((name) => {
        new Npc(name).create().spawn();
      });
    }

    return [
      offConnect,
      offRequestClass,
      offStateChange,
      ...initNpcModes(),
      () => {
        Object.values(vehCreatedInfo).forEach((veh) => {
          if (veh.isValid()) {
            veh.destroy();
          }
        });
      },
    ];
  },
  unload() {},
};
