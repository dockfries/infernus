import { DynamicObject, Player } from "@infernus/core";
import { objParser } from "./object";
import { IMapLoadOptions, RemoveBuildingArgs } from "../interfaces";
import { materialTextParser } from "./materialText";
import { materialParser } from "./material";
import { removeBuildingParser } from "./removeBuilding";
import { processLineByLine } from "../utils";
import { MapLoaderException } from "../utils/error";

function splitLine(lineStr: string) {
  if (/^txt(?:\s|$)/.test(lineStr)) {
    const match = lineStr.match(/^(\S+(?:\s+\S+){8})(?:\s+([\s\S]*))?$/);
    if (match) {
      const parts = match[1].split(/\s+/);
      parts.push(match[2] ?? "");
      return parts;
    }
  }
  return lineStr.split(/\s+/);
}

export async function mapReader(options: IMapLoadOptions) {
  let currentLine = 0;
  let materialTarget: DynamicObject | null = null;

  const removedBuilding: RemoveBuildingArgs = [];
  const objects: DynamicObject[] = [];

  function parseLine(lineStr: string) {
    if (!lineStr.length) {
      return;
    }

    currentLine++;

    const line = splitLine(lineStr);
    const operator = line[0];
    if (operator === "rmv") {
      removedBuilding.push(removeBuildingParser(line));
    } else if (operator === "mat") {
      if (!materialTarget) {
        throw new MapLoaderException({
          msg: `parseLine: no object target, cannot material`,
        });
      }
      materialParser(materialTarget, line);
    } else if (operator === "txt") {
      if (!materialTarget) {
        throw new MapLoaderException({
          msg: `parseLine: no object target, cannot materialText`,
        });
      }
      materialTextParser(materialTarget, line, options);
    } else {
      materialTarget = objParser(line, options);
      objects.push(materialTarget);
    }
  }

  let rl: ReturnType<typeof processLineByLine> | null = null;

  try {
    const { source } = options;
    if (typeof source === "string") {
      rl = processLineByLine(source);
      for await (const lineStr of rl) {
        parseLine(lineStr.trim());
      }
    } else {
      let isDone = false;

      while (!isDone) {
        const lines = await source(() => {
          isDone = true;
        });

        if (!lines.length) {
          isDone = true;
          break;
        }

        for (const lineStr of lines as string[]) {
          parseLine(lineStr.trim());
        }
      }
    }

    if (objects.length === 0) {
      throw new MapLoaderException({ msg: "map contains no valid objects" });
    }

    return {
      objects,
      removedBuilding,
    };
  } catch (err) {
    objects.forEach((obj) => {
      if (obj.isValid()) {
        obj.destroy();
      }
    });
    objects.length = 0;
    removedBuilding.length = 0;

    if (err instanceof MapLoaderException) {
      err.context.msg = `lineNo: ${currentLine} ${err.context.msg}`;
      throw new MapLoaderException(err.context);
    }

    throw err;
  } finally {
    if (rl) {
      rl.close();
    }
  }
}

export async function applyRemovedBuildings(removedBuilding: RemoveBuildingArgs) {
  let colandreas: typeof import("@infernus/colandreas") | null = null;

  if (typeof samp !== "undefined" && samp.defined && samp.defined._colandreas_included) {
    colandreas = await import("@infernus/colandreas");
  }

  removedBuilding.forEach((rmv) => {
    Player.getInstances().forEach((p) => {
      p.removeBuilding(...rmv);
    });
    if (colandreas) {
      colandreas.removeBuilding(...rmv);
    }
  });
}
