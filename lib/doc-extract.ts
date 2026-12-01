// AUD-277 — real document extraction for Knowledge Hub files.
//
// Uploaded files feed the Hub drafts and the refine chat, so a file
// that "attaches" must actually be READ wherever this stack can read
// it — and say so plainly where it can't:
//   .txt/.md/.csv  — UTF-8 text (also read client-side, as before).
//   .pdf           — via the platform AI (Gemini reads PDFs natively;
//                    the test double reads uncompressed text streams).
//                    If AI isn't configured on the deployment, a PDF
//                    cannot be read here and the caller says so.
//   .pptx/.docx    — Office Open XML: a zip of XML parts. Slide text
//                    lives in <a:t> runs (ppt/slides/slideN.xml), Word
//                    text in <w:t> runs (word/document.xml). A minimal
//                    central-directory zip reader (below) pulls them
//                    out with no new dependency.
//   .ppt/.doc      — legacy binary OLE formats: genuinely unreadable
//                    in this stack. Listed by name, UI says so.
// Extracted text is capped at 40 KB and cached on the file record.

import { inflateRawSync } from "node:zlib";
import { buildPlatformAi } from "./ai-vertex";

export const EXTRACTED_TEXT_CAP = 40_000;

export interface ExtractResult {
  readable: boolean;
  text?: string; // present when readable
  via?: string; // how it was read: "text" | "pdf-ai" | "pptx" | "docx"
}

// ---------------------------------------------------------------------------
// Minimal zip reader (central directory based — robust against data
// descriptors in local headers).
// ---------------------------------------------------------------------------

interface ZipEntry {
  name: string;
  method: number;
  compSize: number;
  localOffset: number;
}

function readZipEntries(buf: Buffer): ZipEntry[] | null {
  // End of central directory: scan the tail for its signature.
  const tailStart = Math.max(0, buf.length - 65_557);
  let eocd = -1;
  for (let i = buf.length - 22; i >= tailStart; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (off + 46 > buf.length || buf.readUInt32LE(off) !== 0x02014b50) break;
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOffset = buf.readUInt32LE(off + 42);
    const name = buf.toString("utf8", off + 46, off + 46 + nameLen);
    entries.push({ name, method, compSize, localOffset });
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function zipEntryData(buf: Buffer, entry: ZipEntry): Buffer | null {
  const off = entry.localOffset;
  if (off + 30 > buf.length || buf.readUInt32LE(off) !== 0x04034b50) return null;
  const nameLen = buf.readUInt16LE(off + 26);
  const extraLen = buf.readUInt16LE(off + 28);
  const start = off + 30 + nameLen + extraLen;
  const comp = buf.subarray(start, start + entry.compSize);
  try {
    if (entry.method === 0) return Buffer.from(comp);
    if (entry.method === 8) return inflateRawSync(comp);
  } catch { return null; }
  return null;
}

function xmlTextRuns(xml: string, tag: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    out.push(
      m[1]
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&"),
    );
  }
  return out;
}

function extractOoxml(buf: Buffer, kind: "pptx" | "docx"): string | null {
  const entries = readZipEntries(buf);
  if (!entries) return null;
  const parts: string[] = [];
  if (kind === "pptx") {
    const slides = entries
      .filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const slide of slides) {
      const data = zipEntryData(buf, slide);
      if (!data) continue;
      const runs = xmlTextRuns(data.toString("utf8"), "a:t");
      if (runs.length) parts.push(runs.join(" "));
    }
  } else {
    const doc = entries.find((e) => e.name === "word/document.xml");
    if (doc) {
      const data = zipEntryData(buf, doc);
      if (data) {
        const runs = xmlTextRuns(data.toString("utf8"), "w:t");
        if (runs.length) parts.push(runs.join(" "));
      }
    }
  }
  const text = parts.join("\n").trim();
  return text ? text : null;
}

// ---------------------------------------------------------------------------
// Entry point. `bytes` is the uploaded file; the result is honest:
// readable=false means this stack could not read the file, and the
// UI must say exactly that for that file.
// ---------------------------------------------------------------------------

export async function extractFileText(fileName: string, bytes: Buffer): Promise<ExtractResult> {
  const lower = fileName.toLowerCase();
  const cap = (text: string) => text.slice(0, EXTRACTED_TEXT_CAP);

  if (/\.(txt|md|csv)$/.test(lower)) {
    const text = bytes.toString("utf8").trim();
    return text ? { readable: true, text: cap(text), via: "text" } : { readable: false };
  }
  if (lower.endsWith(".pdf")) {
    const ai = buildPlatformAi();
    if (!ai.available()) return { readable: false };
    const out = await ai.extractPdfText(bytes);
    if (out.kind !== "hit" || !out.text.trim()) return { readable: false };
    return { readable: true, text: cap(out.text.trim()), via: "pdf-ai" };
  }
  if (lower.endsWith(".pptx") || lower.endsWith(".docx")) {
    const kind = lower.endsWith(".pptx") ? "pptx" : "docx";
    const text = extractOoxml(bytes, kind);
    return text ? { readable: true, text: cap(text), via: kind } : { readable: false };
  }
  // .ppt/.doc and anything else: not readable in this stack.
  return { readable: false };
}
