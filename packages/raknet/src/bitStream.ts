import { PacketRpcValueType } from "./enums";
import { PacketRpcPriority, PacketRpcReliability } from "./enums";
import type { BitStreamRaw, Vector3, Vector4, ReadValueResult, WriteTuple } from "./types";
import { PR_MAX_WEAPON_SLOTS } from "./defines";
import type { IRconCommand, IStatsUpdate, IWeaponsUpdate } from "./interfaces";
import type { Vehicle, Player } from "@infernus/core";
import { InvalidEnum, I18n } from "@infernus/core";
import { RakNetException } from "./exceptions";
import {
  BOOL_TYPES,
  DEFAULT_STRING32_MAX_BYTES,
  DEFAULT_STRING8_MAX_BYTES,
  getFixedReadBits,
  getStringLabel,
  getValueCodec,
  isExactStringType,
  isStringType,
  validateBitsSize,
} from "./valueCodec";

type ReadItem = readonly [PacketRpcValueType] | readonly [PacketRpcValueType, number];

type NativeReadResult = {
  values: unknown[];
  nativeReturn: number;
};

type ReadBatch = {
  format: string;
  nativeArgs: unknown[];
  outputCount: number;
  boolPositions: number[];
  requiredBits: number;
  nextIndex: number;
};

type WriteBatch = {
  format: string;
  nativeArgs: unknown[];
  nextIndex: number;
};

// samp-node keeps native arguments in fixed 32-slot arrays. The leading stream
// handle and the `ir[...]` wrapper leave 28 format characters for batch items.
const MAX_BATCH_FORMAT_LENGTH = 28;

export class BitStream {
  public id: BitStreamRaw;

  constructor(from?: BitStreamRaw | BitStream) {
    if (!from) this.id = samp.callNative("BS_New", "") as BitStreamRaw;
    else if (from instanceof BitStream) {
      this.id = from.id;
    } else {
      this.id = from;
    }
  }

  private get handle(): BitStreamRaw {
    if (this.id === 0) {
      throw new RakNetException("BitStream has been deleted");
    }
    return this.id;
  }

  sendPacket(
    player: number | Player,
    priority = PacketRpcPriority.High,
    reliability = PacketRpcReliability.ReliableOrdered,
    orderingChannel = 0,
  ) {
    const id = typeof player === "number" ? player : player.id;
    return samp.callNative(
      "PR_SendPacket",
      "iiiii",
      this.handle,
      id,
      priority,
      reliability,
      orderingChannel,
    ) as number;
  }

  sendRPC(
    player: number | Player,
    rpcId: number,
    priority = PacketRpcPriority.High,
    reliability = PacketRpcReliability.ReliableOrdered,
    orderingChannel = 0,
  ) {
    const id = typeof player === "number" ? player : player.id;
    return samp.callNative(
      "PR_SendRPC",
      "iiiiii",
      this.handle,
      id,
      rpcId,
      priority,
      reliability,
      orderingChannel,
    ) as number;
  }

  emulateIncomingPacket(player: number | Player) {
    const pid = typeof player === "number" ? player : player.id;
    return samp.callNative("PR_EmulateIncomingPacket", "ii", this.handle, pid) as number;
  }

  emulateIncomingRPC(player: number | Player, rpcId: number) {
    const pid = typeof player === "number" ? player : player.id;
    return samp.callNative("PR_EmulateIncomingRPC", "iii", this.handle, pid, rpcId) as number;
  }

  newCopy() {
    const newId = samp.callNative("BS_NewCopy", "i", this.handle) as BitStreamRaw;
    return this.isIncoming() ? new IncomingBitStream(newId) : new BitStream(newId);
  }

  delete() {
    if (this.id === 0) return 1;

    const ret = samp.callNative("BS_Delete", "i", this.id) as number;
    if (ret) this.id = 0;
    return ret;
  }

  reset() {
    return samp.callNative("BS_Reset", "i", this.handle) as number;
  }

  resetReadPointer() {
    return samp.callNative("BS_ResetReadPointer", "i", this.handle) as number;
  }

  resetWritePointer() {
    return samp.callNative("BS_ResetWritePointer", "i", this.handle) as number;
  }

