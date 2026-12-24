import { chardet } from "jschardet";
import iconv from "iconv-lite";

export async function detectAndDecode(buffer: Buffer) {
  const ret = chardet.detect(buffer);
  let guessCharset = ret && ret.encoding ? ret.encoding.toLowerCase() : "utf-8";
  if (!iconv.encodingExists(guessCharset)) guessCharset = "utf-8";
  try {
    const decodedString = iconv.decode(buffer, guessCharset);
    return [decodedString, guessCharset];
  } catch {
    return [iconv.decode(buffer, "utf-8"), "utf-8"];
  }
}
