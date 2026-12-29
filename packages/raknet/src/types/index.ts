import { PacketRpcValueType } from "../enums";
import { VALUE_CODECS } from "../valueCodec";

export type BitStreamRaw = number;
export type Vector3<T> = [T, T, T];
export type Vector4<T> = [T, T, T, T];

export { BOOL_TYPES, TYPE_TO_KIND } from "../valueCodec";
export type { ValueKind } from "../valueCodec";

/**
 * Legacy shape kept for backward compatibility. Internal code uses the
 * semantic codec metadata from the runtime codec module.
 */
export const VALUE_KIND = {
  INT: { r: VALUE_CODECS.INT.read.format, w: VALUE_CODECS.INT.write.format },
  FLOAT: { r: VALUE_CODECS.FLOAT.read.format, w: VALUE_CODECS.FLOAT.write.format },
  STRING: { r: VALUE_CODECS.STRING.read.format, w: VALUE_CODECS.STRING.write.format },
  CSTRING: { r: VALUE_CODECS.CSTRING.read.format, w: VALUE_CODECS.CSTRING.write.format },
  BITS: { r: VALUE_CODECS.BITS.read.format, w: VALUE_CODECS.BITS.write.format, sr: true },
  VEC3: {
    r: VALUE_CODECS.VEC3.read.format,
    w: VALUE_CODECS.VEC3.write.format,
    n: VALUE_CODECS.VEC3.read.fixedCount,
  },
  VEC4: {
    r: VALUE_CODECS.VEC4.read.format,
    w: VALUE_CODECS.VEC4.write.format,
    n: VALUE_CODECS.VEC4.read.fixedCount,
  },
  STR8: { r: VALUE_CODECS.STR8.read.format, w: VALUE_CODECS.STR8.write.format },
  STR32: { r: VALUE_CODECS.STR32.read.format, w: VALUE_CODECS.STR32.write.format },
} as const;

export type WriteTuple =
  | readonly [type: PacketRpcValueType.Int8, value: number]
  | readonly [type: PacketRpcValueType.Int16, value: number]
  | readonly [type: PacketRpcValueType.Int32, value: number]
  | readonly [type: PacketRpcValueType.UInt8, value: number]
  | readonly [type: PacketRpcValueType.UInt16, value: number]
  | readonly [type: PacketRpcValueType.UInt32, value: number]
  | readonly [type: PacketRpcValueType.Float, value: number]
  | readonly [type: PacketRpcValueType.Bool, value: number | boolean]
  | readonly [type: PacketRpcValueType.String, value: string]
  | readonly [type: PacketRpcValueType.String, value: string, size: number]
  | readonly [type: PacketRpcValueType.CInt8, value: number]
  | readonly [type: PacketRpcValueType.CInt16, value: number]
  | readonly [type: PacketRpcValueType.CInt32, value: number]
  | readonly [type: PacketRpcValueType.CUInt8, value: number]
  | readonly [type: PacketRpcValueType.CUInt16, value: number]
  | readonly [type: PacketRpcValueType.CUInt32, value: number]
  | readonly [type: PacketRpcValueType.CFloat, value: number]
  | readonly [type: PacketRpcValueType.CBool, value: number | boolean]
  | readonly [type: PacketRpcValueType.CString, value: string]
  | readonly [type: PacketRpcValueType.CString, value: string, size: number]
  | readonly [type: PacketRpcValueType.Bits, value: number]
  | readonly [type: PacketRpcValueType.Bits, value: number, size: number]
  | readonly [type: PacketRpcValueType.Float3, value: Vector3<number>]
  | readonly [type: PacketRpcValueType.Float4, value: Vector4<number>]
  | readonly [type: PacketRpcValueType.Vector, value: Vector3<number>]
  | readonly [type: PacketRpcValueType.NormQuat, value: Vector4<number>]
  | readonly [type: PacketRpcValueType.String8, value: string]
  | readonly [type: PacketRpcValueType.String32, value: string];

type ValueTypeForRead<T extends PacketRpcValueType> = T extends
  | PacketRpcValueType.Bool
  | PacketRpcValueType.CBool
  ? boolean
  : T extends PacketRpcValueType.Float3 | PacketRpcValueType.Vector
    ? Vector3<number>
    : T extends PacketRpcValueType.Float4 | PacketRpcValueType.NormQuat
      ? Vector4<number>
      : T extends
            | PacketRpcValueType.String
            | PacketRpcValueType.CString
            | PacketRpcValueType.String8
            | PacketRpcValueType.String32
        ? string
        : number;

export type ReadValueResult<T extends any[]> = T extends [infer First, ...infer Rest]
  ? First extends readonly [infer Type, ...any[]]
    ? Type extends PacketRpcValueType
      ? [ValueTypeForRead<Type>, ...ReadValueResult<Rest>]
      : never
    : never
  : [];
