/* eslint-disable prefer-const */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { ObjectMaterialAlignmentEnum } from "@infernus/core";
import { ensureLength } from "../utils/error";
import { FONT_SPACE_PLACEHOLDER, MAT_SIZE_VALUE, NEWLINE_PLACEHOLDER } from "../constants";
import { extractCallArguments, paramsSplit } from "../utils";

export function materialTextConverter(funcMatch: RegExpMatchArray, line: string) {
  let funcName = "SetObjectMaterialText";

  if (funcMatch[1]) {
    funcName = "SetDynamicObjectMaterialText";
  }

  const params = paramsSplit(extractCallArguments(line, /^.*Set(Dynamic)?ObjectMaterialText\(/));

  ensureLength(
    "materialTextConverter",
    params,
    funcName === "SetObjectMaterialText" ? 2 : 3,
    params.length,
  );

  let materialIndex: string;
  let text: string;
  if (funcName === "SetObjectMaterialText") {
    text = params[1];
    materialIndex = params[2] ?? "0";
  } else {
    materialIndex = params[1];
    text = params[2];
  }
  const materialSize = params[3] ?? "90";
  let fontFace = params[4] ?? "Arial";
  const fontSize = params[5] ?? "24";
  const boldValue = params[6] ?? "1";
  const fontColor = params[7] ?? "0xFFFFFFFF";
  const backColor = params[8] ?? "0";
  const textAlignment = params[9] ?? ObjectMaterialAlignmentEnum.LEFT.toString();

  text = text.replace(/\n|\\n/g, NEWLINE_PLACEHOLDER);
  fontFace = fontFace.replaceAll(" ", FONT_SPACE_PLACEHOLDER);

  let _materialSize = +materialSize;

  if (materialSize in MAT_SIZE_VALUE) {
    _materialSize = MAT_SIZE_VALUE[materialSize as unknown as keyof typeof MAT_SIZE_VALUE];
  }

  let _textAlignment = +textAlignment;

  if (textAlignment in MAT_SIZE_VALUE) {
    _textAlignment = MAT_SIZE_VALUE[textAlignment as unknown as keyof typeof MAT_SIZE_VALUE];
  }

  return {
    materialIndex: +materialIndex,
    text,
    materialSize: _materialSize,
    fontFace,
    fontSize: +fontSize,
    bold: boldValue === "true" ? 1 : boldValue === "false" ? 0 : +boldValue,
    fontColor,
    backColor,
    textAlignment: _textAlignment,
  };
}
