import type { AttendeeStatus } from "../meetings";

export function mapGoogleResponse(response?: string | null): AttendeeStatus {
  switch (response) {
    case "accepted": return "accepted";
    case "tentative": return "maybe";
    case "declined": return "declined";
    default: return "awaiting";
  }
}

export function mapGraphResponse(response?: string | null): AttendeeStatus {
  switch (response) {
    case "accepted": return "accepted";
    case "tentativelyAccepted": return "maybe";
    case "declined": return "declined";
    default: return "awaiting";
  }
}