  ignoreBits(numberOfBits: number) {
    return samp.callNative("BS_IgnoreBits", "ii", this.handle, numberOfBits) as number;
  }

  setWriteOffset(offset: number) {
    return samp.callNative("BS_SetWriteOffset", "ii", this.handle, offset) as number;
  }

  getWriteOffset() {
    const [offset, ret]: [number, number] = samp.callNative("BS_GetWriteOffset", "iI", this.handle);
    return { offset, ret };
  }

  setReadOffset(offset: number) {
    return samp.callNative("BS_SetReadOffset", "ii", this.handle, offset) as number;
  }

  getReadOffset() {
    const [offset, ret]: [number, number] = samp.callNative("BS_GetReadOffset", "iI", this.handle);
    return { offset, ret };
  }

  getNumberOfBitsUsed() {
    const [bits, ret]: [number, number] = samp.callNative(
      "BS_GetNumberOfBitsUsed",
      "iI",
      this.handle,
    );
    return { bits, ret };
  }

  getNumberOfBytesUsed() {
    const [bytes, ret]: [number, number] = samp.callNative(
      "BS_GetNumberOfBytesUsed",
      "iI",
      this.handle,
    );
    return { bytes, ret };
  }

  getNumberOfUnreadBits() {
    const [bits, ret]: [number, number] = samp.callNative(
      "BS_GetNumberOfUnreadBits",
      "iI",
      this.handle,
    );
    return { bits, ret };
  }

  getNumberOfBitsAllocated() {
    const [bits, ret]: [number, number] = samp.callNative(
      "BS_GetNumberOfBitsAllocated",
      "iI",
      this.handle,
    );
    return { bits, ret };
  }

  /**
   * @throws {RakNetException} When a `Bits` or `String` value has a missing or invalid size.
   */
  readValue(type: PacketRpcValueType.Int8): [number, number];
  readValue(type: PacketRpcValueType.Int16): [number, number];
  readValue(type: PacketRpcValueType.Int32): [number, number];
  readValue(type: PacketRpcValueType.UInt8): [number, number];
  readValue(type: PacketRpcValueType.UInt16): [number, number];
  readValue(type: PacketRpcValueType.UInt32): [number, number];
  readValue(type: PacketRpcValueType.Float): [number, number];
  readValue(type: PacketRpcValueType.Bool): [boolean, number];
  readValue(type: PacketRpcValueType.String, length: number): [string, number];
  readValue(type: PacketRpcValueType.CInt8): [number, number];
  readValue(type: PacketRpcValueType.CInt16): [number, number];
  readValue(type: PacketRpcValueType.CInt32): [number, number];
  readValue(type: PacketRpcValueType.CUInt8): [number, number];
  readValue(type: PacketRpcValueType.CUInt16): [number, number];
  readValue(type: PacketRpcValueType.CUInt32): [number, number];
  readValue(type: PacketRpcValueType.CFloat): [number, number];
  readValue(type: PacketRpcValueType.CBool): [boolean, number];
  readValue(type: PacketRpcValueType.CString, length?: number): [string, number];
  readValue(type: PacketRpcValueType.Bits, size: number): [number, number];
  readValue(type: PacketRpcValueType.Float3): [Vector3<number>, number];
  readValue(type: PacketRpcValueType.Float4): [Vector4<number>, number];
  readValue(type: PacketRpcValueType.Vector): [Vector3<number>, number];
  readValue(type: PacketRpcValueType.NormQuat): [Vector4<number>, number];
  readValue(type: PacketRpcValueType.String8, length?: number): [string, number];
  readValue(type: PacketRpcValueType.String32, length?: number): [string, number];
  readValue<T extends Array<readonly [PacketRpcValueType] | readonly [PacketRpcValueType, number]>>(
    ...items: T
  ): [...ReadValueResult<T>, number];
  readValue(...args: any[]) {
    const isBatch = Array.isArray(args[0]);
    const normalized: ReadItem[] = isBatch
      ? args
      : args[1] !== undefined
        ? [[args[0], args[1]]]
        : [[args[0]]];
    const result = this.readMany(normalized);
    return isBatch
      ? [...result.values, result.nativeReturn]
      : [result.values[0], result.nativeReturn];
  }

