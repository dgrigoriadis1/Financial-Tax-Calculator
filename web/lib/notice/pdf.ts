/**
 * Reads the words out of a PDF in the browser, with no package and no upload (idea 41: the notice of
 * assessment a person downloads from CRA My Account). It is a small reader for text PDFs, not a full
 * PDF engine:
 *
 * - every `stream ... endstream` is read; FlateDecode streams are inflated with the browser's own
 *   `DecompressionStream`, and object streams (`/Type /ObjStm`) are opened so fonts inside them count;
 * - each font's `/ToUnicode` map turns its character codes back into letters (subset fonts, two-byte
 *   codes), and fonts without one are read as plain one-byte text;
 * - text-showing operators (`Tj`, `TJ`, `'`, `"`) give the words; moves to a new line (`Td`, `TD`,
 *   `T*`, `Tm`, `ET`) give line breaks, so labels and amounts stay on the lines the notice prints.
 *
 * An encrypted PDF, a scanned picture or an unusual layout gives little or no text: the page then asks
 * the person to paste the notice's text instead (`readable` false). Nothing here keeps the file.
 */

export interface PdfText {
  text: string;
  /** False when the file isn't a PDF, is encrypted, or gave no words. */
  readable: boolean;
  encrypted: boolean;
}

/** One-byte-per-character view of the file, so regular expressions can find PDF keywords. */
function latin1(bytes: Uint8Array): string {
  let out = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) out += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return out;
}

/** Most one stream may inflate to: well above any real notice, low enough to keep the tab responsive. */
export const MAX_INFLATED_BYTES = 8 * 1024 * 1024;

export async function inflate(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  for (const format of ["deflate", "deflate-raw"] as const) {
    try {
      const reader = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream(format)).getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        // A notice is a few pages; a stream that inflates past this is not one (or is a zip bomb).
        if (size > MAX_INFLATED_BYTES) {
          await reader.cancel();
          return null;
        }
        parts.push(value);
      }
      const out = new Uint8Array(size);
      let at = 0;
      for (const p of parts) {
        out.set(p, at);
        at += p.byteLength;
      }
      return out;
    } catch {
      // Try the next format; a stream with a broken end still fails here.
    }
  }
  return null;
}

interface PdfObject {
  dict: string;
  /** Decoded stream text (one char per byte), when the object has a stream this reader can open. */
  stream: string | null;
}

/** ASCII85 (`<~ ... ~>`) to bytes, one char per byte. */
export function ascii85(src: string): string {
  const body = src.replace(/^\s*<~/, "").replace(/~>[\s\S]*$/, "").replace(/\s+/g, "");
  let out = "";
  let group: number[] = [];
  const flush = (n: number) => {
    while (group.length < 5) group.push(84);
    let v = 0;
    for (const d of group) v = v * 85 + d;
    const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
    out += String.fromCharCode(...bytes.slice(0, n));
    group = [];
  };
  for (const c of body) {
    if (c === "z" && group.length === 0) {
      out += "\0\0\0\0";
      continue;
    }
    const d = c.charCodeAt(0) - 33;
    if (d < 0 || d > 84) continue;
    group.push(d);
    if (group.length === 5) flush(4);
  }
  if (group.length > 1) flush(group.length - 1);
  return out;
}

/** Decodes a stream through its filters, in order. Images and unknown filters give null. */
async function readStream(raw: string, dict: string): Promise<string | null> {
  const filterMatch = dict.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/);
  const filters = filterMatch ? [...filterMatch[1].matchAll(/\/(\w+)/g)].map((m) => m[1]) : [];
  let data = raw;
  for (const f of filters) {
    if (f === "ASCII85Decode" || f === "A85") data = ascii85(data);
    else if (f === "ASCIIHexDecode" || f === "AHx") {
      const hex = data.replace(/>[\s\S]*$/, "").replace(/\s+/g, "");
      let out = "";
      for (let i = 0; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2).padEnd(2, "0"), 16));
      data = out;
    } else if (f === "FlateDecode" || f === "Fl") {
      const out = await inflate(Uint8Array.from(data, (c) => c.charCodeAt(0)));
      if (!out) return null;
      data = latin1(out);
    } else return null;
  }
  return data;
}

const OBJ = /(\d+)\s+(\d+)\s+obj\b/g;

