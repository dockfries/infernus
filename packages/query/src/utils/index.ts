import { REQUEST_HEADER_LEN } from "../constants";
import { RequestPacket } from "../enums";
import { QueryException } from "../exceptions";
import { Client, ClientDetail, Options, ServerInfo, ServerRule } from "../interfaces";
import { detectAndDecode } from "./helper";

function isValidIPv4(ip: string): boolean {
  const ipv4Regex = /^(?:(\d{1,3})\.){3}(\d{1,3})$/;
  if (!ipv4Regex.test(ip)) return false;

  return ip.split(".").every((part) => {
    const num = Number(part);
    return num >= 0 && num <= 255 && String(num) === part;
  });
}

/**
 * @throws {QueryException} When `options.address` is not a valid IPv4 address.
 */
export function makePacket<T extends RequestPacket>(options: Options<T>): Buffer {
  if (!isValidIPv4(options.address)) {
    throw new QueryException("Invalid ip address");
  }

  const packet = Buffer.alloc(REQUEST_HEADER_LEN);

  packet.write("SAMP", 0);

  const ipBytes = options.address.split(".").map(Number);

  packet.writeUInt8(ipBytes[0], 4);
  packet.writeUInt8(ipBytes[1], 5);
  packet.writeUInt8(ipBytes[2], 6);
  packet.writeUInt8(ipBytes[3], 7);

  packet.writeUint16LE(options.port ?? 7777, 8);

  packet.writeUInt8(options.opcode ?? RequestPacket.INFORMATION, 10);
  return packet;
}

export async function parseResponse(
  response: Buffer,
  requestType: RequestPacket = RequestPacket.INFORMATION,
  rtt: number,
) {
  if (
    response.length < REQUEST_HEADER_LEN ||
    response.subarray(0, 4).toString("ascii") !== "SAMP" ||
    response[10] !== requestType
  ) {
    throw new QueryException("Invalid response header");
  }

  let reader = REQUEST_HEADER_LEN;
  const requireBytes = (count: number) => {
    if (!Number.isInteger(count) || count < 0 || reader + count > response.length) {
      throw new QueryException("Malformed response");
    }
  };
  const readU8 = () => {
    requireBytes(1);
    const value = response.readUInt8(reader);
    reader += 1;
    return value;
  };
  const readU16 = () => {
    requireBytes(2);
    const value = response.readUInt16LE(reader);
    reader += 2;
    return value;
  };
  const readU32 = () => {
    requireBytes(4);
    const value = response.readUInt32LE(reader);
    reader += 4;
    return value;
  };
  const readI32 = () => {
    requireBytes(4);
    const value = response.readInt32LE(reader);
    reader += 4;
    return value;
  };
  const readBytes = (length: number) => {
    requireBytes(length);
    const value = response.subarray(reader, reader + length);
    reader += length;
    return value;
  };

  switch (requestType) {
    case RequestPacket.INFORMATION: {
      const info: ServerInfo = {
        isPassword: false,
        hostname: "",
        hostnameBuffer: Buffer.alloc(0),
        gameMode: "",
        gameModeBuffer: Buffer.alloc(0),
        language: "",
        languageBuffer: Buffer.alloc(0),
        maxPlayers: 0,
        playerCount: 0,
        rtt,
      };

      info.isPassword = !!readU8();
      info.playerCount = readU16();
      info.maxPlayers = readU16();

      const hostnameLen = readU32();
      info.hostnameBuffer = readBytes(hostnameLen);
      info.hostname = (await detectAndDecode(info.hostnameBuffer))[0];

      const gameModeLen = readU32();
      info.gameModeBuffer = readBytes(gameModeLen);
      info.gameMode = (await detectAndDecode(info.gameModeBuffer))[0];

      const languageLen = readU32();
      info.languageBuffer = readBytes(languageLen);
      info.language = (await detectAndDecode(info.languageBuffer))[0];
      return info;
    }
    case RequestPacket.RULES: {
      const ruleCount = readU16();

      const rules: ServerRule[] = [];

      for (let i = 0; i < ruleCount; i++) {
        const ruleNameLen = readU8();
        const ruleNameBuffer = readBytes(ruleNameLen);
        const ruleName = (await detectAndDecode(ruleNameBuffer))[0];

        const ruleValueLen = readU8();
        const ruleValueBuffer = readBytes(ruleValueLen);
        const ruleValue = (await detectAndDecode(ruleValueBuffer))[0];

        rules.push({ ruleName, ruleNameBuffer, ruleValue, ruleValueBuffer });
      }
      return rules;
    }
    case RequestPacket.CLIENT_LIST: {
      const playerCount = readU16();

      const players: Client[] = [];

      for (let i = 0; i < playerCount; i++) {
        const nickLen = readU8();
        const playerNickBuffer = readBytes(nickLen);
        const playerNick = (await detectAndDecode(playerNickBuffer))[0];

        const score = readI32();

        players.push({ playerNick, playerNickBuffer, score });
      }
      return players;
    }
    case RequestPacket.DETAILED: {
      const playerCount = readU16();

      const players: ClientDetail[] = [];

      for (let i = 0; i < playerCount; i++) {
        const playerId = readU8();
        const nickLen = readU8();
        const playerNickBuffer = readBytes(nickLen);
        const playerNick = (await detectAndDecode(playerNickBuffer))[0];

        const score = readI32();
        const ping = readU32();

        players.push({ playerId, playerNick, playerNickBuffer, score, ping });
      }
      return players;
    }
  }
}
