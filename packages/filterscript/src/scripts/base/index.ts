// Base FS
// Contains /pm /kick /ban commands.

import type { IFilterScript } from "@infernus/core";
import { LogLevelEnum, Player, PlayerEvent } from "@infernus/core";
import { ColorEnum } from "./enums/color";

const kickTimer = new Map<number, NodeJS.Timeout>();
const banTimer = new Map<number, NodeJS.Timeout>();

export const Base: IFilterScript = {
  name: "base",
  load() {
    // PM Command
    const pm = PlayerEvent.onCommandText("pm", ({ player, subcommand, next }) => {
      if (!subcommand.length || subcommand[0].length > 4) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "Usage: /pm (id) (message)");
        return next();
      }

      const [id, ...messageParts] = subcommand;
      const gMessage = messageParts.join(" ");

      if (!gMessage) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "Usage: /pm (id) (message)");
        return next();
      }

      if (!Player.isConnected(+id)) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "/pm : Bad player ID");
        return next();
      }

      if (player.id === +id) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "You cannot PM yourself");
        return next();
      }

      const iPlayer = Player.getInstance(+id)!;
      const iName = iPlayer.getName().name;
      const pName = player.getName().name;

      let message = `>> ${iName}(${id}): ${gMessage}`;
      player.sendClientMessage(ColorEnum.PM_OUTGOING, message);

      message = `** ${pName}(${player.id}): ${gMessage}`;
      iPlayer.sendClientMessage(ColorEnum.PM_INCOMING, message);
      iPlayer.playSound(1085, 0.0, 0.0, 0.0);

      samp.logprint(`PM: ${message}`, LogLevelEnum.INFO);

      return next();
    });

    //Kick Command
    const kick = PlayerEvent.onCommandText("kick", ({ player, subcommand, next }) => {
      if (!player.isAdmin()) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "/kick : You are not an admin");
        return next();
      }

      if (!subcommand.length || subcommand[0].length > 4) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "Usage: /kick (id) [reason]");
        return next();
      }

      const [id, ...messageParts] = subcommand;
      const gMessage = messageParts.join(" ");

      if (!Player.isConnected(+id)) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "/kick : Bad player ID");
        return next();
      }

      const iPlayer = Player.getInstance(+id)!;
      const iName = iPlayer.getName().name;

      iPlayer.sendClientMessage(
        ColorEnum.ADMINFS_MESSAGE,
        "-- You have been kicked from the server.",
      );

      if (gMessage) {
        const message = `Reason: ${gMessage}`;
        iPlayer.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, message);
      }

      const message = `>> ${iName}(${id}) has been kicked.`;
      player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, message);

      if (kickTimer.has(iPlayer.id)) {
        clearTimeout(kickTimer.get(iPlayer.id)!);
        kickTimer.delete(iPlayer.id);
      }

      const timer = setTimeout(() => {
        iPlayer.kick();
        kickTimer.delete(iPlayer.id);
      }, iPlayer.getPing() + 100);

      kickTimer.set(iPlayer.id, timer);

      return next();
    });

    //Ban Command
    const ban = PlayerEvent.onCommandText("ban", ({ player, subcommand, next }) => {
      if (!player.isAdmin()) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "/ban : You are not an admin");
        return next();
      }

      if (!subcommand.length || subcommand[0].length > 4) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "Usage: /ban (id) [reason]");
        return next();
      }

      const [id, ...messageParts] = subcommand;
      const gMessage = messageParts.join(" ");

      if (!Player.isConnected(+id)) {
        player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, "/ban : Bad player ID");
        return next();
      }

      const iPlayer = Player.getInstance(+id)!;
      const iName = iPlayer.getName().name;

      iPlayer.sendClientMessage(
        ColorEnum.ADMINFS_MESSAGE,
        "-- You have been baned from the server.",
      );

      if (gMessage) {
        const message = `Reason: ${gMessage}`;
        iPlayer.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, message);
      }

      const message = `>> ${iName}(${id}) has been banned.`;
      player.sendClientMessage(ColorEnum.ADMINFS_MESSAGE, message);

      if (banTimer.has(iPlayer.id)) {
        clearTimeout(banTimer.get(iPlayer.id)!);
        banTimer.delete(iPlayer.id);
      }

      const timer = setTimeout(() => {
        iPlayer.ban();
        banTimer.delete(iPlayer.id);
      }, iPlayer.getPing() + 100);

      banTimer.set(iPlayer.id, timer);

      return next();
    });

    samp.logprint("\n--Base FS loaded.\n", LogLevelEnum.INFO);

    return [pm, kick, ban];
  },
  unload() {
    kickTimer.forEach((timer) => {
      if (timer) {
        clearTimeout(timer);
      }
    });
    kickTimer.clear();

    banTimer.forEach((timer) => {
      if (timer) {
        clearTimeout(timer);
      }
    });
    banTimer.clear();
  },
};