/** The number an object holds, for a stream length given by reference. */
function lengthOf(file: string, id: number): number | null {
  const m = file.match(new RegExp(`(?:^|\\s)${id}\\s+0\\s+obj\\s*(\\d+)\\s*endobj`));
  return m ? Number(m[1]) : null;
}

async function readObjects(file: string): Promise<Map<number, PdfObject>> {
  const objects = new Map<number, PdfObject>();
  for (const m of file.matchAll(OBJ)) {
    const id = Number(m[1]);
    const start = (m.index ?? 0) + m[0].length;
    const end = file.indexOf("endobj", start);
    const body = file.slice(start, end < 0 ? undefined : end);
    const s = body.search(/stream\r?\n/);
    if (s < 0) {
      objects.set(id, { dict: body, stream: null });
      continue;
    }
    const dict = body.slice(0, s);
    const dataStart = s + body.slice(s).match(/stream\r?\n/)![0].length;
    // The length is a number, or a reference to an object holding one (`/Length 3 0 R`).
    const direct = dict.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/);
    const ref = dict.match(/\/Length\s+(\d+)\s+\d+\s+R/);
    const length = direct ? Number(direct[1]) : ref ? lengthOf(file, Number(ref[1])) : null;
    let dataEnd = body.lastIndexOf("endstream");
    // Without a length, drop the line break before "endstream": the inflater refuses trailing bytes.
    if (dataEnd > 0 && body[dataEnd - 1] === "\n") dataEnd -= body[dataEnd - 2] === "\r" ? 2 : 1;
    else if (dataEnd > 0 && body[dataEnd - 1] === "\r") dataEnd -= 1;
    if (length !== null && dataStart + length <= body.length) dataEnd = dataStart + length;
    const stream = await readStream(body.slice(dataStart, dataEnd < dataStart ? undefined : dataEnd), dict);
    objects.set(id, { dict, stream });
  }
  // Objects packed inside object streams.
  for (const obj of [...objects.values()]) {
    if (!obj.stream || !/\/Type\s*\/ObjStm/.test(obj.dict)) continue;
    const first = Number(obj.dict.match(/\/First\s+(\d+)/)?.[1] ?? NaN);
    const n = Number(obj.dict.match(/\/N\s+(\d+)/)?.[1] ?? NaN);
    if (!Number.isFinite(first) || !Number.isFinite(n)) continue;
    const nums = obj.stream.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n && 2 * i + 1 < nums.length; i++) {
      const id = nums[2 * i];
      const from = first + nums[2 * i + 1];
      const to = 2 * i + 3 < nums.length ? first + nums[2 * i + 3] : obj.stream.length;
      if (!objects.has(id)) objects.set(id, { dict: obj.stream.slice(from, to), stream: null });
    }
  }
  return objects;
}

interface CMap {
  map: Map<number, string>;
  bytes: 1 | 2;
}

const hexToString = (hex: string) => {
  let out = "";
  for (let i = 0; i < hex.length; i += 4) {
    const code = parseInt(hex.slice(i, i + 4).padEnd(4, "0"), 16);
    if (Number.isFinite(code)) out += String.fromCharCode(code);
  }
  return out;
};

/** Reads a ToUnicode CMap: bfchar and bfrange entries, and whether codes are one or two bytes. */
export function parseCMap(text: string): CMap {
  const map = new Map<number, string>();
  const range = text.match(/begincodespacerange\s*<([0-9a-fA-F]+)>/);
  const bytes: 1 | 2 = range && range[1].length <= 2 ? 1 : 2;
  for (const block of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) map.set(parseInt(m[1], 16), hexToString(m[2]));
  }
  for (const block of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)) {
      const lo = parseInt(m[1], 16);
      const hi = Math.min(parseInt(m[2], 16), lo + 0xffff);
      if (m[3].startsWith("[")) {
        const list = [...m[3].matchAll(/<([0-9a-fA-F]*)>/g)].map((x) => hexToString(x[1]));
        for (let c = lo; c <= hi && c - lo < list.length; c++) map.set(c, list[c - lo]);
      } else {
        const base = m[3].slice(1, -1);
        const start = parseInt(base.slice(-4), 16);
        const prefix = hexToString(base.slice(0, -4));
        for (let c = lo; c <= hi; c++) map.set(c, prefix + String.fromCharCode(start + (c - lo)));
      }
    }
  }
  return { map, bytes };
}