  /**
   * @throws {RakNetException} When a `Bits` value has no size, or a string contains NUL or exceeds its encoded size.
   */
  writeValue(type: PacketRpcValueType.Int8, value: number): number;
  writeValue(type: PacketRpcValueType.Int16, value: number): number;
  writeValue(type: PacketRpcValueType.Int32, value: number): number;
  writeValue(type: PacketRpcValueType.UInt8, value: number): number;
  writeValue(type: PacketRpcValueType.UInt16, value: number): number;
  writeValue(type: PacketRpcValueType.UInt32, value: number): number;
  writeValue(type: PacketRpcValueType.Float, value: number): number;
  writeValue(type: PacketRpcValueType.Bool, value: boolean): number;
  writeValue(type: PacketRpcValueType.String, value: string): number;
  writeValue(type: PacketRpcValueType.CInt8, value: number): number;
  writeValue(type: PacketRpcValueType.CInt16, value: number): number;
  writeValue(type: PacketRpcValueType.CInt32, value: number): number;
  writeValue(type: PacketRpcValueType.CUInt8, value: number): number;
  writeValue(type: PacketRpcValueType.CUInt16, value: number): number;
  writeValue(type: PacketRpcValueType.CUInt32, value: number): number;
  writeValue(type: PacketRpcValueType.CFloat, value: number): number;
  writeValue(type: PacketRpcValueType.CBool, value: boolean): number;
  writeValue(type: PacketRpcValueType.CString, value: string): number;
  writeValue(type: PacketRpcValueType.Bits, value: number, size: number): number;
  writeValue(type: PacketRpcValueType.Float3, value: Vector3<number>): number;
  writeValue(type: PacketRpcValueType.Float4, value: Vector4<number>): number;
  writeValue(type: PacketRpcValueType.Vector, value: Vector3<number>): number;
  writeValue(type: PacketRpcValueType.NormQuat, value: Vector4<number>): number;
  writeValue(type: PacketRpcValueType.String8, value: string): number;
  writeValue(type: PacketRpcValueType.String32, value: string): number;
  writeValue(...tuples: WriteTuple[]): number;
  writeValue(...args: any[]): number {
    const isBatch = Array.isArray(args[0]);
    const normalized: WriteTuple[] = isBatch
      ? (args as WriteTuple[])
      : [args as unknown as WriteTuple];
    return this.writeMany(normalized);
  }

  private readMany(items: ReadItem[]): NativeReadResult {
    this.validateReadItems(items);

    const values: unknown[] = [];
    let nativeReturn = 0;
    let index = 0;

    while (index < items.length) {
      const [type, size] = items[index];

      if (isExactStringType(type)) {
        const [bytes, ret] = this.readExactStringBytes(type, size);
        values.push(I18n.decodeFromBuf(bytes));
        nativeReturn = ret;
        index++;
        continue;
      }

      const batch = this.planReadBatch(items, index);
      const result = this.executeReadBatch(batch);
      values.push(...result.values);
      nativeReturn = result.nativeReturn;
      index = batch.nextIndex;
    }

    return { values, nativeReturn };
  }

  private validateReadItems(items: ReadItem[]) {
    for (const [type, size] of items) {
      getValueCodec(type);

      if (type === PacketRpcValueType.Bits) {
        validateBitsSize(size);
        continue;
      }

      if (type === PacketRpcValueType.String) {
        if (typeof size === "undefined" || !Number.isInteger(size) || size <= 0) {
          throw new RakNetException("String requires size");
        }
        continue;
      }

      if (isExactStringType(type) || type === PacketRpcValueType.CString) {
        if (typeof size !== "undefined" && (!Number.isInteger(size) || size <= 0)) {
          throw new RakNetException(`${getStringLabel(type)} requires size`);
        }
      }
    }
  }

