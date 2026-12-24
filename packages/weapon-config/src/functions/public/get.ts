import { Player, InvalidEnum, LimitsEnum } from "@infernus/core";
import { innerGameModeConfig, innerWeaponConfig } from "../../config";
import {
  s_WeaponDamage,
  s_MaxWeaponShootRate,
  s_WeaponRange,
  g_HitRejectReasons,
} from "../../constants";
import { WC_WeaponEnum, RejectedReasonEnum } from "../../enums";
import { wc_GetWeaponName } from "../../hooks";
import {
  shotsFired,
  lastShotIdx,
  lastShotTicks,
  lastShotWeapons,
  hitsIssued,
  lastHitIdx,
  lastHitTicks,
  lastHitWeapons,
  enableHealthBar,
  cBugAllowed,
  playerMaxHealth,
  playerMaxArmour,
  damageDoneHealth,
  damageDoneArmour,
  rejectedHitIdx,
  rejectedHits,
  playerHealthBarPos,
  playerHealthBarSize,
  playerHealthBarPadding,
  playerHealthBarBorderColor,
  playerHealthBarBGColor,
  playerHealthBarFGColor,
} from "../../struct";
import { debugMessage } from "../../utils/debug";
import { setHealthBarVisible } from "../internal/set";
import { isBulletWeapon } from "./is";

export function averageShootRate(player: Player, shots: number) {
  let multiple_weapons = false;

  if (player.id < 0 || player.id >= LimitsEnum.MAX_PLAYERS || shotsFired.get(player.id) < shots) {
    return { multiple_weapons, ret: -1 };
  }

  let total = 0;
  const idx = lastShotIdx.get(player.id);

  multiple_weapons = false;

  for (let i = shots - 2; i >= 0; i--) {
    let prev_idx = (idx - i - 1) % lastShotTicks.get(player.id).length;

    if (prev_idx < 0) {
      prev_idx += lastShotTicks.get(player.id).length;
    }

    const prev = lastShotTicks.get(player.id)[prev_idx];
    const prev_weapon = lastShotWeapons.get(player.id)[prev_idx];
    let this_idx = (idx - i) % lastShotTicks.get(player.id).length;

    if (this_idx < 0) {
      this_idx += lastShotTicks.get(player.id).length;
    }

    if (prev_weapon !== lastShotWeapons.get(player.id)[this_idx]) {
      multiple_weapons = true;
    }

    total += lastShotTicks.get(player.id)[this_idx] - prev;
  }

  return {
    multiple_weapons,
    ret: shots === 1 ? 1 : Math.trunc(total / (shots - 1)),
  };
}

export function averageHitRate(player: Player, hits: number) {
  let multiple_weapons = false;

  if (player.id < 0 || player.id >= LimitsEnum.MAX_PLAYERS || hitsIssued.get(player.id) < hits) {
    return { multiple_weapons, ret: -1 };
  }

  let total = 0;
  const idx = lastHitIdx.get(player.id);

  multiple_weapons = false;

  for (let i = hits - 2; i >= 0; i--) {
    let prev_idx = (idx - i - 1) % lastHitTicks.get(player.id).length;

    if (prev_idx < 0) {
      prev_idx += lastHitTicks.get(player.id).length;
    }

    const prev = lastHitTicks.get(player.id)[prev_idx];
    const prev_weapon = lastHitWeapons.get(player.id)[prev_idx];
    let this_idx = (idx - i) % lastHitTicks.get(player.id).length;

    if (this_idx < 0) {
      this_idx += lastHitTicks.get(player.id).length;
    }

    if (prev_weapon !== lastHitWeapons.get(player.id)[this_idx]) {
      multiple_weapons = true;
    }

    total += lastHitTicks.get(player.id)[this_idx] - prev;
  }

  return { multiple_weapons, ret: hits === 1 ? 1 : Math.trunc(total / (hits - 1)) };
}

export function getRespawnTime() {
  return innerGameModeConfig.respawnTime;
}

export function returnWeaponName(weaponId: number): string {
  return wc_GetWeaponName(weaponId).name;
}

