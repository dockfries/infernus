/* eslint-disable prefer-const */
import { TXT_SPACE_PLACEHOLDER } from "../constants";
import { extractCallArguments, paramsSplit, replaceTexture } from "../utils";
import { ensureLength } from "../utils/error";

export function materialConverter(line: string) {
  const params = paramsSplit(extractCallArguments(line, /^.*Set(Dynamic)?ObjectMaterial\(/));

  ensureLength("materialConverter", params, 5, params.length);

  let [
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    objectId,
    index,
    modelId,
    textureLib,
    textureName,
    color = "0",
  ] = params;

  const replaced = replaceTexture(modelId, textureLib, textureName);
  let _modelId = replaced.modelId;
  textureLib = replaced.textureLib;
  textureName = replaced.textureName;

  if (textureName.includes(" ")) {
    textureName = textureName.replaceAll(" ", TXT_SPACE_PLACEHOLDER);
  }

  return {
    index: +index,
    modelId: _modelId,
    textureLib,
    textureName,
    color: +color,
  };
}
