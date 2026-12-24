import { SV_NULL } from "../../constants";
import { SampVoicePointStream } from "../local";

export class DynamicLocalPointStream extends SampVoicePointStream {
  constructor(
    distance: number,
    maxPlayers: number,
    posX: number,
    posY: number,
    posZ: number,
    color: number = SV_NULL,
    name: string = "",
  ) {
    const ptr = samp.callNative(
      "SvCreateDLStreamAtPoint",
      "fifffis",
      distance,
      maxPlayers,
      posX,
      posY,
      posZ,
      color,
      name,
    );
    super(ptr, "DynamicLocalPointStream");
  }

  static getInstance(ptr: number) {
    const stream = super.getInstance(ptr);
    return stream instanceof DynamicLocalPointStream ? stream : undefined;
  }

  static getInstances() {
    return super.getInstances("DynamicLocalPointStream") as DynamicLocalPointStream[];
  }
}