  private planReadBatch(items: ReadItem[], startIndex: number): ReadBatch {
    const firstCodec = getValueCodec(items[startIndex][0]);
    const batchFormat = firstCodec.read.format;
    const formatParts: string[] = [];
    const nativeArgs: unknown[] = [this.handle];
    const boolPositions: number[] = [];
    let formatLength = 1;
    let requiredBits = 0;
    let index = startIndex;

    for (; index < items.length; index++) {
      const [type, userSize] = items[index];
      if (isExactStringType(type)) break;

      const readSpec = getValueCodec(type).read;
      if (readSpec.format !== batchFormat) break;
      if (formatLength + readSpec.format.length > MAX_BATCH_FORMAT_LENGTH) break;

      if (BOOL_TYPES.has(type)) {
        boolPositions.push(formatParts.length);
      }

      formatParts.push(readSpec.format);
      nativeArgs.push(type);

      switch (readSpec.sizeMode) {
        case "none":
          break;
        case "fixed":
          nativeArgs.push(readSpec.fixedCount);
          break;
        case "required":
          validateBitsSize(userSize);
          nativeArgs.push(userSize);
          break;
        case "capacity":
          nativeArgs.push((userSize ?? readSpec.defaultCapacity ?? 0) + 1);
          break;
      }

      const fixedBits = getFixedReadBits(type, userSize);
      if (fixedBits !== undefined) requiredBits += fixedBits;
      formatLength += readSpec.format.length;
    }

    return {
      format: `ir[${formatParts.join("")}]`,
      nativeArgs,
      outputCount: formatParts.length,
      boolPositions,
      requiredBits,
      nextIndex: index,
    };
  }

  private executeReadBatch(batch: ReadBatch): NativeReadResult {
    if (batch.requiredBits > 0) {
      this.ensureUnreadBits(batch.requiredBits, "Value read");
    }

    const result = samp.callNative("BS_ReadValue", batch.format, ...batch.nativeArgs);
    if (!Array.isArray(result)) {
      throw new RakNetException("BS_ReadValue returned an invalid result");
    }

    const values: unknown[] = [...result];
    const nativeReturn = values.pop();
    if (typeof nativeReturn !== "number" || values.length !== batch.outputCount) {
      throw new RakNetException("BS_ReadValue returned an unexpected result");
    }

    for (const position of batch.boolPositions) {
      values[position] = !!values[position];
    }

    return { values, nativeReturn };
  }

  private validateWriteItems(items: WriteTuple[]) {
    for (const [type, value, userSize] of items) {
      getValueCodec(type);

      if (type === PacketRpcValueType.Bits) {
        validateBitsSize(userSize);
      }
      if (isStringType(type)) {
        const stringValue = value as string;
        BitStream.assertNoNul(stringValue);
        if (type === PacketRpcValueType.String8 && Buffer.byteLength(stringValue, "utf8") > 255) {
          throw new RakNetException("String8 value exceeds 255 bytes");
        }
      }
    }
  }

  private planWriteBatch(items: WriteTuple[], startIndex: number): WriteBatch {
    const batchFormat = getValueCodec(items[startIndex][0]).write.format;
    const formatParts: string[] = [];
    const nativeArgs: unknown[] = [this.handle];
    let formatLength = 1;
    let index = startIndex;

    for (; index < items.length; index++) {
      const [type, value, userSize] = items[index];
      const writeSpec = getValueCodec(type).write;
      if (writeSpec.format !== batchFormat) break;
      if (formatLength + writeSpec.format.length > MAX_BATCH_FORMAT_LENGTH) break;

      formatParts.push(writeSpec.format);
      nativeArgs.push(type, value);
      if (writeSpec.sizeMode === "required") {
        validateBitsSize(userSize);
        nativeArgs.push(userSize);
      }
      formatLength += writeSpec.format.length;
    }

    return {
      format: `ir[${formatParts.join("")}]`,
      nativeArgs,
      nextIndex: index,
    };
  }

  private executeWriteBatch(batch: WriteBatch) {
    const result = samp.callNative("BS_WriteValue", batch.format, ...batch.nativeArgs);
    if (typeof result !== "number") {
      throw new RakNetException("BS_WriteValue returned an invalid result");
    }
    return result;
  }

  private writeMany(items: WriteTuple[]): number {
    this.validateWriteItems(items);

    let result = 0;
    let index = 0;

    while (index < items.length) {
      const batch = this.planWriteBatch(items, index);
      result = this.executeWriteBatch(batch);
      index = batch.nextIndex;
    }

    return result;
  }