export function enableHealthBarForPlayer(player: Player, enable: boolean) {
  if (player.isConnected()) {
    enableHealthBar.set(player.id, enable);
    setHealthBarVisible(player, enable);

    if (innerWeaponConfig.DEBUG) {
      debugMessage(
        player,
        `health bar is ${enableHealthBar.get(player.id) ? "enabled" : "disabled"} for player`,
      );
    }

    return true;
  }
  return false;
}

export function getHealthBarPosition(
  player: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID,
) {
  let x: number, y: number;
  const _playerId = typeof player === "number" ? player : player.id;

  if (_playerId >= 0 && _playerId < LimitsEnum.MAX_PLAYERS) {
    x = playerHealthBarPos.get(_playerId)[0];
    y = playerHealthBarPos.get(_playerId)[1];

    if (Number.isNaN(x)) {
      x = innerGameModeConfig.healthBarPos[0];
    }

    if (Number.isNaN(y)) {
      y = innerGameModeConfig.healthBarPos[1];
    }

    return { ret: 1, x, y };
  }

  x = innerGameModeConfig.healthBarPos[0];
  y = innerGameModeConfig.healthBarPos[1];
  return { ret: 0, x, y };
}

export function getHealthBarSize(player: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID) {
  let x: number, y: number;
  const _playerId = typeof player === "number" ? player : player.id;

  if (_playerId >= 0 && _playerId < LimitsEnum.MAX_PLAYERS) {
    x = playerHealthBarSize.get(_playerId)[0];
    y = playerHealthBarSize.get(_playerId)[1];

    if (Number.isNaN(x)) {
      x = innerGameModeConfig.healthBarSize[0];
    }

    if (Number.isNaN(y)) {
      y = innerGameModeConfig.healthBarSize[1];
    }

    return { ret: 1, x, y };
  }

  x = innerGameModeConfig.healthBarSize[0];
  y = innerGameModeConfig.healthBarSize[1];
  return { ret: 0, x, y };
}

export function getHealthBarPadding(
  player: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID,
) {
  const _playerId = typeof player === "number" ? player : player.id;

  if (_playerId >= 0 && _playerId < LimitsEnum.MAX_PLAYERS) {
    const padding = [...playerHealthBarPadding.get(_playerId)];
    for (let index = 0; index < padding.length; index++) {
      if (Number.isNaN(padding[index])) {
        padding[index] = innerGameModeConfig.healthBarPadding[index];
      }
    }

    return { ret: 1, padding };
  }
  const padding = [...innerGameModeConfig.healthBarPadding];
  return { ret: 0, padding };
}

export function getHealthBarColor(player: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID) {
  let borderColor = innerGameModeConfig.healthBarBorderColor;
  let bgColor = innerGameModeConfig.healthBarBGColor;
  let fgColor = innerGameModeConfig.healthBarFGColor;

  const _playerId = typeof player === "number" ? player : player.id;
  if (_playerId >= 0 && _playerId < LimitsEnum.MAX_PLAYERS) {
    if (playerHealthBarBorderColor.get(_playerId)) {
      borderColor = playerHealthBarBorderColor.get(_playerId);
    }
    if (playerHealthBarBGColor.get(_playerId)) {
      bgColor = playerHealthBarBGColor.get(_playerId);
    }
    if (playerHealthBarFGColor.get(_playerId)) {
      fgColor = playerHealthBarFGColor.get(_playerId);
    }
    return { ret: 1, borderColor, bgColor, fgColor };
  }

  return { ret: 0, borderColor, bgColor, fgColor };
}

export function getWeaponDamage(weaponId: number) {
  if (weaponId < WC_WeaponEnum.UNARMED || weaponId >= s_WeaponDamage.length) {
    return 0.0;
  }

  return s_WeaponDamage[weaponId];
}

export function getCbugAllowed(player: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID) {
  const _player = typeof player === "number" ? player : player.id;

  if (_player >= 0 && _player < LimitsEnum.MAX_PLAYERS) {
    return cBugAllowed.get(_player);
  }

  return innerGameModeConfig.cBugGlobal;
}

export function getWeaponShootRate(weaponId: number) {
  if (weaponId >= WC_WeaponEnum.UNARMED && weaponId < s_MaxWeaponShootRate.length) {
    return s_MaxWeaponShootRate[weaponId];
  }
  return 0;
}

