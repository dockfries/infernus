import dgram from "dgram";
import { Options } from "./interfaces";
import { makePacket, parseResponse } from "./utils";
import { RequestPacket } from "./enums";
import { ResponseTypeMap } from "./types";
import { REQUEST_HEADER_LEN } from "./constants";

export * from "./enums";
export * from "./interfaces";
export * from "./types";
export * from "./exceptions";

/**
 * @throws {QueryException} When `options.address` is not a valid IPv4 address.
 */
export function sendQuery<T extends RequestPacket>(options: Options<T>) {
  return new Promise<ResponseTypeMap[T] | null>((resolve, reject) => {
    const port = options.port ?? 7777;
    const opcode = options.opcode ?? RequestPacket.INFORMATION;
    const packet = makePacket({ ...options, port });
    const client = dgram.createSocket("udp4");
    const sendTime = Date.now();
    let receiveTime = 0;
    let responseBuffer: Buffer | null = null;
    let interval: NodeJS.Timeout | null = null;
    let settled = false;

    function clearReqTimer() {
      if (interval) {
        clearTimeout(interval);
        interval = null;
      }
    }

    function fail(err: Error) {
      if (settled) return;
      settled = true;
      clearReqTimer();
      try {
        client.close();
      } catch {
        // The socket may already be closed by an earlier callback.
      }
      reject(err);
    }

    client.once("error", fail);

    client.on("message", (msg, rinfo) => {
      if (settled || rinfo.address !== options.address || rinfo.port !== port) return;
      if (
        msg.length < REQUEST_HEADER_LEN ||
        msg.subarray(0, 4).toString("ascii") !== "SAMP" ||
        msg[10] !== opcode
      ) {
        return;
      }
      receiveTime = Date.now();
      responseBuffer = msg;
      client.close();
    });

    client.once("close", () => {
      clearReqTimer();
      if (settled) return;
      settled = true;

      if (!responseBuffer) {
        return resolve(null);
      }

      parseResponse(responseBuffer, opcode, receiveTime - sendTime)
        .then((result) => {
          resolve(result as ResponseTypeMap[T]);
        })
        .catch(reject);
    });

    try {
      client.send(packet, 0, packet.length, port, options.address, (err) => {
        if (settled) return;
        if (err) return fail(err);
        interval = setTimeout(() => {
          if (!settled) client.close();
        }, options.timeout ?? 1000);
      });
    } catch (err) {
      fail(err as Error);
    }
  });
}