  private static isNotUtf8(charset: string) {
    const _charset = charset.toLowerCase();
    return _charset !== "utf8" && _charset !== "utf-8";
  }

  private static assertNoNul(value: string) {
    if (value.includes("\0")) {
      throw new RakNetException("String cannot contain NUL");
    }
  }

  private readRawValue(
    type: PacketRpcValueType,
    outputCapacity: number,
    nativeSize: number,
  ): [number[], number] {
    // `iAii` lets samp-node allocate `outputCapacity` cells while forwarding
    // `nativeSize` (not the capacity) to BS_ReadValue.
    const result = samp.callNative(
      "BS_ReadValue",
      "ir[iAii]",
      this.handle,
      type,
      outputCapacity,
      nativeSize,
    ) as [number[], number];
    return [result[0], result[1]];
  }

  private ensureUnreadBits(requiredBits: number, label: string) {
    const unreadBits = this.getNumberOfUnreadBits().bits;
    if (unreadBits < requiredBits) {
      throw new RakNetException(
        `${label} requires ${requiredBits} bits, but only ${Math.max(0, unreadBits)} are unread`,
      );
    }
  }

  private ensureUnreadBytes(size: number, label: string) {
    const unreadBits = this.getNumberOfUnreadBits().bits;
    if (unreadBits < size * 8) {
      throw new RakNetException(
        `${label} requires ${size} bytes, but only ${Math.floor(unreadBits / 8)} are unread`,
      );
    }
  }

  private readLengthPrefixedStringBytes(
    type: PacketRpcValueType.String8 | PacketRpcValueType.String32,
    maxSize: number,
  ): [number[], number] {
    const label = getStringLabel(type);
    if (!Number.isInteger(maxSize) || maxSize <= 0) {
      throw new RakNetException(`${label} requires size`);
    }

    const prefixBytes = type === PacketRpcValueType.String8 ? 1 : 4;
    this.ensureUnreadBytes(prefixBytes, label);

    const [declaredSize, ret] =
      type === PacketRpcValueType.String8 ? this.readUint8() : this.readUint32();

    if (!Number.isSafeInteger(declaredSize) || declaredSize < 0) {
      throw new RakNetException(`${label} has an invalid length`);
    }
    if (declaredSize > maxSize) {
      throw new RakNetException(`${label} length ${declaredSize} exceeds max size ${maxSize}`);
    }
    if (declaredSize === 0) return [[], ret];

    this.ensureUnreadBytes(declaredSize, label);
    return this.readRawValue(PacketRpcValueType.String, declaredSize + 1, declaredSize);
  }

  private readExactStringBytes(
    type: PacketRpcValueType.String | PacketRpcValueType.String8 | PacketRpcValueType.String32,
    size: number | undefined,
  ): [number[], number] {
    if (type === PacketRpcValueType.String8 || type === PacketRpcValueType.String32) {
      const defaultSize =
        type === PacketRpcValueType.String8
          ? DEFAULT_STRING8_MAX_BYTES
          : DEFAULT_STRING32_MAX_BYTES;
      return this.readLengthPrefixedStringBytes(type, size ?? defaultSize);
    }

    if (typeof size === "undefined" || !Number.isInteger(size) || size <= 0) {
      throw new RakNetException("String requires size");
    }
    this.ensureUnreadBytes(size, "String");
    return this.readRawValue(PacketRpcValueType.String, size + 1, size);
  }

  private writeRawBytes(type: PacketRpcValueType, data: number[]): number {
    return samp.callNative("BS_WriteValue", "ir[ia]", this.handle, type, data);
  }

