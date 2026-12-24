import { LogLevelEnum, ActorEvent, DynamicActorEvent } from "@infernus/core";
import { ACInfo } from "../struct";
import { ac_IsValidDamageReason } from "../functions";
import { innerACConfig } from "../config";
import { ac_KickWithCode } from "./trigger";

DynamicActorEvent.onPlayerGiveDamage(({ player, actor, bodyPart, amount, weapon, next }) => {
  if (ACInfo.get(player.id).acKicked > 0 || amount < 0.0) return false;
  if (
    ACInfo.get(player.id).acACAllow[47] &&
    (!(bodyPart >= 3 && bodyPart <= 9) || !ac_IsValidDamageReason(weapon))
  ) {
    if (innerACConfig.DEBUG) {
      samp.logprint(
        `[Nex-AC DEBUG] Dyn actorId: ${actor.id}, amount: ${amount}, weaponId: ${weapon}, bodyPart: ${bodyPart}`,
        LogLevelEnum.DEBUG,
      );
    }
    return ac_KickWithCode(player, "", 0, 47, 8);
  }
  return next();
});

ActorEvent.onPlayerGiveDamage(({ player, actor, bodyPart, amount, weapon, next }) => {
  if (ACInfo.get(player.id).acKicked > 0 || amount < 0.0) return true;
  if (
    ACInfo.get(player.id).acACAllow[47] &&
    (!actor || !(bodyPart >= 3 && bodyPart <= 9) || !ac_IsValidDamageReason(weapon))
  ) {
    if (innerACConfig.DEBUG) {
      samp.logprint(
        `[Nex-AC DEBUG] Dyn actorId: ${actor?.id}, amount: ${amount}, weaponId: ${weapon}, bodyPart: ${bodyPart}`,
        LogLevelEnum.DEBUG,
      );
    }
    ac_KickWithCode(player, "", 0, 47, 7);
    return true;
  }
  return next();
});

export {};
