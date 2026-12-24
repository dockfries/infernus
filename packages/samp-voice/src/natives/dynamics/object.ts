import { SampVoiceLocalStream } from "../local";
import { SV_NULL } from "../../constants";

export class DynamicLocalObjectStream extends SampVoiceLocalStream {
  constructor(
    distance: number,
    maxPlayers: number,
    objectId: number,
    color: number = SV_NULL,
    name: string = "",
  ) {
    const ptr = samp.callNative(
      "SvCreateDLStreamAtObject",
      "fiiis",
      distance,
      maxPlayers,
      objectId,
      color,
      name,
    );
    super(ptr, "DynamicLocalObjectStream");
  }

  static getInstance(ptr: number) {
    const stream = super.getInstance(ptr);
    return stream instanceof DynamicLocalObjectStream ? stream : undefined;
  }

  static getInstances() {
    return super.getInstances("DynamicLocalObjectStream") as DynamicLocalObjectStream[];
  }
}