/** Font resource name (F1) to its ToUnicode map, from every /Font dictionary in the file. */
function fontMaps(objects: Map<number, PdfObject>): Map<string, CMap> {
  const byFontObject = new Map<number, CMap>();
  for (const [id, obj] of objects) {
    const ref = obj.dict.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
    const cmap = ref ? objects.get(Number(ref[1]))?.stream : null;
    if (cmap) byFontObject.set(id, parseCMap(cmap));
  }
  const byName = new Map<string, CMap>();
  const dictOf = (text: string) => {
    const at = text.indexOf("<<");
    if (at < 0) return "";
    let depth = 0;
    for (let i = at; i < text.length - 1; i++) {
      if (text[i] === "<" && text[i + 1] === "<") (depth++, i++);
      else if (text[i] === ">" && text[i + 1] === ">") {
        depth--;
        i++;
        if (depth === 0) return text.slice(at, i + 1);
      }
    }
    return "";
  };
  for (const obj of objects.values()) {
    for (const m of obj.dict.matchAll(/\/Font\s*(?:(\d+)\s+\d+\s+R|(?=<<))/g)) {
      const fontDict = m[1] ? dictOf(objects.get(Number(m[1]))?.dict ?? "") : dictOf(obj.dict.slice(m.index! + m[0].length));
      for (const f of fontDict.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) {
        const cmap = byFontObject.get(Number(f[2]));
        if (cmap) byName.set(f[1], cmap);
      }
    }
  }
  return byName;
}

/** Bytes of a PDF literal string `( ... )`, with its escapes. Returns the string and where it ended. */
function literal(src: string, at: number): [string, number] {
  let depth = 1;
  let out = "";
  let i = at + 1;
  for (; i < src.length && depth > 0; i++) {
    const c = src[i];
    if (c === "\\") {
      const n = src[++i];
      if (n === "n") out += "\n";
      else if (n === "r") out += "\r";
      else if (n === "t") out += "\t";
      else if (n === "b") out += "\b";
      else if (n === "f") out += "\f";
      else if (/[0-7]/.test(n)) {
        const oct = src.slice(i, i + 3).match(/^[0-7]{1,3}/)![0];
        out += String.fromCharCode(parseInt(oct, 8) & 0xff);
        i += oct.length - 1;
      } else if (n === "\r" || n === "\n") {
        if (n === "\r" && src[i + 1] === "\n") i++;
      } else out += n;
    } else if (c === "(") (depth++, (out += c));
    else if (c === ")") {
      depth--;
      if (depth > 0) out += c;
    } else out += c;
  }
  return [out, i];
}

function decode(bytes: string, cmap: CMap | undefined): string {
  if (!cmap) return bytes;
  let out = "";
  if (cmap.bytes === 2) {
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      const code = (bytes.charCodeAt(i) << 8) | bytes.charCodeAt(i + 1);
      out += cmap.map.get(code) ?? "";
    }
  } else {
    for (let i = 0; i < bytes.length; i++) out += cmap.map.get(bytes.charCodeAt(i)) ?? bytes[i];
  }
  return out;
}

/**
 * The text a content stream shows. It follows the text's height: text drawn at the height of the last
 * words shown joins them on the same line (a label, then its amount right-aligned in another text
 * block), and text drawn lower starts a new line. Where the height can't be known, a move to the next
 * line still gives a line break.
 */
