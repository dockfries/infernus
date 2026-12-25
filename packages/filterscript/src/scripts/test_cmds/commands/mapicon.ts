import { DynamicMapIcon, PlayerEvent, DynamicCheckpoint, MapIconStyles } from "@infernus/core";

const mapIconArr: (DynamicMapIcon | undefined)[] = [];

export function createMapIconCommands() {
  const replaceMapIcon = (slot: number, icon: DynamicMapIcon) => {
    const old = mapIconArr[slot];
    if (old?.isValid()) old.destroy();
    mapIconArr[slot] = icon.create();
  };

  const mapicontest = PlayerEvent.onCommandText("mapicontest", ({ player, next }) => {
    const pos = player.getPos();
    if (!pos.ret) return next();
    const { x, y, z } = pos;
    new DynamicCheckpoint({
      playerId: player.id,
      x,
      y,
      z,
      size: 5.0,
    }).create();
    replaceMapIcon(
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

  const mapicondel = PlayerEvent.onCommandText("mapicondel", ({ next }) => {
    for (let slot = 1; slot <= 5; slot++) {
      const icon = mapIconArr[slot];
      if (icon?.isValid()) icon.destroy();
      mapIconArr[slot] = undefined;
    }
    return next();
  });

  const mapicontest2 = PlayerEvent.onCommandText("mapicontest2", ({ player, next }) => {
    const pos = player.getPos();
    if (!pos.ret) return next();
    const { x, y, z } = pos;
    replaceMapIcon(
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
