import { Checkpoint, DynamicMapIcon, MapIconStyles, PlayerEvent } from "@infernus/core";
import type { Player } from "@infernus/core";

const mapIconArr = new WeakMap<Player, (DynamicMapIcon | undefined)[]>();
const getPlayerMapIcons = (player: Player) => {
  let icons = mapIconArr.get(player);
  if (!icons) {
    icons = [];
    mapIconArr.set(player, icons);
  }
  return icons;
};

export function createMapIconCommands() {
  const replaceMapIcon = (player: Player, slot: number, icon: DynamicMapIcon) => {
    const icons = getPlayerMapIcons(player);
    const old = icons[slot];
    if (old?.isValid()) old.destroy();
    icons[slot] = icon.create();
  };

  const mapicontest = PlayerEvent.onCommandText("mapicontest", ({ player, next }) => {
    const pos = player.getPos();
    if (!pos.ret) return next();
    const { x, y, z } = pos;
    Checkpoint.set(player, x, y, z, 5.0);
    replaceMapIcon(
      player,
      1,
      new DynamicMapIcon({
        playerId: player.id,
        x: x + 50.0,
        y,
        z,
        type: 52,
        color: 0,
        style: MapIconStyles.LOCAL_CHECKPOINT,
      }),
    );
    replaceMapIcon(
      player,
      2,
      new DynamicMapIcon({
        playerId: player.id,
        x: x + 100.0,
        y,
        z,
        type: 53,
        color: 0,
        style: MapIconStyles.LOCAL_CHECKPOINT,
      }),
    );
    replaceMapIcon(
      player,
      3,
      new DynamicMapIcon({
        playerId: player.id,
        x: x + 150.0,
        y,
        z,
        type: 54,
        color: 0,
        style: MapIconStyles.LOCAL_CHECKPOINT,
      }),
    );
    replaceMapIcon(
      player,
      4,
      new DynamicMapIcon({
        playerId: player.id,
        x: x + 200.0,
        y,
        z,
        type: 55,
        color: 0,
        style: MapIconStyles.LOCAL_CHECKPOINT,
      }),
    );
    replaceMapIcon(
      player,
      5,
      new DynamicMapIcon({
        playerId: player.id,
        x: x + 250.0,
        y,
        z,
        type: 0,
        color: 0x00ff00ff,
      }),
    );
    return next();
  });

  const mapicondel = PlayerEvent.onCommandText("mapicondel", ({ player, next }) => {
    const icons = mapIconArr.get(player);
    if (!icons) return next();
    for (let slot = 1; slot <= 5; slot++) {
      const icon = icons[slot];
      if (icon?.isValid()) icon.destroy();
      icons[slot] = undefined;
    }
    return next();
  });

  const mapicontest2 = PlayerEvent.onCommandText("mapicontest2", ({ player, next }) => {
    const pos = player.getPos();
    if (!pos.ret) return next();
    const { x, y, z } = pos;
    replaceMapIcon(
      player,
      0,
      new DynamicMapIcon({
        playerId: player.id,
        x,
        y,
        z,
        type: 33,
        color: 0,
        style: MapIconStyles.GLOBAL,
      }),
    );
    replaceMapIcon(
      player,
      2,
      new DynamicMapIcon({
        playerId: player.id,
        x: x + 100,
        y,
        z,
        type: 55,
        color: 0,
        style: MapIconStyles.LOCAL,
      }),
    );
    return next();
  });

  return [mapicontest, mapicondel, mapicontest2];
}
