import { SV_NULL } from "../../constants";
import { SampVoicePointStream } from "../local";

export class StaticLocalPointStream extends SampVoicePointStream {
  constructor(
    distance: number,
    posX: number,
    posY: number,
    posZ: number,
    color: number = SV_NULL,
    name: string = "",
  ) {
    const ptr = samp.callNative(
      "SvCreateSLStreamAtPoint",
      "ffffis",
      distance,
      posX,
      posY,
      posZ,
      color,
      name,
    );
    super(ptr, "StaticLocalPointStream");
  }

  static getInstance(ptr: number) {
    const stream = super.getInstance(ptr);
    return stream instanceof StaticLocalPointStream ? stream : undefined;
  }

  static getInstances() {
    return super.getInstances("StaticLocalPointStream") as StaticLocalPointStream[];
  }
}