export function getWeaponMaxRange(weaponId: number) {
  if (!isBulletWeapon(weaponId)) {
    return 0.0;
  }
  return s_WeaponRange[weaponId];
}

export function getPlayerMaxHealth(player: Player) {
  if (player.id >= 0 && player.id < LimitsEnum.MAX_PLAYERS) {
    return playerMaxHealth.get(player.id);
  }
  return 0.0;
}

export function getPlayerMaxArmour(player: Player) {
  if (player.id >= 0 && player.id < LimitsEnum.MAX_PLAYERS) {
    return playerMaxArmour.get(player.id);
  }
  return 0.0;
}

export function getLastDamageHealth(player: Player) {
  if (player.id >= 0 && player.id < LimitsEnum.MAX_PLAYERS) {
    return damageDoneHealth.get(player.id);
  }
  return 0.0;
}

export function getLastDamageArmour(player: Player) {
  if (player.id >= 0 && player.id < LimitsEnum.MAX_PLAYERS) {
    return damageDoneArmour.get(player.id);
  }
  return 0.0;
}

export function getRejectedHit(player: Player, idx: number) {
  if (
    player.id < 0 ||
    player.id >= LimitsEnum.MAX_PLAYERS ||
    idx >= innerWeaponConfig.MAX_REJECTED_HITS
  ) {
    return { ret: 0, output: "" };
  }

  let real_idx = (rejectedHitIdx.get(player.id) - idx) % innerWeaponConfig.MAX_REJECTED_HITS;

  if (real_idx < 0) {
    real_idx += innerWeaponConfig.MAX_REJECTED_HITS;
  }

  if (!rejectedHits.get(player.id)[real_idx] || !rejectedHits.get(player.id)[real_idx]!.time) {
    return { ret: 0, output: "" };
  }

  const reason = rejectedHits.get(player.id)[real_idx]!.reason,
    hour = rejectedHits.get(player.id)[real_idx]!.hour,
    minute = rejectedHits.get(player.id)[real_idx]!.minute,
    second = rejectedHits.get(player.id)[real_idx]!.second,
    i1 = rejectedHits.get(player.id)[real_idx]!.info1,
    i2 = rejectedHits.get(player.id)[real_idx]!.info2,
    i3 = rejectedHits.get(player.id)[real_idx]!.info3,
    weapon = rejectedHits.get(player.id)[real_idx]!.weapon;

  const weapon_name = wc_GetWeaponName(weapon).name;

  let output = "";

  switch (reason) {
    case RejectedReasonEnum.SHOOTING_RATE_TOO_FAST:
    case RejectedReasonEnum.HIT_RATE_TOO_FAST: {
      output = g_HitRejectReasons(reason + "", [i1, i2, i3]);
      break;
    }
    case RejectedReasonEnum.HIT_OUT_OF_RANGE:
    case RejectedReasonEnum.SHOOTING_RATE_TOO_FAST_MULTIPLE:
    case RejectedReasonEnum.HIT_RATE_TOO_FAST_MULTIPLE: {
      output = g_HitRejectReasons(reason + "", [i1, i2]);
      break;
    }
    case RejectedReasonEnum.HIT_MULTIPLE_PLAYERS:
    case RejectedReasonEnum.HIT_MULTIPLE_PLAYERS_SHOTGUN:
    case RejectedReasonEnum.HIT_INVALID_HITTYPE:
    case RejectedReasonEnum.HIT_TOO_FAR_FROM_SHOT:
    case RejectedReasonEnum.HIT_TOO_FAR_FROM_ORIGIN:
    case RejectedReasonEnum.HIT_INVALID_DAMAGE:
    case RejectedReasonEnum.HIT_INVALID_VEHICLE:
    case RejectedReasonEnum.HIT_DISCONNECTED: {
      output = g_HitRejectReasons(reason + "", [i1]);
      break;
    }
    default: {
      output = g_HitRejectReasons(reason + "");
    }
  }

  const pad = (value: number) => value.toString().padStart(2, "0");
  output = `[${pad(hour)}:${pad(minute)}:${pad(second)}] (${weapon_name} -> ${rejectedHits.get(player.id)[real_idx]!.name}) ${output}`;

  return { ret: 1, output };
}
