import { SampVoiceLocalStream } from "../local";
import { SV_NULL } from "../../constants";

export class StaticLocalObjectStream extends SampVoiceLocalStream {
  constructor(distance: number, objectId: number, color: number = SV_NULL, name: string = "") {
    const ptr = samp.callNative(
      "SvCreateSLStreamAtObject",
      "fiis",
      distance,
      objectId,
      color,
      name,
    );
    super(ptr, "StaticLocalObjectStream");
  }

  static getInstance(ptr: number) {
    const stream = super.getInstance(ptr);
    return stream instanceof StaticLocalObjectStream ? stream : undefined;
  }

  static getInstances() {
    return super.getInstances("StaticLocalObjectStream") as StaticLocalObjectStream[];
  }
}
