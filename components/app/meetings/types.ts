// Client-safe shapes for the Meetings page (no server imports).
import type { Attendee, MeetingOutcome } from "@/lib/meetings";

export interface RoomFile { label: string; name: string }
export interface MeetingRoom { files: RoomFile[]; agenda: string; nextSteps: string }
export interface TalkItem { q: string; done: boolean }
export interface MeetingPrep {
  callNotes: string;
  company: { industry: string; employees: string; hiring: string };
  talk: TalkItem[];
}
export interface PersonCard {
  email: string;
  phone: string;
  jobTitle: string;
  company: string;
  linkedin: string;
}
export interface IcpView {
  score: number;
  band: "High" | "Medium" | "Low";
  matches: { label: string; matched: boolean; points: number }[];
}
/** `at` is an ISO time shown before the value, formatted in the viewer's time zone. */
export interface HubSpotRow { value: string; status: string; at?: string }
export interface MeetingHubSpot {
  contact: HubSpotRow;
  company: HubSpotRow;
  call: HubSpotRow;
  meeting: HubSpotRow;
  leadStatus: HubSpotRow;
  deal: HubSpotRow;
}

export interface MeetingDTO {
  id: string;
  type: string;
  status: string;
  isMeeting: boolean;
  personName: string;
  companyName: string;
  title: string;
  startAt: string | null;
  durationMin: number;
  videoProvider: string;
  videoLink: string;
  outcome: MeetingOutcome;
  needsAccept: boolean;
  attendees: Attendee[];
  notes: string;
  credits: number;
  /** Credits actually charged and not refunded. */
  charged: boolean;
  calendarProvider: string;
  calendarEventId: string;
  icp: IcpView | null;
  person: PersonCard;
  prep: MeetingPrep;
  room: MeetingRoom;
  hubspot: MeetingHubSpot;
  createdAt: string;
  brief: string;
  stage: { label: string; pill: string };
}

export const firstName = (name: string) => (name || "").trim().split(/\s+/)[0] ?? "";
export const initials = (name: string) =>
  (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
