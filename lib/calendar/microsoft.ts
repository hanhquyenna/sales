import { api, normalizeEmail, type CalendarOption, type EventInput, type RemoteEvent } from "./shared";

import { mapGraphResponse } from "./responses";

const graph = "https://graph.microsoft.com/v1.0";

export const microsoftOAuth = {
  authorize: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
  token: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
  scope: "offline_access openid email Calendars.ReadWrite OnlineMeetings.Read OnlineMeetingArtifact.Read.All User.Read",
  credentials: () => ({ id: process.env.MS_CLIENT_ID, secret: process.env.MS_CLIENT_SECRET }),
};

export async function microsoftEmail(token: string) {
  const me = await api<{ mail?: string; userPrincipalName?: string }>(`${graph}/me?$select=mail,userPrincipalName`, token);
  return me.mail || me.userPrincipalName;
}

interface GraphTime {
  dateTime: string;
  timeZone: string;
}

interface GraphEvent {
  id: string;
  subject?: string;
  isCancelled?: boolean;
  start?: GraphTime;
  end?: GraphTime;
  onlineMeeting?: { joinUrl?: string };
  location?: { displayName?: string };
  attendees?: { emailAddress: { address: string; name?: string }; status?: { response: string } }[];
}

function utc(time?: GraphTime) {
  if (!time?.dateTime) return undefined;
  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(time.dateTime)) return time.dateTime;
  return time.timeZone === "UTC" ? `${time.dateTime}Z` : undefined;
}

function readEvent(event: GraphEvent): RemoteEvent {
  return {
    id: event.id,
    title: event.subject,
    start: utc(event.start),
    end: utc(event.end),
    link: event.onlineMeeting?.joinUrl || (/^https:\/\//.test(event.location?.displayName ?? "") ? event.location?.displayName : undefined),
    canceled: Boolean(event.isCancelled),
    attendees: event.attendees?.filter((guest) => guest.emailAddress.address).map((guest) => ({
      email: guest.emailAddress.address,
      name: guest.emailAddress.name,
      status: mapGraphResponse(guest.status?.response),
    })),
  };
}

export async function writeMicrosoftEvent(token: string, calendarId: string, input: EventInput, id: string, generateTeams: boolean, create: boolean) {
  const path = create
    ? calendarId === "primary" ? "/me/events" : `/me/calendars/${encodeURIComponent(calendarId)}/events`
    : `/me/events/${encodeURIComponent(id)}`;
  const event = await api<GraphEvent>(`${graph}${path}`, token, create ? "POST" : "PATCH", {
    ...(create ? { transactionId: id } : {}),
    subject: input.title,
    start: { dateTime: input.start.toISOString().slice(0, -1), timeZone: "UTC" },
    end: { dateTime: input.end.toISOString().slice(0, -1), timeZone: "UTC" },
    ...(input.videoLink ? { location: { displayName: input.videoLink } } : {}),
    attendees: input.attendees.map((guest) => ({
      emailAddress: { address: guest.email, name: guest.name },
      type: "required",
    })),
    ...(create && generateTeams ? { isOnlineMeeting: true, onlineMeetingProvider: "teamsForBusiness" } : {}),
  });
  return readEvent(event);
}

export async function getMicrosoftEvent(token: string, id: string) {
  return readEvent(await api<GraphEvent>(`${graph}/me/events/${encodeURIComponent(id)}`, token));
}

async function graphPages<T>(token: string, path: string) {
  let url: string | undefined = `${graph}${path}`;
  const results: T[] = [];
  while (url?.startsWith(`${graph}/`)) {
    const page: { value?: T[]; "@odata.nextLink"?: string } = await api(url, token);
    results.push(...(page.value ?? []));
    url = page["@odata.nextLink"];
  }
  return results;
}

export async function microsoftCalendars(token: string): Promise<CalendarOption[]> {
  const calendars = await graphPages<{ id: string; name: string; isDefaultCalendar?: boolean; canEdit?: boolean }>(token, "/me/calendars");
  return calendars.filter((item) => item.canEdit !== false).map((item) => ({
    id: item.isDefaultCalendar ? "primary" : item.id,
    name: item.name,
  }));
}

export async function microsoftAttendance(token: string, link: string, start: Date, end: Date) {
  const query = new URLSearchParams({ $filter: `JoinWebUrl eq '${link.replace(/'/g, "''")}'` });
  const meetings = await graphPages<{ id: string }>(token, `/me/onlineMeetings?${query}`);
  if (!meetings.length) return null;
  const path = `/me/onlineMeetings/${encodeURIComponent(meetings[0].id)}/attendanceReports`;
  const reports = await graphPages<{ id: string; meetingStartDateTime: string; meetingEndDateTime: string }>(token, path);
  const overlapping = reports.filter((report) =>
    Date.parse(report.meetingStartDateTime) <= end.getTime() && Date.parse(report.meetingEndDateTime) >= start.getTime(),
  );
  if (!overlapping.length) return null;
  const records = (await Promise.all(overlapping.map((report) => graphPages<{ emailAddress?: string }>(
    token, `${path}/${encodeURIComponent(report.id)}/attendanceRecords`,
  )))).flat();
  return {
    joined: new Set(records.flatMap((record) => record.emailAddress ? [normalizeEmail(record.emailAddress)] : [])),
    canMarkAbsent: () => records.every((record) => Boolean(record.emailAddress)),
  };
}
