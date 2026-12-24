import type { FCNPC } from "../natives";

export const FCNPCInstances = new Map<number, FCNPC>();

let pendingFCNPC: FCNPC | null = null;

export function getPendingFCNPC() {
  return pendingFCNPC;
}

export function setPendingFCNPC(npc: FCNPC | null) {
  pendingFCNPC = npc;
}

export function bindPendingFCNPC(npcId: number) {
  if (!pendingFCNPC) return undefined;
  pendingFCNPC.id = npcId;
  FCNPCInstances.set(npcId, pendingFCNPC);
  return pendingFCNPC;
}