  readInt8() {
    return this.readValue(PacketRpcValueType.Int8);
  }
  readInt16() {
    return this.readValue(PacketRpcValueType.Int16);
  }
  readInt32() {
    return this.readValue(PacketRpcValueType.Int32);
  }
  readUint8() {
    return this.readValue(PacketRpcValueType.UInt8);
  }
  readUint16() {
    return this.readValue(PacketRpcValueType.UInt16);
  }
  readUint32() {
    return this.readValue(PacketRpcValueType.UInt32);
  }
  readFloat() {
    return this.readValue(PacketRpcValueType.Float);
  }
  readBool() {
    return this.readValue(PacketRpcValueType.Bool);
  }
  readString(size: number, charset?: string) {
    const [bytes, ret] = this.readExactStringBytes(PacketRpcValueType.String, size);
    return [I18n.decodeFromBuf(bytes, charset), ret] as [string, number];
  }
  readCompressedInt8() {
    return this.readValue(PacketRpcValueType.CInt8);
  }
  readCompressedInt16() {
    return this.readValue(PacketRpcValueType.CInt16);
  }
  readCompressedInt32() {
    return this.readValue(PacketRpcValueType.CInt32);
  }
  readCompressedUint8() {
    return this.readValue(PacketRpcValueType.CUInt8);
  }
  readCompressedUint16() {
    return this.readValue(PacketRpcValueType.CUInt16);
  }
  readCompressedUint32() {
    return this.readValue(PacketRpcValueType.CUInt32);
  }
  readCompressedFloat() {
    return this.readValue(PacketRpcValueType.CFloat);
  }
  readCompressedBool() {
    return this.readValue(PacketRpcValueType.CBool);
  }
  readCompressedString(size: number, charset?: string) {
    if (charset && BitStream.isNotUtf8(charset)) {
      const [bytes, ret] = this.readRawValue(PacketRpcValueType.CString, size + 1, size + 1);
      return [I18n.decodeFromBuf(bytes, charset), ret] as [string, number];
    }
    return this.readValue(PacketRpcValueType.CString, size);
  }
  readBits(size: number) {
    return this.readValue(PacketRpcValueType.Bits, size);
  }
  readFloat3() {
    return this.readValue(PacketRpcValueType.Float3);
  }
  readFloat4() {
    return this.readValue(PacketRpcValueType.Float4);
  }
  readVector() {
    return this.readValue(PacketRpcValueType.Vector);
  }
  readNormQuat() {
    return this.readValue(PacketRpcValueType.NormQuat);
  }
  readString8(size?: number, charset?: string) {
    const [bytes, ret] = this.readExactStringBytes(PacketRpcValueType.String8, size);
    return [I18n.decodeFromBuf(bytes, charset), ret] as [string, number];
  }
  readString32(size?: number, charset?: string) {
    const [bytes, ret] = this.readExactStringBytes(PacketRpcValueType.String32, size);
    return [I18n.decodeFromBuf(bytes, charset), ret] as [string, number];
  }

