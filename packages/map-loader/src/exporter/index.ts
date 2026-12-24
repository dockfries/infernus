/* eslint-disable prefer-const */
import fs from "node:fs";
import {
  E_STREAMER,
  Streamer,
  StreamerItemTypes,
  DynamicObject,
  type StreamerArrayData,
} from "@infernus/core";
import {
  FONT_SPACE_PLACEHOLDER,
  INTERNAL_MAP,
  NEWLINE_PLACEHOLDER,
  TXT_SPACE_PLACEHOLDER,
} from "../constants";
import { IMapExporterOptions } from "../interfaces";
import { formatHex, replaceTexture } from "../utils";
import { MapLoaderException } from "../utils/error";

export async function mapExporter(options: IMapExporterOptions) {
  const { output, removeOutput, mapId } = options;
  const map = mapId === undefined ? undefined : INTERNAL_MAP.loadedMaps.get(mapId);
  if (mapId !== undefined && !map) {
    throw new MapLoaderException({ msg: `invalid mapId ${mapId}` });
  }
  const removalGroups = (
    map
      ? map._rmvBuildingIdx >= 0
        ? [INTERNAL_MAP.removedBuilding[map._rmvBuildingIdx] ?? []]
        : []
      : INTERNAL_MAP.removedBuilding
  ).map((group) => [...group]);

  if (removeOutput !== false && fs.existsSync(output)) {
    fs.unlinkSync(output);
  }

  const ws = fs.createWriteStream(output, { flags: "a" });

  try {
    const objectIds: number[] = [];
    if (map) {
      for (const object of map.objects) {
        if (object.isValid()) objectIds.push(object.id);
      }
    } else {
      const upperBound = Streamer.getUpperBound(StreamerItemTypes.OBJECT);
      for (let i = 1; i <= upperBound; i++) {
        if (DynamicObject.isValid(i)) objectIds.push(i);
      }
    }

    for (const i of objectIds) {
      const model = Streamer.getIntData(StreamerItemTypes.OBJECT, i, E_STREAMER.MODEL_ID);
      const getFilter = (field: StreamerArrayData) => {
        const { arrayData, ret } = Streamer.getArrayData(StreamerItemTypes.OBJECT, i, field);
        if (ret && arrayData.length) return arrayData.join(",");
        return String(Streamer.getIntData(StreamerItemTypes.OBJECT, i, field));
      };
      const world = getFilter(E_STREAMER.WORLD_ID);
      const interior = getFilter(E_STREAMER.INTERIOR_ID);
      const player = getFilter(E_STREAMER.PLAYER_ID);
      const area = getFilter(E_STREAMER.AREA_ID);
      const priority = Streamer.getIntData(StreamerItemTypes.OBJECT, i, E_STREAMER.PRIORITY);
      const streamDistance = Streamer.getFloatData(
        StreamerItemTypes.OBJECT,
        i,
        E_STREAMER.STREAM_DISTANCE,
      ).val;
      const drawDistance = Streamer.getFloatData(
        StreamerItemTypes.OBJECT,
        i,
        E_STREAMER.DRAW_DISTANCE,
      ).val;

      const obj = new DynamicObject(i);

      const { x, y, z } = obj.getPos();
      const { rx, ry, rz } = obj.getRot();

      const objOutput: string =
        [
          model,
          x.toFixed(6),
          y.toFixed(6),
          z.toFixed(6),
          rx.toFixed(6),
          ry.toFixed(6),
          rz.toFixed(6),
          world,
          interior,
          player,
          streamDistance.toFixed(6),
          drawDistance.toFixed(6),
          area,
          priority,
        ].join(" ") + "\n";
      const matArr: string[] = [];
      const txtArr: string[] = [];

      for (let idx = 0; idx < 16; idx++) {
        if (obj.isMaterialUsed(idx)) {
          let { modelId, materialColor, txdName, textureName } = obj.getMaterial(idx);

          const replaced = replaceTexture(modelId, txdName, textureName);
          modelId = replaced.modelId;
          txdName = replaced.textureLib;
          textureName = replaced.textureName;

          if (textureName.includes(" ")) {
            textureName = textureName.replaceAll(" ", TXT_SPACE_PLACEHOLDER);
          }

          matArr.push(
            ["mat", idx, modelId, txdName, textureName, formatHex(materialColor, 8)].join(" "),
          );
        }
      }

      for (let idx = 0; idx < 16; idx++) {
        if (obj.isMaterialTextUsed(idx)) {
          let {
            text,
            materialSize,
            fontFace,
            fontSize,
            bold,
            fontColor,
            backColor,
            textAlignment,
          } = obj.getMaterialText(idx);

          text = text.replace(/\n|\\n/g, NEWLINE_PLACEHOLDER);
          fontFace = fontFace.replaceAll(" ", FONT_SPACE_PLACEHOLDER);

          txtArr.push(
            [
              "txt",
              idx,
              materialSize,
              fontFace,
              fontSize,
              bold,
              formatHex(fontColor),
              formatHex(backColor, 8),
              textAlignment,
              text,
            ].join(" "),
          );
        }
      }

      const matOutput = matArr.join("\n");
      const txtOutput = txtArr.join("\n");

      const converted =
        objOutput +
        matOutput +
        (matArr.length ? "\n" : "") +
        txtOutput +
        (txtArr.length ? "\n" : "");

      if (!ws.write(converted)) {
        await new Promise<void>((resolve) => ws.once("drain", resolve));
      }
    }

    for (const group of removalGroups) {
      for (const [modelId, centerX, centerY, centerZ, radius] of group) {
        const rmvOutput =
          [
            "rmv",
            modelId,
            centerX.toFixed(6),
            centerY.toFixed(6),
            centerZ.toFixed(6),
            radius.toFixed(2),
          ].join(" ") + "\n";
        if (!ws.write(rmvOutput)) {
          await new Promise<void>((resolve) => ws.once("drain", resolve));
        }
      }
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      ws.once("error", reject);
      ws.once("finish", resolve);
      ws.once("close", resolve);
      ws.end();
    });
  }
}
