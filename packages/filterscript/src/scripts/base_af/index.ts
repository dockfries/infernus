// Combined version of the original base.pwn and baseaf.pwn.
// Use BaseAF instead of loading Base and AntiFlood separately.

import type { IFilterScript } from "@infernus/core";
import { AntiFlood } from "../anti_flood";
import { Base } from "../base";

export const BaseAF: IFilterScript = {
  name: "baseaf",
  load() {
    const baseOffs = Base.load() as Array<() => void>;
    const antiFloodOffs = AntiFlood.load() as Array<() => void>;
    return [...baseOffs, ...antiFloodOffs];
  },
  unload() {
    Base.unload();
    AntiFlood.unload();
  },
};
