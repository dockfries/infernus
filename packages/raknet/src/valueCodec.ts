import { PacketRpcValueType } from "./enums";
import { RakNetException } from "./exceptions";

export const DEFAULT_STRING8_MAX_BYTES = 256;
export const DEFAULT_STRING32_MAX_BYTES = 4096;
export const DEFAULT_CSTRING_MAX_BYTES = 4096;

export type ReadSpec =
  | { format: string; sizeMode: "none" }
  | { format: string; sizeMode: "required" }
  | { format: string; sizeMode: "fixed"; fixedCount: number }
  | { format: string; sizeMode: "capacity"; defaultCapacity?: number };

export type WriteSpec = {
  format: string;
  sizeMode: "none" | "required";
};

export type ValueCodec = {
  read: ReadSpec;
  write: WriteSpec;
};

export const VALUE_CODECS = {
  INT: {
    read: { format: "iI", sizeMode: "none" },
    write: { format: "ii", sizeMode: "none" },
  },
  FLOAT: {
    read: { format: "iF", sizeMode: "none" },
    write: { format: "if", sizeMode: "none" },
  },
  STRING: {
    read: { format: "iSi", sizeMode: "capacity" },
    write: { format: "is", sizeMode: "none" },
  },
  CSTRING: {
    read: {
      format: "iSi",
      sizeMode: "capacity",
      defaultCapacity: DEFAULT_CSTRING_MAX_BYTES,
    },
    write: { format: "is", sizeMode: "none" },
  },
  BITS: {
    read: { format: "iIi", sizeMode: "required" },
    write: { format: "iii", sizeMode: "required" },
  },
  VEC3: {
    read: { format: "iVi", sizeMode: "fixed", fixedCount: 3 },
    write: { format: "iv", sizeMode: "none" },
  },
  VEC4: {
    read: { format: "iVi", sizeMode: "fixed", fixedCount: 4 },
    write: { format: "iv", sizeMode: "none" },
  },
  STR8: {
    read: {
      format: "iSi",
      sizeMode: "capacity",
      defaultCapacity: DEFAULT_STRING8_MAX_BYTES,
    },
    write: { format: "is", sizeMode: "none" },
  },
  STR32: {
    read: {
      format: "iSi",
      sizeMode: "capacity",
      defaultCapacity: DEFAULT_STRING32_MAX_BYTES,
    },
    write: { format: "is", sizeMode: "none" },
  },
} as const satisfies Record<string, ValueCodec>;

export type ValueKind = keyof typeof VALUE_CODECS;

export const TYPE_TO_KIND: Record<number, ValueKind> = {
  [PacketRpcValueType.Int8]: "INT",
  [PacketRpcValueType.Int16]: "INT",
  [PacketRpcValueType.Int32]: "INT",
  [PacketRpcValueType.UInt8]: "INT",
  [PacketRpcValueType.UInt16]: "INT",
  [PacketRpcValueType.UInt32]: "INT",
  [PacketRpcValueType.Bool]: "INT",
  [PacketRpcValueType.Float]: "FLOAT",
  [PacketRpcValueType.String]: "STRING",
  [PacketRpcValueType.CInt8]: "INT",
  [PacketRpcValueType.CInt16]: "INT",
  [PacketRpcValueType.CInt32]: "INT",
  [PacketRpcValueType.CUInt8]: "INT",
  [PacketRpcValueType.CUInt16]: "INT",
  [PacketRpcValueType.CUInt32]: "INT",
  [PacketRpcValueType.CFloat]: "FLOAT",
  [PacketRpcValueType.CBool]: "INT",
  [PacketRpcValueType.CString]: "CSTRING",
  [PacketRpcValueType.Bits]: "BITS",
  [PacketRpcValueType.Float3]: "VEC3",
  [PacketRpcValueType.Float4]: "VEC4",
  [PacketRpcValueType.Vector]: "VEC3",
  [PacketRpcValueType.NormQuat]: "VEC4",
  [PacketRpcValueType.String8]: "STR8",
  [PacketRpcValueType.String32]: "STR32",
};

export const BOOL_TYPES = new Set([PacketRpcValueType.Bool, PacketRpcValueType.CBool]);

export function getValueCodec(type: PacketRpcValueType): ValueCodec {
  const kind = TYPE_TO_KIND[type];
  if (!kind) {
    throw new RakNetException(`Unsupported value type ${type}`);
  }
  return VALUE_CODECS[kind];
}

export function isExactStringType(type: PacketRpcValueType) {
  return (
    type === PacketRpcValueType.String ||
    type === PacketRpcValueType.String8 ||
    type === PacketRpcValueType.String32
  );
}

export function isStringType(type: PacketRpcValueType) {
  return isExactStringType(type) || type === PacketRpcValueType.CString;
}

export function getStringLabel(type: PacketRpcValueType) {
  switch (type) {
    case PacketRpcValueType.String8:
      return "String8";
    case PacketRpcValueType.String32:
      return "String32";
    case PacketRpcValueType.CString:
      return "CString";
    default:
      return "String";
  }
}

export function validateBitsSize(size: number | undefined): asserts size is number {
  if (typeof size === "undefined") {
    throw new RakNetException("Bits requires size");
  }
  if (!Number.isInteger(size) || size < 1 || size > 32) {
    throw new RakNetException("Bits size must be between 1 and 32");
  }
}

export function getFixedReadBits(type: PacketRpcValueType, size?: number) {
  switch (type) {
    case PacketRpcValueType.Int8:
    case PacketRpcValueType.UInt8:
      return 8;
    case PacketRpcValueType.Int16:
    case PacketRpcValueType.UInt16:
      return 16;
    case PacketRpcValueType.Int32:
    case PacketRpcValueType.UInt32:
    case PacketRpcValueType.Float:
      return 32;
    case PacketRpcValueType.Bool:
    case PacketRpcValueType.CBool:
      return 1;
    case PacketRpcValueType.CFloat:
      return 2 * 8;
    case PacketRpcValueType.Bits:
      return size;
    case PacketRpcValueType.Float3:
      return 3 * 32;
    case PacketRpcValueType.Float4:
      return 4 * 32;
    case PacketRpcValueType.Vector:
      // ReadVector starts with a 32-bit magnitude; the remaining fields are compressed.
      return 32;
    case PacketRpcValueType.NormQuat:
      // Four sign bits plus three 16-bit components.
      return 4 + 3 * 16;
    default:
      return undefined;
  }
}
