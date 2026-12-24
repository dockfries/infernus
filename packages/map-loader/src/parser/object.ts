import { DynamicObject } from "@infernus/core";
import { IMapLoadOptions } from "../interfaces";
import { DEFAULT_DRAW_DISTANCE } from "../constants";
import { ensureLength, MapLoaderException } from "../utils/error";

/**
 * @throws {MapLoaderException} When a line entry is not a valid number.
 */
export function objParser(line: string[], options: IMapLoadOptions) {
  ensureLength("objParser", line, 8, line.length);

  const objInfo = line.map((item, index) => {
    if (index === 7 || index === 8 || index === 9 || index === 12) {
      const values = item.split(",").map((part) => Number(part));
      if (values.some((num) => Number.isNaN(num))) {
        throw new MapLoaderException({ msg: `invalid value ${item}` });
      }
      return values.length === 1 ? values[0] : values;
    }
    const num = Number(item);
    if (Number.isNaN(num)) {
      throw new MapLoaderException({ msg: `invalid value ${item}` });
    }
    return num;
  });

  const [
    modelId,
    x,
    y,
    z,
    rx,
    ry,
    rz,
    worldId,
    interiorId,
    playerId,
    streamDistance,
    drawDistance,
    areaId,
    priority,
  ] = objInfo as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number | number[],
    number | number[],
    number | number[],
    number,
    number,
    number | number[],
    number,
  ];

  const {
    xOffset = 0,
    yOffset = 0,
    zOffset = 0,
    playerId: overwritePlayerId = -1,
    worldId: defaultWorldId,
    interiorId: defaultInteriorId,
    areaId: defaultAreaId,
    priority: defaultPriority,
    streamDistance: defaultStreamDistance,
    drawDistance: defaultDrawDistance = DEFAULT_DRAW_DISTANCE,
    overwrite,
    extended = false,
  } = options;

  const selectedWorldId = overwrite ? defaultWorldId : (worldId ?? defaultWorldId);
  const selectedAreaId = overwrite ? defaultAreaId : (areaId ?? defaultAreaId);
  const selectedInteriorId = overwrite ? defaultInteriorId : (interiorId ?? defaultInteriorId);
  const selectedPlayerId = overwrite ? overwritePlayerId : (playerId ?? overwritePlayerId);
  const useExtended =
    extended ||
    [selectedWorldId, selectedAreaId, selectedInteriorId, selectedPlayerId].some((value) =>
      Array.isArray(value),
    );

  return new DynamicObject({
    modelId,
    x: x + xOffset,
    y: y + yOffset,
    z: z + zOffset,
    rx,
    ry,
    rz,
    worldId: selectedWorldId,
    areaId: selectedAreaId,
    interiorId: selectedInteriorId,
    streamDistance: overwrite ? defaultStreamDistance : (streamDistance ?? defaultStreamDistance),
    drawDistance: overwrite ? defaultDrawDistance : (drawDistance ?? defaultDrawDistance),
    playerId: selectedPlayerId,
    priority: overwrite ? defaultPriority : (priority ?? defaultPriority),
    extended: useExtended,
  }).create();
}
