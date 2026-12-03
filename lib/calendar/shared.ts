import type { Attendee } from "../meetings";

export interface EventInput {
  title: string;
  start: Date;
  end: Date;
  attendees: Attendee[];
  videoLink?: string | null;
}

export interface RemoteEvent {
  id: string;
  title?: string;
  start?: string;
  end?: string;
  link?: string;
  canceled: boolean;
  organizerIdentity?: string;
  attendees?: { email: string; name?: string; identity?: string; status: Attendee["status"] }[];
}

export interface CalendarOption {
  id: string;
  name: string;
}

export class RequestError extends Error {
  constructor(public readonly status: number) {
    super(`provider_http_${status}`);
  }
}

export async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new RequestError(response.status);
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function api<T>(url: string, token: string, method = "GET", data?: unknown) {
  return jsonRequest<T>(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(data === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
