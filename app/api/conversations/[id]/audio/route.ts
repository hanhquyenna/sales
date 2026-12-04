import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET: the raw recording, with byte ranges so the player can seek.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return new Response("unauthorized", { status: 401 });
  const { id } = await params;
  const conv = await prisma.conversation.findFirst({ where: { id, workspaceId: ctx.workspace.id }, select: { audioMime: true, audio: { select: { data: true } } } });
  if (!conv?.audio) return new Response("Not found", { status: 404 });
  const buf = Buffer.from(conv.audio.data);
  const total = buf.length;
  const range = req.headers.get("range");
  const headers: Record<string, string> = { "Content-Type": conv.audioMime || "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
  const m = range?.match(/bytes=(\d*)-(\d*)/);
  if (m) {
    const start = m[1] ? parseInt(m[1]) : Math.max(0, total - parseInt(m[2] || "0"));
    const end = m[1] && m[2] ? Math.min(parseInt(m[2]), total - 1) : total - 1;
    if (start >= total || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    return new Response(new Uint8Array(buf.subarray(start, end + 1)), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(end - start + 1) } });
  }
  return new Response(new Uint8Array(buf), { headers: { ...headers, "Content-Length": String(total) } });
}
