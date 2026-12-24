import { RecordTypesEnum } from "../enums";
import { RecException } from "../exceptions";
import { HeaderDataBlock, OnFootDataBlock, VehicleDataBlock } from "./dataBlock";
import { BinaryReader } from "./reader";
import { BinaryWriter } from "./writer";

function validateRecordShape(value: unknown, defaults: object, path = "record"): void {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RecException(`Invalid ${path}`);
  }
  for (const [key, defaultValue] of Object.entries(defaults)) {
    const current = (value as Record<string, unknown>)[key];
    if (current === undefined) continue;
    if (Array.isArray(defaultValue)) {
      let hasHole = false;
      if (Array.isArray(current)) {
        for (let i = 0; i < current.length; i++) {
          if (!(i in current)) {
            hasHole = true;
            break;
          }
        }
      }
      if (!Array.isArray(current) || current.length !== defaultValue.length || hasHole) {
        throw new RecException(`Invalid ${path}.${key} tuple length`);
      }
    } else if (defaultValue !== null && typeof defaultValue === "object") {
      validateRecordShape(current, defaultValue, `${path}.${key}`);
    }
  }
}

/**
 * @throws {RecException} When the file is not a valid REC format file.
 */
export async function recToJson(filePath: string) {
  const data: any[] = [];

  const reader = await BinaryReader.fromFile(filePath);

  const hdb = reader.read(new HeaderDataBlock());
  data.push(hdb);

  let corrupt = false;

  switch (hdb.type) {
    case RecordTypesEnum.NONE:
      if (reader.getSize() !== 8) {
        throw new RecException("File data format error");
      }
      return data;

    case RecordTypesEnum.ONFOOT: {
      if ((reader.getSize() - 8) % 72 !== 0) {
        corrupt = true;
      }
      break;
    }

    case RecordTypesEnum.DRIVER: {
      if ((reader.getSize() - 8) % 67 !== 0) {
        corrupt = true;
      }
      break;
    }

    default:
      corrupt = true;
      break;
  }

  if (corrupt) {
    throw new RecException("File data format error");
  }

  let hydra = true;

  while (reader.hasMoreData()) {
    if (hdb.type === RecordTypesEnum.ONFOOT) {
      data.push(reader.read(new OnFootDataBlock()));
    } else {
      const vdb = reader.read(new VehicleDataBlock());
      if (
        vdb.hydraThrustAngleTrainSpeed.hydraThrustAngle[0] > 5000 ||
        vdb.hydraThrustAngleTrainSpeed.hydraThrustAngle[1] > 5000
      ) {
        hydra = false;
      }
      data.push(vdb);
    }
  }

  if (hdb.type === RecordTypesEnum.DRIVER) {
    hdb.hydra = hydra;
  }

  return data;
}

/**
 * @throws {RecException} When `data` does not start with a valid REC header.
 */
async function jsonToRecUnchecked(filePath: string, data: any[]) {
  const header = data[0];

  if (
    !header ||
    typeof header !== "object" ||
    Array.isArray(header) ||
    !Number.isInteger(header.version) ||
    header.version <= 0 ||
    header.version > 0xffffffff ||
    ![RecordTypesEnum.NONE, RecordTypesEnum.ONFOOT, RecordTypesEnum.DRIVER].includes(header.type)
  ) {
    throw new RecException("File data format error");
  }

  const writer = new BinaryWriter();

  const hdb = new HeaderDataBlock();

  hdb.version = header.version;
  hdb.type = header.type;
  hdb.hydra = header.hydra ?? true;

  writer.write(hdb);

  if (hdb.type === RecordTypesEnum.NONE) {
    if (data.length > 1) {
      throw new RecException("File data format error");
    }
    return writer.writeFile(filePath);
  }

  for (let i = 1; i < data.length; i++) {
    if (hdb.type === RecordTypesEnum.ONFOOT) {
      const odb: any = new OnFootDataBlock();
      validateRecordShape(data[i], odb);
      Object.keys(odb).forEach((key) => {
        if (typeof data[i][key] !== "undefined") {
          odb[key] = data[i][key];
        }
      });
      writer.write(odb);
    } else {
      const vdb: any = new VehicleDataBlock();
      validateRecordShape(data[i], vdb);
      Object.keys(vdb).forEach((key) => {
        if (typeof data[i][key] !== "undefined") {
          vdb[key] = data[i][key];
        }
      });
      if (!hdb.hydra) {
        vdb.hydraThrustAngleTrainSpeed = {
          ...vdb.hydraThrustAngleTrainSpeed,
          hydraThrustAngle: undefined,
        };
      }
      writer.write(vdb);
    }
  }

  await writer.writeFile(filePath);
}

/**
 * @throws {RecException} When `data` does not start with a valid REC header or a record is malformed.
 */
export async function jsonToRec(filePath: string, data: any[]): Promise<void> {
  if (!Array.isArray(data) || data.length === 0) {
    throw new RecException("File data format error");
  }
  try {
    await jsonToRecUnchecked(filePath, data);
  } catch (error) {
    if (error instanceof RecException) throw error;
    throw new RecException(error instanceof Error ? error.message : String(error));
  }
}