  writeInt8(value: number) {
    return this.writeValue(PacketRpcValueType.Int8, value);
  }
  writeInt16(value: number) {
    return this.writeValue(PacketRpcValueType.Int16, value);
  }
  writeInt32(value: number) {
    return this.writeValue(PacketRpcValueType.Int32, value);
  }
  writeUint8(value: number) {
    return this.writeValue(PacketRpcValueType.UInt8, value);
  }
  writeUint16(value: number) {
    return this.writeValue(PacketRpcValueType.UInt16, value);
  }
  writeUint32(value: number) {
    return this.writeValue(PacketRpcValueType.UInt32, value);
  }
  writeFloat(value: number) {
    return this.writeValue(PacketRpcValueType.Float, value);
  }
  writeBool(value: boolean) {
    return this.writeValue(PacketRpcValueType.Bool, value);
  }
  writeString(value: string, charset?: string) {
    BitStream.assertNoNul(value);
    if (charset && BitStream.isNotUtf8(charset)) {
      return this.writeRawBytes(PacketRpcValueType.String, I18n.encodeToBuf(value, charset));
    }
    return this.writeValue(PacketRpcValueType.String, value);
  }
  writeCompressedInt8(value: number) {
    return this.writeValue(PacketRpcValueType.CInt8, value);
  }
  writeCompressedInt16(value: number) {
    return this.writeValue(PacketRpcValueType.CInt16, value);
  }
  writeCompressedInt32(value: number) {
    return this.writeValue(PacketRpcValueType.CInt32, value);
  }
  writeCompressedUint8(value: number) {
    return this.writeValue(PacketRpcValueType.CUInt8, value);
  }
  writeCompressedUint16(value: number) {
    return this.writeValue(PacketRpcValueType.CUInt16, value);
  }
  writeCompressedUint32(value: number) {
    return this.writeValue(PacketRpcValueType.CUInt32, value);
  }
  writeCompressedFloat(value: number) {
    return this.writeValue(PacketRpcValueType.CFloat, value);
  }
  writeCompressedBool(value: boolean) {
    return this.writeValue(PacketRpcValueType.CBool, value);
  }
  writeCompressedString(value: string, charset?: string) {
    BitStream.assertNoNul(value);
    if (charset && BitStream.isNotUtf8(charset)) {
      return this.writeRawBytes(PacketRpcValueType.CString, I18n.encodeToBuf(value, charset));
    }
    return this.writeValue(PacketRpcValueType.CString, value);
  }
  writeBits(value: number, size: number) {
    return this.writeValue(PacketRpcValueType.Bits, value, size);
  }
  writeFloat3(value: Vector3<number>) {
    return this.writeValue(PacketRpcValueType.Float3, value);
  }
  writeFloat4(value: Vector4<number>) {
    return this.writeValue(PacketRpcValueType.Float4, value);
  }
  writeVector(value: Vector3<number>) {
    return this.writeValue(PacketRpcValueType.Vector, value);
  }
  writeNormQuat(value: Vector4<number>) {
    return this.writeValue(PacketRpcValueType.NormQuat, value);
  }
  writeString8(value: string, charset?: string) {
    BitStream.assertNoNul(value);
    const encoded = I18n.encodeToBuf(value, charset ?? "utf8");
    if (encoded.length - 1 > 255) {
      throw new RakNetException("String8 value exceeds 255 bytes");
    }
    if (charset && BitStream.isNotUtf8(charset)) {
      return this.writeRawBytes(PacketRpcValueType.String8, encoded);
    }
    return this.writeValue(PacketRpcValueType.String8, value);
  }
  writeString32(value: string, charset?: string) {
    BitStream.assertNoNul(value);
    if (charset && BitStream.isNotUtf8(charset)) {
      return this.writeRawBytes(PacketRpcValueType.String32, I18n.encodeToBuf(value, charset));
    }
    return this.writeValue(PacketRpcValueType.String32, value);
  }

  static packAspectRatio(value: number) {
    return Math.round((value - 1.0) * 255.0);
  }

  static unpackAspectRatio(value: number): number {
    return value / 255.0 + 1.0;
  }

  static packCameraZoom(value: number) {
    return Math.round(((value - 35.0) / 35.0) * 63.0);
  }

  static unpackCameraZoom(value: number) {
    return (value / 63.0) * 35.0 + 35.0;
  }

  static packHealthArmour(health: number, armour: number) {
    let healthArmour;
    if (health > 0 && health < 100) {
      healthArmour = (health / 7) << 4;
    } else if (health >= 100) {
      healthArmour = 0xf0;
    } else {
      healthArmour = 0;
    }

    if (armour > 0 && armour < 100) {
      healthArmour |= armour / 7;
    } else if (armour >= 100) {
      healthArmour |= 0xf;
    }
    return healthArmour;
  }

  static unpackHealthArmour(healthArmour: number) {
    let health, armour;

    health = healthArmour >> 4;
    if (health === 0xf) {
      health = 100;
    } else {
      health *= 7;
    }

    armour = healthArmour & 0xf;
    if (armour === 0xf) {
      armour = 100;
    } else {
      armour *= 7;
    }
    return { health, armour };
  }

  readWeaponsUpdate() {
    const data: IWeaponsUpdate = {
      targetId: 0,
      targetActorId: 0,
      slotWeaponId: new Array(PR_MAX_WEAPON_SLOTS).fill(0),
      slotWeaponAmmo: new Array(PR_MAX_WEAPON_SLOTS).fill(0),
      slotUpdated: new Array(PR_MAX_WEAPON_SLOTS).fill(false),
    };

    const [targetId, targetActorId] = this.readValue(
      [PacketRpcValueType.UInt16],
      [PacketRpcValueType.UInt16],
    );

    data.targetId = targetId;
    data.targetActorId = targetActorId;

    const bytes = this.getNumberOfBytesUsed().bytes;
    const slots = bytes > 5 ? Math.trunc((bytes - 5) / 4) : 0;

    for (let i = 0; i < slots; i++) {
      const [slotId, weaponId, ammo] = this.readValue(
        [PacketRpcValueType.UInt8],
        [PacketRpcValueType.UInt8],
        [PacketRpcValueType.UInt16],
      );

      if (slotId < PR_MAX_WEAPON_SLOTS) {
        data.slotWeaponId![slotId] = weaponId;
        data.slotWeaponAmmo![slotId] = ammo;
        data.slotUpdated![slotId] = true;
      }
    }

    return data;
  }

