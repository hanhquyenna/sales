import { NextResponse } from "next/server";
import { getSettingsContext } from "@/lib/settings";
import { extractFileText } from "@/lib/doc-extract";

// AUD-277 — read an uploaded context file server-side, where the
// client can't: PDFs (via the platform AI) and Office decks/docs
// (PPTX/DOCX XML text runs). POST { name, dataBase64 } ->
// { name, readable, content?, via? }. The client caches `content` on
// the file record (Workspace.aiFiles) so drafts and the refine chat
// use it without re-uploading. readable=false is an honest answer:
// the UI lists that file by name and says it couldn't be read.
export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.slice(0, 200) : "";
  const dataBase64 = typeof body.dataBase64 === "string" ? body.dataBase64 : "";
  if (!name || !dataBase64) {
    return NextResponse.json({ error: "A file name and its contents are required." }, { status: 400 });
  }
  // 10 MB file cap, matching the form's own limit (base64 inflates ~4/3).
  if (dataBase64.length > 14 * 1024 * 1024) {
    return NextResponse.json({ error: "That file is over 10 MB." }, { status: 400 });
  }
  let bytes: Buffer;
  try {
    bytes = Buffer.from(dataBase64, "base64");
  } catch {
    return NextResponse.json({ error: "That file could not be received." }, { status: 400 });
  }
  if (bytes.length === 0) {
    return NextResponse.json({ error: "That file is empty." }, { status: 400 });
  }
  const result = await extractFileText(name, bytes);
  return NextResponse.json({
    name,
    readable: result.readable,
    content: result.readable ? result.text : undefined,
    via: result.via,
  });
}
