import { DynamicObject, GameMode } from "@infernus/core";
import "./parser/removeBuilding";
import { applyRemovedBuildings, mapReader } from "./parser/reader";
import { INTERNAL_MAP, INVALID_MAP_ID } from "./constants";
import type { IMapLoadOptions } from "./interfaces";
import { uniqId } from "./utils";
import { MapLoaderException } from "./utils/error";

GameMode.onExit(({ next }) => {
  const maps = [...INTERNAL_MAP.loadedMaps.values()];
  const removalGroups = INTERNAL_MAP.removedBuilding.map((group) => [...group]);
  INTERNAL_MAP.loadedMaps.clear();
  INTERNAL_MAP.removedBuilding.length = 0;
  for (const map of maps) {
    const removedBuilding =
      map._rmvBuildingIdx >= 0 ? (removalGroups[map._rmvBuildingIdx] ?? []) : [];
    for (const object of map.objects) {
      try {
        if (object.isValid()) object.destroy();
      } catch {
        // Continue clearing the remaining maps during game-mode exit.
      }
    }
    try {
      const result = map.options.onUnloaded?.(removedBuilding);
      if (result) void Promise.resolve(result).catch(() => {});
    } catch {
      // Continue clearing the remaining maps during game-mode exit.
    }
  }
  return next();
});

/**
 * @throws {MapLoaderException} When the map data cannot be parsed (via `mapReader`).
 */
export async function loadMap(options: IMapLoadOptions) {
  const { objects, removedBuilding } = await mapReader(options);

  const id = uniqId();
  const mapInfo = {
    options,
    objects,
    _rmvBuildingIdx: -1,
  };
  INTERNAL_MAP.loadedMaps.set(id, mapInfo);

  const { onLoaded } = options;

  if (onLoaded) {
    try {
      await onLoaded(objects, removedBuilding);
    } catch (error) {
      try {
        await unloadMap(id);
      } catch {
        // Preserve the original onLoaded error.
      }
      throw error;
    }
  }

  if (removedBuilding.length) {
    mapInfo._rmvBuildingIdx = INTERNAL_MAP.removedBuilding.push(removedBuilding) - 1;
    await applyRemovedBuildings(removedBuilding);
  }

  return id;
}

/**
 * @throws {MapLoaderException} When `mapId` has not been loaded.
 */
export async function unloadMap(mapId: number) {
  if (!INTERNAL_MAP.loadedMaps.has(mapId)) {
    throw new MapLoaderException({ msg: `invalid mapId ${mapId}` });
  }

  const map = INTERNAL_MAP.loadedMaps.get(mapId)!;

  const { onUnloaded } = map.options;

  map.objects.forEach((obj) => {
    if (obj.isValid()) {
      obj.destroy();
    }
  });

  const removedBuilding =
    map._rmvBuildingIdx > -1 ? INTERNAL_MAP.removedBuilding[map._rmvBuildingIdx] : [];

  if (map._rmvBuildingIdx > -1) {
    const removedIndex = map._rmvBuildingIdx;
    INTERNAL_MAP.removedBuilding.splice(map._rmvBuildingIdx, 1);
    for (const info of INTERNAL_MAP.loadedMaps.values()) {
      if (info !== map && info._rmvBuildingIdx > removedIndex) {
        info._rmvBuildingIdx--;
      }
    }
  }

  INTERNAL_MAP.loadedMaps.delete(mapId);

  if (typeof samp !== "undefined" && samp.defined && samp.defined._colandreas_included) {
    const colandreas = await import("@infernus/colandreas");
    removedBuilding.forEach((rmv) => {
      colandreas.restoreBuilding(...rmv);
    });
  }

  if (onUnloaded) {
    await onUnloaded(removedBuilding);
  }

  return mapId;
}
/**
 * @throws {MapLoaderException} When `mapId` has not been loaded.
 */
export async function reloadMap(mapId: number) {
  const mapInfo = INTERNAL_MAP.loadedMaps.get(mapId);
  if (!mapInfo) {
    throw new MapLoaderException({ msg: `invalid mapId ${mapId}` });
  }
  await unloadMap(mapId);
  return loadMap(mapInfo.options);
}
export async function reloadMaps() {
  const ids = [...INTERNAL_MAP.loadedMaps.keys()];
  for (const mapId of ids) {
    await reloadMap(mapId);
  }
}

export function getMapCount() {
  return INTERNAL_MAP.loadedMaps.size;
}

export function getMapIDFromObject(obj: DynamicObject) {
  const mapInfo = INTERNAL_MAP.loadedMaps
    .entries()
    .find(([, item]) => item.objects.find((target) => target === obj));
  if (!mapInfo) return INVALID_MAP_ID;
  return mapInfo[0];
}

export function getMapInfoFromID(id: number) {
  return INTERNAL_MAP.loadedMaps.get(id);
}

export { mapConverter } from "./converter";
export { mapExporter } from "./exporter";
export { INVALID_MAP_ID };
export { MapLoaderException } from "./utils/error";
export * from "./interfaces";
