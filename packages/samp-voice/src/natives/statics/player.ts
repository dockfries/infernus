import type { Player } from "@infernus/core";
import { SampVoiceLocalStream } from "../local";
import { SV_NULL } from "../../constants";

export class StaticLocalPlayerStream extends SampVoiceLocalStream {
  constructor(distance: number, player: Player, color: number = SV_NULL, name: string = "") {
    const ptr = samp.callNative(
      "SvCreateSLStreamAtPlayer",
      "fiis",
      distance,
      player.id,
      color,
      name,
    );
    super(ptr, "StaticLocalPlayerStream");
  }

  static getInstance(ptr: number) {
    const stream = super.getInstance(ptr);
    return stream instanceof StaticLocalPlayerStream ? stream : undefined;
  }

  static getInstances() {
    return super.getInstances("StaticLocalPlayerStream") as StaticLocalPlayerStream[];
  }
}
