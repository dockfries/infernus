export enum RussifierType {
  Disabled = -1,
  SanLtd = 0,
  OneC,
  Rush,
  Unknown1,
  Unknown2,
  Unknown3,
  MG,
  Community,
  Ukrainian,
  Hungarian,
}

// eslint-disable-next-line typescript/no-namespace -- preserve alias without a reverse-map entry
export namespace RussifierType {
  export const Ukraine = RussifierType.Ukrainian;
}

export enum ConverterTypes {
  SanLtd,
  OneC,
  Rush,
  Unknown1,
  Unknown2,
  Unknown3,
  MG,
  Community,
  Ukrainian,
  Hungarian,
}
