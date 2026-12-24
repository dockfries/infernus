export enum MapAndreasMode {
  None = 0,
  Minimal = 1,
  /** @deprecated Treated as Minimal. */
  Medium = 2,
  Full = 3,
  /** @deprecated Treated as Full. */
  NoBuffer = 4,
}

export enum MapAndreasError {
  Success = 0,
  InvalidArea = 4,
}
