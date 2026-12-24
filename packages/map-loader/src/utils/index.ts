import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { INTERNAL_MAP } from "../constants";

export function processLineByLine(filePath: string) {
  const fileStream = fs.createReadStream(filePath);

  return readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });
}

export function uniqId() {
  let id = -1;
  while (id === -1) {
    const randId = Math.floor(Math.random() * 0xffffff);
    if (!INTERNAL_MAP.loadedMaps.has(randId)) {
      id = randId;
    }
  }
  return id;
}

export function replaceTexture(modelId: number | string, textureLib: string, textureName: string) {
  if (+modelId === 16644 && textureLib === "a51_detailstuff" && textureName === "roucghstonebrtb") {
    return {
      modelId: 18888,
      textureLib: "forcefields",
      textureName: "white",
    };
  }
  return {
    modelId: +modelId,
    textureLib,
    textureName,
  };
}

export function formatHex(num: number, digits = 2) {
  return "0x" + (num >>> 0).toString(16).padStart(digits, "0");
}

export function stripPawnComments(line: string, state: { inBlock: boolean }) {
  let result = "";
  let quote = "";
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (state.inBlock) {
      if (char === "*" && line[i + 1] === "/") {
        state.inBlock = false;
        i++;
      }
      continue;
    }
    if (quote) {
      result += char;
      if (char === "\\" && i + 1 < line.length) {
        result += line[++i];
      } else if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      result += char;
      continue;
    }
    if (char === "/" && line[i + 1] === "/") break;
    if (char === "/" && line[i + 1] === "*") {
      state.inBlock = true;
      i++;
      continue;
    }
    result += char;
  }
  return result;
}

export function paramsSplit(str: string) {
  const params: string[] = [];
  let current = "";
  let quote = "";
  let escaping = false;
  let depth = 0;
  for (const char of str) {
    if (quote) {
      current += char;
      if (escaping) escaping = false;
      else if (char === "\\") escaping = true;
      else if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === "{" || char === "[" || char === "(") depth++;
    else if (char === "}" || char === "]" || char === ")") depth = Math.max(0, depth - 1);
    if (char === "," && depth === 0) {
      params.push(current.trim().replace(/^"|"$/g, ""));
      current = "";
      continue;
    }
    current += char;
  }
  params.push(current.trim().replace(/^"|"$/g, ""));
  return params;
}

export function extractCallArguments(line: string, prefix: RegExp) {
  const matched = line.match(prefix);
  if (!matched) return line;
  const start = (matched.index ?? 0) + matched[0].length;
  let quote = "";
  let escaping = false;
  let depth = 0;
  for (let i = start; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (escaping) escaping = false;
      else if (char === "\\") escaping = true;
      else if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "(") depth++;
    else if (char === ")") {
      if (depth === 0) return line.slice(start, i);
      depth--;
    }
  }
  return line.slice(start);
}

export function isSamePath(path1: string, path2: string) {
  const absolutePath1 = path.resolve(path1);
  const absolutePath2 = path.resolve(path2);

  return process.platform === "win32"
    ? absolutePath1.toLowerCase() === absolutePath2.toLowerCase()
    : absolutePath1 === absolutePath2;
}
