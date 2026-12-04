import { api, normalizeEmail, RequestError, type CalendarOption, type EventInput, type RemoteEvent } from "./shared";

import { mapGoogleResponse } from "./responses";

const calendar = "https://www.googleapis.com/calendar/v3";
const meet = "https://meet.googleapis.com/v2";

export const googleOAuth = {
  authorize: "https://accounts.google.com/o/oauth2/v2/auth",
  token: "https://oauth2.googleapis.com/token",
  scope: "openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/meetings.space.readonly",
  credentials: () => ({
    id: process.env.GOOGLE_CALENDAR_CLIENT_ID || process.env.GOOGLE_CLIENT_ID,
    secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET,
  }),
};

export async function googleEmail(token: string) {
  const account = await api<{ email?: string }>("https://openidconnect.googleapis.com/v1/userinfo", token);
  return account.email;
}

interface GoogleEvent {
  id: string;
  summary?: string;
  status?: string;
  start?: { dateTime?: string };
  end?: { dateTime?: string };
  hangoutLink?: string;
  location?: string;
  organizer?: { id?: string };
  attendees?: { email: string; id?: string; displayName?: string; responseStatus?: string; organizer?: boolean }[];
}

function readEvent(event: GoogleEvent): RemoteEvent {
  return {
    id: event.id,
    title: event.summary,
    start: event.start?.dateTime,
    end: event.end?.dateTime,
    link: event.hangoutLink || (/^https:\/\//.test(event.location ?? "") ? event.location : undefined),
    canceled: event.status === "cancelled",
    organizerIdentity: event.organizer?.id || event.attendees?.find((guest) => guest.organizer)?.id,
    attendees: event.attendees?.filter((guest) => !guest.organizer && guest.email).map((guest) => ({
      email: guest.email,
      name: guest.displayName,
      identity: guest.id,
      status: mapGoogleResponse(guest.responseStatus),
    })),
  };
}

function eventPath(calendarId: string, eventId?: string) {
  return `${calendar}/calendars/${encodeURIComponent(calendarId)}/events${eventId ? `/${encodeURIComponent(eventId)}` : ""}`;
}

export async function writeGoogleEvent(token: string, calendarId: string, input: EventInput, eventId: string, generateMeet: boolean, create: boolean) {
  const event = await api<GoogleEvent>(
    `${eventPath(calendarId, create ? undefined : eventId)}?conferenceDataVersion=1&sendUpdates=all`,
    token,
    create ? "POST" : "PATCH",
    {
      ...(create ? { id: eventId } : {}),
      summary: input.title,
      start: { dateTime: input.start.toISOString() },
      end: { dateTime: input.end.toISOString() },
      ...(input.videoLink ? { location: input.videoLink } : {}),
      attendees: input.attendees.map((guest) => ({ email: guest.email, displayName: guest.name })),
      ...(create && generateMeet ? {
        conferenceData: { createRequest: { requestId: eventId, conferenceSolutionKey: { type: "hangoutsMeet" } } },
      } : {}),
    },
  );
  return readEvent(event);
}

export async function getGoogleEvent(token: string, calendarId: string, eventId: string) {
  return readEvent(await api<GoogleEvent>(eventPath(calendarId, eventId), token));
}

export async function googleCalendars(token: string, email: string): Promise<CalendarOption[]> {
  const options: CalendarOption[] = [];
  let pageToken: string | undefined;
  try {
    do {
      const query = new URLSearchParams({ minAccessRole: "writer" });
      if (pageToken) query.set("pageToken", pageToken);
      const page = await api<{
        items?: { id: string; summary: string; summaryOverride?: string; primary?: boolean }[];
        nextPageToken?: string;
      }>(`${calendar}/users/me/calendarList?${query}`, token);
      options.push(...(page.items ?? []).map((item) => ({
        id: item.primary ? "primary" : item.id,
        name: item.summaryOverride || item.summary || item.id,
      })));
      pageToken = page.nextPageToken;
    } while (pageToken);
  } catch (error) {
    // Older grants without calendarlist.readonly fall back to Primary.
    if (!(error instanceof RequestError) || error.status !== 403) throw error;
  }
  return options.length ? options : [{ id: "primary", name: email }];
}

async function meetPages<T, K extends string>(path: string, token: string, key: K, query = new URLSearchParams()) {
  const results: T[] = [];
  let pageToken: string | undefined;
  do {
    if (pageToken) query.set("pageToken", pageToken);
    const page = await api<Partial<Record<K, T[]>> & { nextPageToken?: string }>(`${meet}/${path}?${query}`, token);
    results.push(...(page[key] ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return results;
}

export async function googleAttendance(token: string, link: string, start: Date, end: Date, guests: RemoteEvent["attendees"], organizerIdentity?: string) {
  const code = /^https:\/\/meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})(?:[/?#]|$)/i.exec(link)?.[1];
  if (!code) return null;
  const records = await meetPages<{ name: string; startTime: string; endTime?: string }, "conferenceRecords">(
    "conferenceRecords", token, "conferenceRecords",
    new URLSearchParams({ filter: `space.meeting_code = "${code}" AND start_time <= "${end.toISOString()}"` }),
  );
  const overlapping = records.filter((record) => Date.parse(record.endTime ?? "") >= start.getTime());
  if (!overlapping.length || !guests?.length) return null;
  const participants = (await Promise.all(overlapping.map((record) => meetPages<{
    signedinUser?: { user: string; displayName: string };
    anonymousUser?: { displayName: string };
  }, "participants">(`${record.name}/participants`, token, "participants")))).flat();

  const joined = new Set<string>();
  let unidentified = false;
  for (const participant of participants) {
    const identity = participant.signedinUser?.user.split("/").pop();
    const matches = identity ? guests.filter((guest) => guest.identity === identity) : [];
    if (matches.length === 1) joined.add(normalizeEmail(matches[0].email));
    else if (!identity || identity !== organizerIdentity) unidentified = true;
  }
  // Meet may omit email and anonymous/phone participants have no account ID.
  // Leave their attendance unresolved when the roster cannot identify them.
  return { joined, canMarkAbsent: (email: string) => !unidentified || guests.some((guest) =>
    normalizeEmail(guest.email) === email && Boolean(guest.identity) &&
    participants.every((participant) => Boolean(participant.signedinUser)),
  ) };
}

// Conversations (meetings in): the transcript Google Meet wrote for a
// call, when the host had transcripts turned on. Lines carry seconds
// from the start of the recording and the speaker's display name.
export async function googleMeetTranscript(token: string, link: string, start: Date, end: Date): Promise<{ lines: { t: number; speaker: string; text: string }[]; durationSec: number } | null> {
  const code = /^https:\/\/meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})(?:[/?#]|$)/i.exec(link)?.[1];
  if (!code) return null;
  const records = await meetPages<{ name: string; startTime: string; endTime?: string }, "conferenceRecords">(
    "conferenceRecords", token, "conferenceRecords",
    new URLSearchParams({ filter: `space.meeting_code = "${code}" AND start_time <= "${end.toISOString()}"` }),
  );
  const overlapping = records.filter((record) => Date.parse(record.endTime ?? "") >= start.getTime() - 60 * 60_000);
  for (const record of overlapping) {
    const transcripts = await meetPages<{ name: string; state?: string }, "transcripts">(`${record.name}/transcripts`, token, "transcripts");
    const done = transcripts.find((t) => !t.state || t.state === "FILE_GENERATED" || t.state === "ENDED");
    if (!done) continue;
    const entries = await meetPages<{ participant: string; text: string; startTime: string }, "transcriptEntries">(`${done.name}/entries`, token, "transcriptEntries");
    if (!entries.length) continue;
    const names = new Map<string, string>();
    for (const p of Array.from(new Set(entries.map((e) => e.participant)))) {
      try {
        const part = await api<{ signedinUser?: { displayName: string }; anonymousUser?: { displayName: string }; phoneUser?: { displayName: string } }>(`${meet}/${p}`, token);
        names.set(p, part.signedinUser?.displayName || part.anonymousUser?.displayName || part.phoneUser?.displayName || "Speaker");
      } catch { names.set(p, "Speaker"); }
    }
    const t0 = Date.parse(record.startTime);
    const lines = entries.map((e) => ({ t: Math.max(0, Math.round((Date.parse(e.startTime) - t0) / 1000)), speaker: names.get(e.participant) ?? "Speaker", text: e.text }));
    const durationSec = record.endTime ? Math.round((Date.parse(record.endTime) - t0) / 1000) : lines[lines.length - 1].t;
    return { lines, durationSec };
  }
  return null;
}