  readStatsUpdate() {
    const data: Partial<IStatsUpdate> = {};

    const [money, drunkLevel] = this.readValue(
      [PacketRpcValueType.Int32],
      [PacketRpcValueType.Int32],
    );

    data.money = money;
    data.drunkLevel = drunkLevel;

    return data as IStatsUpdate;
  }

  readRconCommand() {
    const [command] = this.readValue(PacketRpcValueType.String32);
    return { command } as IRconCommand;
  }

  writeWeaponsUpdate(data: IWeaponsUpdate) {
    this.writeValue(
      [PacketRpcValueType.UInt16, data.targetId],
      [PacketRpcValueType.UInt16, data.targetActorId],
    );

    for (let i = 0; i < PR_MAX_WEAPON_SLOTS; i++) {
      if (!data.slotUpdated?.[i]) continue;

      this.writeValue(
        [PacketRpcValueType.UInt8, i],
        [PacketRpcValueType.UInt8, data.slotWeaponId[i]],
        [PacketRpcValueType.UInt16, data.slotWeaponAmmo[i]],
      );
    }
  }

  writeStatsUpdate(data: IStatsUpdate) {
    this.writeValue(
      [PacketRpcValueType.Int32, data.money],
      [PacketRpcValueType.Int32, data.drunkLevel],
    );
  }

  writeRconCommand(data: IRconCommand) {
    this.writeValue([PacketRpcValueType.String32, data.command]);
  }

  sendPacketToPlayerStream(
    players: Player[],
    player: Player,
    priority = PacketRpcPriority.High,
    reliability = PacketRpcReliability.ReliableOrdered,
    orderingChannel = 0,
  ) {
    players.forEach((p) => {
      if (!p.isStreamedIn(player)) return;
      this.sendPacket(p.id, priority, reliability, orderingChannel);
    });
  }

  sendRPCToPlayerStream(
    players: Player[],
    player: Player,
    rpcId: number,
    priority = PacketRpcPriority.High,
    reliability = PacketRpcReliability.ReliableOrdered,
    orderingChannel = 0,
  ) {
    players.forEach((p) => {
      if (!p.isStreamedIn(player)) return;
      this.sendRPC(p.id, rpcId, priority, reliability, orderingChannel);
    });
  }

  sendPacketToVehicleStream(
    players: Player[],
    vehicle: Vehicle,
    excludedPlayer: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID,
    priority = PacketRpcPriority.High,
    reliability = PacketRpcReliability.ReliableOrdered,
    orderingChannel = 0,
  ) {
    players.forEach((p) => {
      if (excludedPlayer !== InvalidEnum.PLAYER_ID) {
        if (p === excludedPlayer || !vehicle.isStreamedIn(p)) return;
      }
      this.sendPacket(p.id, priority, reliability, orderingChannel);
    });
  }

  sendRPCToVehicleStream(
    players: Player[],
    vehicle: Vehicle,
    rpcId: number,
    excludedPlayer: Player | InvalidEnum.PLAYER_ID = InvalidEnum.PLAYER_ID,
    priority = PacketRpcPriority.High,
    reliability = PacketRpcReliability.ReliableOrdered,
    orderingChannel = 0,
  ) {
    players.forEach((p) => {
      if (excludedPlayer !== InvalidEnum.PLAYER_ID) {
        if (p === excludedPlayer || !vehicle.isStreamedIn(p)) return;
      }
      this.sendRPC(p.id, rpcId, priority, reliability, orderingChannel);
    });
  }

  isIncoming() {
    return this instanceof IncomingBitStream;
  }
}

export class IncomingBitStream extends BitStream {}
