// Meetings (the customer's view of UpgradeOrder rows).
//
// Statuses follow HubSpot's meeting outcomes so they sync as-is:
// Scheduled, Completed, Rescheduled, No show, Canceled. Each attendee has
// ONE status: the calendar reply before the meeting (Awaiting, Accepted,
// Maybe, Declined) and attendance after it (Joined, No show).

export const MEETING_OUTCOMES = ["Scheduled", "Completed", "Rescheduled", "No show", "Canceled"] as const;
export type MeetingOutcome = (typeof MEETING_OUTCOMES)[number];

export const OUTCOME_COLOR: Record<MeetingOutcome, string> = {
  Scheduled: "#2563eb",
  Completed: "#16a34a",
  Rescheduled: "#d97706",
  "No show": "#dc2626",
  Canceled: "#8a8984",
};

export type AttendeeStatus = "awaiting" | "accepted" | "maybe" | "declined" | "joined" | "no_show";
export const ATTENDEE_STATUS: Record<AttendeeStatus, { label: string; color: string }> = {
  awaiting: { label: "Awaiting", color: "#d97706" },
  accepted: { label: "Accepted", color: "#16a34a" },
  maybe: { label: "Maybe", color: "#2563eb" },
  declined: { label: "Declined", color: "#dc2626" },
  joined: { label: "Joined", color: "#16a34a" },
  no_show: { label: "No show", color: "#dc2626" },
};
export const BEFORE_STATUSES: AttendeeStatus[] = ["awaiting", "accepted", "maybe", "declined"];
export const AFTER_STATUSES: AttendeeStatus[] = ["joined", "no_show"];

export interface Attendee {
  name: string;
  email: string;
  role: "prospect" | "host" | "guest";
  status: AttendeeStatus;
}

export function parseAttendees(raw: string | null | undefined): Attendee[] {
  try {
    const v = JSON.parse(raw || "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((a) => a && typeof a === "object" && a.name)
      .map((a) => ({
        name: String(a.name),
        email: String(a.email ?? ""),
        role: a.role === "host" || a.role === "guest" ? a.role : "prospect",
        status: (Object.keys(ATTENDEE_STATUS).includes(a.status) ? a.status : "awaiting") as AttendeeStatus,
      }));
  } catch {
    return [];
  }
}

interface OrderLike {
  status: string;
  outcome?: string | null;
  resolution?: string | null;
  acceptedAt?: Date | string | null;
}

/** HubSpot meeting outcome for an order. An explicit outcome wins. */
export function meetingOutcome(o: OrderLike): MeetingOutcome {
  if (o.outcome && (MEETING_OUTCOMES as readonly string[]).includes(o.outcome)) return o.outcome as MeetingOutcome;
  switch (o.status) {
    case "held": return "Completed";
    case "no_show": return "No show";
    case "failed":
    case "refunded":
    case "cancelled": return "Canceled";
    default: return "Scheduled";
  }
}

/** A booking the customer still has to accept (shows in "Needs you"). */
export function needsAccept(o: OrderLike & { startAt?: Date | string | null }): boolean {
  return o.status === "booked" && !o.acceptedAt && meetingOutcome(o) === "Scheduled";
}

/** Guarantee status that goes with a chosen outcome (keeps billing rules intact). */
export function statusForOutcome(outcome: MeetingOutcome, current: string): string {
  switch (outcome) {
    case "Completed": return "held";
    case "No show": return "no_show";
    case "Canceled": return current === "held" ? current : "cancelled";
    default: return current;
  }
}

/** Evidence JSON -> event fields, for orders booked before these fields existed. */
export function eventFromEvidence(evidence: string | null | undefined): {
  startAt: Date | null;
  videoLink: string;
  attendeeName: string;
  attendeeEmail: string;
} {
  try {
    const e = JSON.parse(evidence || "{}");
    const d = e.scheduledAt ? new Date(e.scheduledAt) : null;
    return {
      startAt: d && !Number.isNaN(d.getTime()) ? d : null,
      videoLink: String(e.meetingLink ?? ""),
      attendeeName: String(e.attendeeName ?? ""),
      attendeeEmail: String(e.attendeeEmail ?? ""),
    };
  } catch {
    return { startAt: null, videoLink: "", attendeeName: "", attendeeEmail: "" };
  }
}

export function videoProviderOf(link: string): "google_meet" | "teams" | "zoom" | "other" | "" {
  const l = link.toLowerCase();
  if (!l) return "";
  if (l.includes("meet.google.com")) return "google_meet";
  if (l.includes("teams.microsoft.com") || l.includes("teams.live.com")) return "teams";
  if (l.includes("zoom.us")) return "zoom";
  return "other";
}

export const VIDEO_LABEL: Record<string, string> = {
  google_meet: "Google Meet",
  teams: "Microsoft Teams",
  zoom: "Zoom",
  phone: "Phone",
  other: "Other link",
};