export function contentText(src: string, fonts: Map<string, CMap>): string {
  let out = "";
  let font: CMap | undefined;
  let curY: number | null = null;
  let lastShownY: number | null = null;
  let leading: number | null = null;
  let moved = false;
  let justBegan = false;
  let pending: "" | " " | "\n" = "";
  const stack: (string | number)[] = [];

  const show = (s: unknown) => {
    if (typeof s !== "string" || !s) return;
    let sep: "" | " " | "\n" = pending;
    if (curY !== null && lastShownY !== null) sep = Math.abs(curY - lastShownY) <= 0.5 ? (moved ? " " : "") : "\n";
    if (out && sep === "\n" && !out.endsWith("\n")) out += "\n";
    else if (out && sep === " " && !/\s$/.test(out) && !/^\s/.test(s)) out += " ";
    out += s;
    lastShownY = curY;
    moved = false;
    pending = "";
  };
  const nextLine = () => {
    curY = curY !== null && leading !== null ? curY - leading : null;
    moved = true;
    pending = "\n";
  };

  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
    } else if (c === "%") {
      while (i < src.length && src[i] !== "\n" && src[i] !== "\r") i++;
    } else if (c === "(") {
      const [s, end] = literal(src, i);
      stack.push(decode(s, font));
      i = end;
    } else if (c === "<" && src[i + 1] !== "<") {
      const end = src.indexOf(">", i);
      const hex = src.slice(i + 1, end < 0 ? undefined : end).replace(/\s+/g, "");
      let bytes = "";
      for (let k = 0; k < hex.length; k += 2) bytes += String.fromCharCode(parseInt(hex.slice(k, k + 2).padEnd(2, "0"), 16));
      stack.push(decode(bytes, font));
      i = end < 0 ? src.length : end + 1;
    } else if (c === "[") {
      stack.push("[");
      i++;
    } else if (c === "]") {
      // Gather the array: strings and kerning numbers. A big gap (more than 0.2 em) reads as a space.
      const parts: (string | number)[] = [];
      while (stack.length && stack[stack.length - 1] !== "[") parts.unshift(stack.pop()!);
      stack.pop();
      stack.push(parts.map((p) => (typeof p === "number" ? (p < -200 ? " " : "") : p)).join(""));
      i++;
    } else if (c === "/") {
      const m = src.slice(i).match(/^\/[^\s/<>[\]()%{}]*/)!;
      stack.push(m[0]);
      i += m[0].length;
    } else if (/[-+.\d]/.test(c)) {
      const m = src.slice(i).match(/^[-+]?(\d+\.?\d*|\.\d+)/);
      if (!m) {
        i++;
        continue;
      }
      stack.push(Number(m[0]));
      i += m[0].length;
    } else if (c === "<" || c === ">" || c === "{" || c === "}") {
      i += src[i + 1] === c ? 2 : 1;
    } else {
      const m = src.slice(i).match(/^[A-Za-z'"*]+/);
      const op = m ? m[0] : c;
      i += op.length;
      const num = (k: number) => {
        const v = stack[stack.length - k];
        return typeof v === "number" ? v : 0;
      };
      switch (op) {
        case "Tf": {
          const name = stack[stack.length - 2];
          font = typeof name === "string" ? fonts.get(name.slice(1)) : undefined;
          break;
        }
        case "Tj":
        case "TJ":
          show(stack[stack.length - 1]);
          break;
        case "'":
        case '"':
          nextLine();
          show(stack[stack.length - 1]);
          break;
        case "TL":
          leading = num(1);
          break;
        case "Td":
        case "TD": {
          const tx = num(2);
          const ty = num(1);
          if (op === "TD") leading = -ty;
          // Right after BT the text matrix is the identity, so the first move gives the height itself.
          if (justBegan) curY = ty;
          else if (curY !== null) curY += ty;
          if (curY === null) pending = Math.abs(ty) > 0.01 ? "\n" : tx !== 0 ? " " : pending;
          moved = true;
          justBegan = false;
          break;
        }
        case "T*":
          nextLine();
          break;
        case "Tm":
          curY = num(1);
          moved = true;
          justBegan = false;
          break;
        case "BT":
          justBegan = true;
          break;
      }
      stack.length = 0;
    }
  }
  return out;
}

/** The text of a PDF file, read in this browser. */
export async function pdfText(bytes: Uint8Array): Promise<PdfText> {
  const file = latin1(bytes);
  if (!file.startsWith("%PDF")) return { text: "", readable: false, encrypted: false };
  if (/\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(file)) return { text: "", readable: false, encrypted: true };
  const objects = await readObjects(file);
  const fonts = fontMaps(objects);
  const pages: string[] = [];
  for (const obj of objects.values()) {
    if (!obj.stream || /begincmap/.test(obj.stream) || !/\bBT\b/.test(obj.stream)) continue;
    pages.push(contentText(obj.stream, fonts));
  }
  const text = pages.join("\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text, readable: /[A-Za-z]{3,}/.test(text) && /\d/.test(text), encrypted: false };
}
