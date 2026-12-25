// Reference to Peter Szombati's samp-node-lib

type ColorChannels = [red: number, green: number, blue: number, alpha: number];

const INVALID_COLOR: ColorChannels = [0, 0, 0, 255];

const clampChannel = (value: number) => Math.min(255, Math.max(0, Math.floor(value)));

// Accepts #RGB, #RRGGBB, #RRGGBBAA and functional values such as (r, g, b[, a]).
function parseColorChannels(value: string): ColorChannels | null {
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) return null;
    const expanded = hex.length === 3 ? [...hex].map((char) => char + char).join("") : hex;
    const color = parseInt(expanded.padEnd(8, "F"), 16);
    return [color >>> 24, (color >>> 16) & 0xff, (color >>> 8) & 0xff, color & 0xff];
  }

  const channels = (value.match(/-?[0-9]+(?:\.[0-9]+)?/g) ?? []).map(Number);
  if (channels.length !== 3 && channels.length !== 4) return null;
  const [red, green, blue, alpha = 255] = channels;
  return [
    clampChannel(red),
    clampChannel(green),
    clampChannel(blue),
    alpha >= 0 && alpha <= 1 ? Math.floor(alpha * 255) : clampChannel(alpha),
  ];
}

function parseColor(value: string | number): ColorChannels | number {
  if (typeof value === "number") return value;
  const numeric = +value;
  if (!isNaN(numeric)) return numeric;
  return parseColorChannels(value) ?? INVALID_COLOR;
}

export function rgba(value: string | number): number {
  const color = parseColor(value);
  if (typeof color === "number") return color;
  const [red, green, blue, alpha] = color;
  return ((red << 24) | (green << 16) | (blue << 8) | alpha) >>> 0;
}

export function argb(value: string | number): number {
  const color = parseColor(value);
  if (typeof color === "number") return color;
  const [red, green, blue, alpha] = color;
  return ((alpha << 24) | (red << 16) | (green << 8) | blue) >>> 0;
}
