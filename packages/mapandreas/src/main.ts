import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { MapAndreasMode } from "./enum";
import { MapAndreasError } from "./enum";
import { MapAndreasException } from "./exceptions";

const RAW_GRID_CELLS = 6000;

function getModeInfo(mode: MapAndreasMode) {
  switch (mode) {
    case MapAndreasMode.Full:
    case MapAndreasMode.NoBuffer:
      return { cells: 6000, resolution: 1 };
    case MapAndreasMode.Minimal:
    case MapAndreasMode.Medium:
      return { cells: 2000, resolution: 3 };
    default:
      throw new MapAndreasException(`Unknown MapAndreasMode: ${mode}`);
  }
}

interface State {
  data: Uint16Array;
  mode: MapAndreasMode;
}

let state: State | null = null;
let initGeneration = 0;
let initInFlight = false;

function assertInit(): State {
  if (!state) {
    throw new MapAndreasException("Not initialized. Call MapAndreas.init() first.");
  }
  return state;
}

function findZ(s: State, x: number, y: number): { z: number; ret: MapAndreasError } {
  const { cells, resolution } = getModeInfo(s.mode);

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    x < -3000 ||
    x > 3000 ||
    y < -3000 ||
    y > 3000
  ) {
    return { z: 0, ret: MapAndreasError.InvalidArea };
  }

  const gridX = Math.trunc(x) + 3000;
  const gridY = (Math.trunc(y) - 3000) * -1;

  if (gridX < 0 || gridX >= RAW_GRID_CELLS || gridY < 0 || gridY >= RAW_GRID_CELLS) {
    return { z: 0, ret: MapAndreasError.InvalidArea };
  }

  const idx = Math.trunc(gridY / resolution) * cells + Math.trunc(gridX / resolution);
  return { z: s.data[idx] / 100, ret: MapAndreasError.Success };
}

export class MapAndreas {
  private constructor() {
    throw new MapAndreasException("This is a static class and cannot be instantiated.");
  }

  /**
   * @throws {MapAndreasException} When `mode` is unknown, the heightmap file cannot be read, or its size does not match `mode`.
   */
  static async init(mode: MapAndreasMode, name: string): Promise<void> {
    if (state) return;
    if (initInFlight) {
      throw new MapAndreasException("MapAndreas initialization is already in progress");
    }

    const { cells } = getModeInfo(mode);
    const expectedBytes = cells * cells * 2;
    initInFlight = true;
    const generation = ++initGeneration;

    let buffer: Buffer;
    try {
      buffer = await readFile(resolve(name));
    } catch {
      if (generation === initGeneration) initInFlight = false;
      throw new MapAndreasException(`Failed to read heightmap file: ${name}`);
    }

    if (buffer.length !== expectedBytes) {
      if (generation === initGeneration) initInFlight = false;
      throw new MapAndreasException(
        `Invalid heightmap file size for mode ${mode}: expected ${expectedBytes} bytes, got ${buffer.length}`,
      );
    }

    if (generation !== initGeneration) {
      throw new MapAndreasException("Heightmap initialization was cancelled by unload");
    }

    state = {
      data: new Uint16Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 2),
      mode,
    };
    initInFlight = false;
  }

  static unload(): void {
    state = null;
    initGeneration++;
    initInFlight = false;
  }

  /**
   * @throws {MapAndreasException} When `init()` has not been called yet.
   */
  static findZFor2DCoord(x: number, y: number): { z: number; ret: MapAndreasError } {
    return findZ(assertInit(), x, y);
  }

  /**
   * @throws {MapAndreasException} When `init()` has not been called yet.
   */
  static findAverageZ(x: number, y: number): { z: number; ret: MapAndreasError } {
    const s = assertInit();
    const { resolution } = getModeInfo(s.mode);

    const p1 = findZ(s, x, y);
    if (p1.ret !== MapAndreasError.Success) return p1;

    const nx = x < 0 ? x + resolution : x - resolution;
    const ny = y < 0 ? y + resolution : y - resolution;

    const p2 = findZ(s, nx, y);
    const p3 = findZ(s, x, ny);

    const xx = Math.abs(x - Math.trunc(x));
    const yy = Math.abs(y - Math.trunc(y));

    const z = p1.z + xx * (p1.z - p2.z) + yy * (p1.z - p3.z);
    return { z, ret: MapAndreasError.Success };
  }

  /**
   * @throws {MapAndreasException} When `init()` has not been called yet.
   */
  static setZFor2DCoord(x: number, y: number, z: number): boolean {
    const s = assertInit();
    const { cells, resolution } = getModeInfo(s.mode);
    if (!Number.isFinite(z) || z < 0) return false;
    const encoded = Math.trunc(z * 100 + 0.5);
    if (encoded > 65535) return false;
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < -3000 ||
      x > 3000 ||
      y < -3000 ||
      y > 3000
    ) {
      return false;
    }

    const gridX = Math.trunc(x) + 3000;
    const gridY = (Math.trunc(y) - 3000) * -1;

    if (gridX < 0 || gridX >= RAW_GRID_CELLS || gridY < 0 || gridY >= RAW_GRID_CELLS) {
      return false;
    }

    const idx = Math.trunc(gridY / resolution) * cells + Math.trunc(gridX / resolution);
    s.data[idx] = encoded;
    return true;
  }

  /**
   * @throws {MapAndreasException} When `init()` has not been called yet.
   */
  static async saveCurrentHMap(name: string): Promise<boolean> {
    const s = assertInit();
    try {
      await writeFile(
        resolve(name),
        new Uint8Array(s.data.buffer, s.data.byteOffset, s.data.byteLength),
      );
      return true;
    } catch {
      return false;
    }
  }
}

export * from "./enum";
export * from "./exceptions";
