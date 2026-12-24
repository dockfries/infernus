import { I18n, Player } from "@infernus/core";
import { ConverterTypes, RussifierType } from "../enums";
import { Converter } from "./converter";
import { Russifier } from "./russifier";
import { defaultRussCharset } from "../constants";

function toConverterType(type: unknown): ConverterTypes | undefined {
  if (
    typeof type !== "number" ||
    !Number.isInteger(type) ||
    type < 0 ||
    type > ConverterTypes.Hungarian
  ) {
    return undefined;
  }
  return type as ConverterTypes;
}

export function getRussifierVersion() {
  return "2.0.11";
}

export function getRussifierText(type: RussifierType, str: string) {
  const _type = toConverterType(type);
  let retBytes: number[] = [];

  if (_type === undefined) {
    return { str: "", buffer: retBytes, ret: false };
  }

  const cString = str.split("\0", 1)[0];
  retBytes = Converter.process(I18n.encodeToBuf(cString, defaultRussCharset).slice(0, -1), _type);

  return {
    str: I18n.decodeFromBuf(retBytes, defaultRussCharset),
    buffer: retBytes,
    ret: true,
  };
}

export function setPlayerRussifierType(player: Player, type: RussifierType) {
  if (type === RussifierType.Disabled) {
    Russifier.disablePlayer(player.id);
    return true;
  }

  const _type = toConverterType(type);
  if (_type === undefined) {
    return false;
  }

  Russifier.setPlayerType(player.id, _type);
  return true;
}

export function getPlayerRussifierType(player: Player): RussifierType {
  const type = Russifier.getExplicitType(player.id);

  return type === undefined ? RussifierType.Disabled : (+type as RussifierType);
}

export function setDefaultRussifierType(type: RussifierType) {
  if (type === RussifierType.Disabled) {
    Russifier.toggleDefault(false);
    return true;
  }

  const _type = toConverterType(type);
  if (_type === undefined) {
    return false;
  }

  Russifier.setDefaultType(_type);
  return true;
}

export function getDefaultRussifierType(): RussifierType {
  if (!Russifier.isDefaultEnabled()) {
    return RussifierType.Disabled;
  }

  return +Russifier.getDefaultType();
}

export function isDefaultRussifierEnabled() {
  return Russifier.isDefaultEnabled();
}

export function toggleDefaultRussifier(enabled: boolean) {
  return Russifier.toggleDefault(enabled);
}
