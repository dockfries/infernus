import { StreamerDistances } from "@infernus/core";
import { ensureLength, MapLoaderException } from "../utils/error";
import { extractCallArguments, paramsSplit } from "../utils";
import { DEFAULT_DRAW_DISTANCE } from "../constants";

function parseExList(value: string | undefined, fieldName: string): number | number[] {
  if (!value) return -1;
  const trimmed = value.trim();
  if (!trimmed.startsWith("{")) return +trimmed;
  if (!trimmed.endsWith("}")) {
    throw new MapLoaderException({ msg: `Invalid ${fieldName} array` });
  }
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return -1;
  const values = inner
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map((item) => +item);
  if (!values.length) return -1;
  if (values.some(Number.isNaN)) {
    throw new MapLoaderException({ msg: `Invalid value in ${fieldName} array` });
  }
  return values.length === 1 ? values[0] : values;
}

export function objConverter(funcMatch: RegExpMatchArray, line: string) {
  let funcName = "CreateObject";

  if (funcMatch[2]) {
    funcName = "CreateDynamicObjectEx";
  } else if (funcMatch[1]) {
    funcName = "CreateDynamicObject";
  }

  const params = paramsSplit(extractCallArguments(line, /^.*Create(Dynamic)?Object(Ex)?\(/));

  ensureLength("objConverter", params, 7, params.length);

  if (funcName === "CreateObject") {
    const [modelId, x, y, z, rX, rY, rZ, drawDistance] = params;

    const _drawDistance =
      drawDistance === undefined || drawDistance === ""
        ? DEFAULT_DRAW_DISTANCE
        : drawDistance === "STREAMER_OBJECT_DD"
          ? StreamerDistances.OBJECT_DD
          : +drawDistance;

    return {
      modelId: +modelId,
      x: +x,
      y: +y,
      z: +z,
      rX: +rX,
      rY: +rY,
      rZ: +rZ,
      worldId: -1,
      interiorId: -1,
      playerId: -1,
      streamerDistance: StreamerDistances.OBJECT_SD,
      drawDistance: _drawDistance,
      areaId: -1,
      priority: 0,
    };
  } else if (funcName === "CreateDynamicObject") {
    const [
      modelId,
      x,
      y,
      z,
      rX,
      rY,
      rZ,
      worldId = -1,
      interiorId = -1,
      playerId = -1,
      streamerDistance = StreamerDistances.OBJECT_SD,
      drawDistance,
      areaId = -1,
      priority = 0,
    ] = params;

    const _drawDistance =
      drawDistance === undefined || drawDistance === ""
        ? DEFAULT_DRAW_DISTANCE
        : drawDistance === "STREAMER_OBJECT_DD"
          ? StreamerDistances.OBJECT_DD
          : +drawDistance;

    const _streamerDistance =
      !streamerDistance || streamerDistance === "STREAMER_OBJECT_SD"
        ? StreamerDistances.OBJECT_SD
        : +streamerDistance;

    return {
      modelId: +modelId,
      x: +x,
      y: +y,
      z: +z,
      rX: +rX,
      rY: +rY,
      rZ: +rZ,
      worldId: +worldId,
      interiorId: +interiorId,
      playerId: +playerId,
      streamerDistance: _streamerDistance,
      drawDistance: _drawDistance,
      areaId: +areaId,
      priority: +priority,
    };
  } else {
    const exParamNames = [
      "modelid",
      "x",
      "y",
      "z",
      "rx",
      "ry",
      "rz",
      "streamdistance",
      "drawdistance",
      "worlds",
      "interiors",
      "players",
      "areas",
      "priority",
    ];
    const exValues: (string | undefined)[] = new Array(exParamNames.length).fill(undefined);
    let positionalIndex = 0;
    for (const raw of params) {
      const param = raw.trim();
      const named = /^\.\s*([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/.exec(param);
      if (named) {
        const name = named[1].toLowerCase();
        if (["maxworlds", "maxinteriors", "maxplayers", "maxareas"].includes(name)) continue;
        const index = exParamNames.indexOf(name);
        if (index === -1) {
          throw new MapLoaderException({
            msg: `Unknown CreateDynamicObjectEx parameter .${named[1]}`,
          });
        }
        if (exValues[index] !== undefined) {
          throw new MapLoaderException({
            msg: `Duplicate CreateDynamicObjectEx parameter .${named[1]}`,
          });
        }
        exValues[index] = named[2].trim();
        continue;
      }

      while (positionalIndex < exParamNames.length && exValues[positionalIndex] !== undefined) {
        positionalIndex++;
      }
      if (positionalIndex < exParamNames.length) {
        exValues[positionalIndex] = param;
      }
      positionalIndex++;
    }

    const [
      modelId = "",
      x = "0",
      y = "0",
      z = "0",
      rX = "0",
      rY = "0",
      rZ = "0",
      streamerDistance,
      drawDistance,
      worlds,
      interiors,
      players,
      areas,
      priority = "0",
    ] = exValues;

    const _drawDistance =
      drawDistance === undefined || drawDistance === ""
        ? DEFAULT_DRAW_DISTANCE
        : drawDistance === "STREAMER_OBJECT_DD"
          ? StreamerDistances.OBJECT_DD
          : +drawDistance;

    const _streamerDistance =
      !streamerDistance || streamerDistance === "STREAMER_OBJECT_SD"
        ? StreamerDistances.OBJECT_SD
        : +streamerDistance;

    return {
      modelId: +modelId,
      x: +x,
      y: +y,
      z: +z,
      rX: +rX,
      rY: +rY,
      rZ: +rZ,
      worldId: parseExList(worlds, "worlds"),
      interiorId: parseExList(interiors, "interiors"),
      playerId: parseExList(players, "players"),
      streamerDistance: _streamerDistance,
      drawDistance: _drawDistance,
      areaId: parseExList(areas, "areas"),
      priority: +priority,
    };
  }
}
