import { appendFileSync } from "node:fs";
import path from "node:path";
import { LogLevelEnum, PlayerEvent } from "@infernus/core";
import {
  aVehicleNames,
  COLOR_BLUE,
  COLOR_CYAN,
  COLOR_GREEN,
  COLOR_PINK,
  COLOR_YELLOW,
  curServerVehP,
  MIN_VEHICLE_ID,
} from "../constants";

export function registerDebugCommands() {
  const debugHelp = PlayerEvent.onCommandText("debug help", ({ player, next }) => {
    player.sendClientMessage(COLOR_BLUE, "[DEBUG]: Debug Mode 0.2 - HELP");
    player.sendClientMessage(
      COLOR_CYAN,
      "[DEBUG]: Debug Mode 0.2 is a filterscript which allows scripters",
    );
    player.sendClientMessage(
      COLOR_CYAN,
      "[DEBUG]: or people who wish to explore SA:MP 0.2's features to have access",
    );
    player.sendClientMessage(COLOR_CYAN, '[DEBUG]: to many commands and "menu\'s".');
    player.sendClientMessage(
      COLOR_YELLOW,
      "[DEBUG]: This filterscript was designed for SA:MP version 0.2",
    );
    player.sendClientMessage(COLOR_PINK, '[DEBUG]: For the command list type "/debug commands"');
    return next();
  });

  const debugCommands = PlayerEvent.onCommandText("debug commands", ({ player, next }) => {
    player.sendClientMessage(COLOR_BLUE, "[DEBUG]: Debug Mode 0.2 - COMMANDS");
    player.sendClientMessage(COLOR_CYAN, "[WORLD]: /w, /weather, /t, /time, /wsel, /g, /gravity");
    player.sendClientMessage(COLOR_CYAN, "[VEHICLES]: /v, /vehicle, /vsel");
    player.sendClientMessage(COLOR_CYAN, "[PLAYER]: /s, /skin, /ssel, /weapon, /w2");
    player.sendClientMessage(COLOR_CYAN, "[PLAYER]: /goto, /warpto, /bring, /setloc");
    player.sendClientMessage(COLOR_CYAN, "[CAMERA]: /camera, /csel");
    return next();
  });

  const debugDump = PlayerEvent.onCommandText("debug dump", ({ player, next }) => {
    player.sendClientMessage(COLOR_GREEN, "[SUCCESS]: All current server data dumped to a file.");

    const now = new Date();
    let output = `// ${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()} @ ${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}\r\n`;

    for (const [vehicle, data] of curServerVehP) {
      if (!data.spawn) continue;

      const { x, y, z } = vehicle.getPos();
      const { angle } = vehicle.getZAngle();
      const modelName = aVehicleNames[data.vModel - MIN_VEHICLE_ID];
      output += `CreateVehicle(${data.vModel}, ${x.toFixed(6)}, ${y.toFixed(6)}, ${z.toFixed(6)}, ${angle.toFixed(6)}, -1, -1, 5000); // Interior(${data.vInt}), ${modelName}\r\n`;
    }

    try {
      appendFileSync(path.resolve(process.cwd(), "DEBUG-DUMP.txt"), output, "utf8");
      samp.logprint("** Dumped current server information.", LogLevelEnum.INFO);
    } catch {
      samp.logprint('** Failed to create the file "DEBUG-DUMP.txt".\n', LogLevelEnum.ERROR);
    }
    return next();
  });

  return [debugHelp, debugCommands, debugDump];
}
