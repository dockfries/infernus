import { Dynamic3DTextLabel, PlayerEvent } from "@infernus/core";

export function createLabelCommands() {
  let lastTextLabel: Dynamic3DTextLabel | null = null;
  let lastPlayerLabel: Dynamic3DTextLabel | null = null;

  const labelonvehicle = PlayerEvent.onCommandText("labelonvehicle", ({ player, next }) => {
    const veh = player.getVehicle();
    lastTextLabel = new Dynamic3DTextLabel({
      text: "My Vehicle\nOwned by me\nNo Fuel\nRunning on vapour",
      color: 0xeeeeee50,
      x: 0.0,
      y: -1.6,
      z: -0.35,
      drawDistance: 15.0,
      testLOS: false,
      attachedVehicle: veh?.id ?? 0,
    });
    // tail of the vehicle toward the ground
    lastTextLabel.create();
    return next();
  });

  const labelonplayer = PlayerEvent.onCommandText("labelonplayer", ({ subcommand, next }) => {
    const [pId] = subcommand;
    const targetPlayerId = Number.parseInt(pId ?? "", 10) || 0;
    lastTextLabel = new Dynamic3DTextLabel({
      text: "Player Label",
      color: 0xffffffff,
      x: 0.0,
      y: 0.0,
      z: -0.4,
      drawDistance: 40.0,
      testLOS: false,
      attachedPlayer: targetPlayerId,
    });
    lastTextLabel.create();
    return next();
  });

  const manylabels = PlayerEvent.onCommandText("manylabels", ({ player, next }) => {
    const pos = player.getPos();
    if (!pos.ret) return next();
    const { x, y } = pos;
    let { z } = pos;
    let count = 0;
    while (count !== 50) {
      const txtId = new Dynamic3DTextLabel({
        text: "Mah Labels",
        color: 0xffffffff,
        x,
        y,
        z,
        drawDistance: 100.0,
        testLOS: false,
      });
      txtId.create();
      z = z + 0.1;
      count++;
    }
    return next();
  });

  const dellabel = PlayerEvent.onCommandText("dellabel", ({ next }) => {
    if (lastTextLabel?.isValid()) lastTextLabel.destroy();
    lastTextLabel = null;
    return next();
  });

  const playerlabel = PlayerEvent.onCommandText("playerlabel", ({ player, next }) => {
    const pos = player.getPos();
    if (!pos.ret) return next();

    const { x, y, z } = pos;

    lastPlayerLabel = new Dynamic3DTextLabel({
      text: "Hello\nI'm at your position",
      color: 0x008080ff,
      x,
      y,
      z,
      drawDistance: 40.0,
      playerId: player.id,
    });
    lastPlayerLabel.create();
    player.sendClientMessage(0xffffffff, "I created a player label at your position.");
    return next();
  });

  const playerlabelveh = PlayerEvent.onCommandText("playerlabelveh", ({ player, next }) => {
    const veh = player.getVehicle();

    lastPlayerLabel = new Dynamic3DTextLabel({
      text: "im in your vehicles\nand hiding behind the walls",
      color: 0x008080ff,
      x: 0.0,
      y: -1.6,
      z: -0.35,
      drawDistance: 20.0,
      attachedVehicle: veh?.id ?? 0,
      playerId: player.id,
      testLOS: true,
    });

    lastPlayerLabel.create();
    return next();
  });

  const playerlabelpl = PlayerEvent.onCommandText(
    "playerlabelpl",
    ({ player, subcommand, next }) => {
      const [attachPlayerId] = subcommand;
      const attachedPlayer = Number.parseInt(attachPlayerId ?? "", 10) || 0;

      lastPlayerLabel = new Dynamic3DTextLabel({
        text: "Hello Testing",
        color: 0x008080ff,
        x: 0.0,
        y: 0.0,
        z: 0.0,
        drawDistance: 30.0,
        attachedPlayer,
        playerId: player.id,
        testLOS: false,
      });
      lastPlayerLabel.create();

      return next();
    },
  );

  const delplayerlabel = PlayerEvent.onCommandText("delplayerlabel", ({ next }) => {
    if (lastPlayerLabel?.isValid()) lastPlayerLabel.destroy();
    lastPlayerLabel = null;
    return next();
  });

  const updateplayerlabel = PlayerEvent.onCommandText("updateplayerlabel", ({ next }) => {
    if (lastPlayerLabel?.isValid()) lastPlayerLabel.updateText(0xffffffff, "");
    return next();
  });

  return [
    labelonvehicle,
    labelonplayer,
    manylabels,
    dellabel,
    playerlabel,
    playerlabelveh,
    playerlabelpl,
    delplayerlabel,
    updateplayerlabel,
  ];
}
