import { prisma } from "./prisma";
import { getCalendarConnection, withCalendarToken } from "./calendar";
import { googleMeetTranscript } from "./calendar/google";
import { processConversation } from "./conversations";

export type MeetImport =
  | { ok: true; conversationId: string; already?: boolean }
  | { ok: false; reason: string };

// Meetings in: after a booked Google Meet meeting ends, fetch the
// transcript Google wrote and run it through the same steps as an
// upload. One conversation per meeting.
export async function importMeetingTranscript(workspaceId: string, orderId: string, actor = ""): Promise<MeetImport> {
  const order = await prisma.upgradeOrder.findFirst({ where: { id: orderId, workspaceId } });
  if (!order) return { ok: false, reason: "Meeting not found." };
  const existing = await prisma.conversation.findFirst({ where: { workspaceId, orderId }, select: { id: true } });
  if (existing) return { ok: true, conversationId: existing.id, already: true };
  if (!order.videoLink || !/meet\.google\.com/.test(order.videoLink)) return { ok: false, reason: "Only Google Meet meetings can be pulled in for now. Upload the recording instead." };
  if (!order.startAt) return { ok: false, reason: "This meeting has no time yet." };
  const end = new Date(order.startAt.getTime() + (order.durationMin || 30) * 60_000);
  if (end.getTime() > Date.now()) return { ok: false, reason: "The meeting hasn't ended yet." };
  const conn = await getCalendarConnection(workspaceId);
  if (!conn || conn.provider !== "google") return { ok: false, reason: "Connect Google Calendar in Settings first." };
  let t: Awaited<ReturnType<typeof googleMeetTranscript>> = null;
  try {
    t = await withCalendarToken(conn, (token) => googleMeetTranscript(token, order.videoLink!, order.startAt!, end));
  } catch {
    return { ok: false, reason: "Google didn't let us read this meeting. Reconnect Google Calendar and try again." };
  }
  if (!t || !t.lines.length) return { ok: false, reason: "Google has no transcript for this meeting. Transcripts must be turned on in the meeting. You can upload the recording instead." };
  const conv = await prisma.conversation.create({
    data: {
      workspaceId, source: "meeting", orderId, tableId: order.tableId, rowId: order.rowId,
      personName: order.personName, companyName: order.companyName,
      title: order.title || `Meeting with ${order.personName}`,
      occurredAt: order.startAt, durationSec: t.durationSec, rawTranscript: JSON.stringify(t.lines), createdBy: actor,
    },
  });
  await processConversation(conv.id);
  return { ok: true, conversationId: conv.id };
}
