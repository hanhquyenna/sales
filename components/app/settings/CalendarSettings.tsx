"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { CalendarProvider, CalendarSettings as SyncSettings } from "@/lib/calendar";
import type { connectionView } from "@/lib/calendar/http";
import type { CalendarOption } from "@/lib/calendar/shared";
import { usePopoverDismiss } from "@/components/app/usePopoverDismiss";

type Connection = ReturnType<typeof connectionView>;
type Change = { calendarId?: string; videoProvider?: string; settings?: Partial<SyncSettings> };

const endpoint = "/api/integrations/calendar";
const cards = [
  { provider: "google", name: "Google Calendar and Meet" },
  { provider: "microsoft", name: "Outlook and Teams" },
] as const;
const switches = [
  ["createEvent", "Create the event when a meeting is booked"],
  ["showReplies", "Show replies on the meeting"],
  ["attendance", "Mark Joined and Completed from attendance"],
  ["twoWay", "Edits in BeeBlast update the event"],
] as const;

function CalendarLogo({ provider }: { provider: CalendarProvider }) {
  return (
    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg border border-line">
      {provider === "google" ? <span className="text-base font-bold text-[#4285f4]">G</span> : (
        <span className="grid grid-cols-2 gap-0.5">
          {["#f25022", "#7fba00", "#00a4ef", "#ffb900"].map((color) => (
            <span key={color} className="size-[7px]" style={{ backgroundColor: color }} />
          ))}
        </span>
      )}
    </span>
  );
}

function Dropdown({ label, value, disabled, onChange, children }: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 grid-cols-[70px_minmax(0,1fr)] items-center gap-2">
      {label}
      <span className="relative min-w-0">
        <select
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          disabled={disabled}
          className="h-7 w-full appearance-none truncate rounded-md border border-line bg-white py-0 pl-2 pr-7 text-ink dark:bg-[#191918]"
        >
          {children}
        </select>
        <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2" fill="none">
          <path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
    </label>
  );
}

function WhatSyncs({ microsoft }: { microsoft: boolean }) {
  const rows = [
    ["Title", "⇄", "Title"],
    ["When", "⇄", "Start, end"],
    ["Video", "⇄", microsoft ? "Teams link" : "Meet link"],
    ["Attendees", "⇄", "Guests"],
    ["Status before", "←", "Guest reply"],
    ["Status after", "←", microsoft ? "Teams attendance" : "Meet attendance"],
  ];
  return (
    <section>
      <h2 className="mb-1.5 font-semibold">What syncs</h2>
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="px-3 py-2 font-medium">BeeBlast</th>
            <th scope="col" className="w-8"><span className="sr-only">Direction</span></th>
            <th scope="col" className="px-3 py-2 font-medium">{microsoft ? "Outlook" : "Google Calendar"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([field, arrow, remote]) => (
            <tr key={field} className="border-b border-line">
              <td className="px-3 py-2.5">{field}</td>
              <td className="text-center">
                <span aria-hidden="true">{arrow}</span>
                <span className="sr-only">{arrow === "⇄" ? "Both ways" : "To BeeBlast"}</span>
              </td>
              <td className="px-3 py-2.5">{remote}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function CalendarSettings({ initial, configured, connectFailed }: {
  initial: Connection[];
  configured: Record<CalendarProvider, boolean>;
  connectFailed: boolean;
}) {
  const [connections, setConnections] = useState(initial);
  const [selectedId, setSelectedId] = useState(initial[0]?.id);
  const [options, setOptions] = useState<{ id: string; calendars: CalendarOption[] }>();
  const [openMenu, setOpenMenu] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(connectFailed ? "Could not connect calendar." : "");
  const selected = connections.find(({ id }) => id === selectedId) ?? connections[0];
  const connectionId = selected?.id;
  usePopoverDismiss(Boolean(openMenu), () => setOpenMenu(undefined));

  useEffect(() => {
    if (!connectionId) return;
    const controller = new AbortController();
    fetch(`${endpoint}?connectionId=${encodeURIComponent(connectionId)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const result: { calendars: CalendarOption[] } = await response.json();
        if (!controller.signal.aborted) setOptions({ id: connectionId, calendars: result.calendars });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load calendars.");
      });
    return () => controller.abort();
  }, [connectionId]);

  async function save(change: Change) {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId: selected.id, ...change }),
      });
      if (!response.ok) throw new Error();
      const { connection }: { connection: Connection } = await response.json();
      setConnections((current) => current.map((item) => item.id === connection.id ? connection : item));
    } catch {
      setError("Could not save calendar settings.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect(id: string) {
    setOpenMenu(undefined);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${endpoint}?connectionId=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setConnections((current) => current.filter((item) => item.id !== id));
    } catch {
      setError("Could not disconnect calendar.");
    } finally {
      setBusy(false);
    }
  }

  const calendars = options && options.id === selected?.id ? options.calendars : [];
  const missingCalendar = selected && !calendars.some(({ id }) => id === selected.calendarId);

  return (
    <div className="space-y-3.5 text-[13px] text-ink">
      <div>
        <h1 className="mb-3 text-[22px] font-bold leading-tight">Integrations</h1>
        <nav aria-label="Integrations" className="flex gap-5 border-b border-line text-sm">
          <Link href="/app/settings/calendar" aria-current="page" className="border-b-2 border-current px-0.5 py-2 font-medium">Calendar</Link>
          <Link href="/app/settings/connections" className="px-0.5 py-2 hover:underline">HubSpot</Link>
        </nav>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {cards.map(({ provider, name }) => {
          const connection = connections.find((item) => item.provider === provider);
          return (
            <div key={provider} className="flex min-h-[60px] items-center gap-2.5 rounded-[10px] border border-line px-3.5 py-2.5">
              <CalendarLogo provider={provider} />
              {connection && connections.length > 1 ? (
                <button
                  type="button"
                  aria-pressed={selected?.id === connection.id}
                  className="mr-auto text-left font-semibold hover:underline aria-pressed:underline"
                  onClick={() => { setSelectedId(connection.id); setError(""); }}
                >{name}</button>
              ) : <h2 className="mr-auto font-semibold">{name}</h2>}
              {connection ? (
                <>
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium">
                    <span aria-hidden="true" className="size-[7px] rounded-full bg-[#16a34a]" />Connected
                  </span>
                  <div className="relative" data-popover>
                    <button
                      type="button"
                      aria-label={`Actions for ${name}`}
                      aria-expanded={openMenu === connection.id}
                      disabled={busy}
                      onClick={() => setOpenMenu(openMenu === connection.id ? undefined : connection.id)}
                      className="h-[30px] rounded-lg border border-line px-2.5 hover:bg-cream"
                    >⋯</button>
                    {openMenu === connection.id && (
                      <div className="menu-panel absolute right-0 top-full z-10 mt-1 min-w-32">
                        <button type="button" className="w-full rounded-md px-2 py-1.5 text-left hover:bg-cream" onClick={() => void disconnect(connection.id)}>Disconnect</button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  disabled={!configured[provider]}
                  onClick={() => window.location.assign(`${endpoint}/${provider}/connect`)}
                  className="h-[30px] rounded-lg bg-[#0f6b3a] px-4 text-sm font-semibold text-white hover:bg-[#09552c] disabled:opacity-45"
                >Connect</button>
              )}
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="text-red-700 dark:text-red-400">{error}</p>}
      {selected && (
        <div className="grid gap-[22px] lg:grid-cols-[minmax(0,1fr)_300px]">
          <section aria-label="Calendar settings" className="min-w-0 space-y-2.5">
            <Dropdown label="Account" value={selected.accountEmail} disabled>
              <option value={selected.accountEmail}>{selected.accountEmail}</option>
            </Dropdown>
            <Dropdown label="Calendar" value={selected.calendarId} disabled={busy || !calendars.length} onChange={(calendarId) => void save({ calendarId })}>
              {missingCalendar && <option value={selected.calendarId}>{selected.calendarName || (selected.calendarId === "primary" ? "Primary" : selected.calendarId)}</option>}
              {calendars.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </Dropdown>
            <Dropdown label="Video" value={selected.videoProvider} disabled={busy} onChange={(videoProvider) => void save({ videoProvider })}>
              <option value="google_meet">Google Meet</option>
              <option value="teams">Microsoft Teams</option>
            </Dropdown>
            <div className="pt-1.5">
              {switches.map(([key, label]) => (
                <div key={key} className="flex min-h-[35px] items-center justify-between gap-3 border-b border-line py-1.5">
                  {label}
                  <button
                    type="button"
                    role="switch"
                    aria-label={label}
                    aria-checked={selected.settings[key]}
                    disabled={busy}
                    onClick={() => void save({ settings: { [key]: !selected.settings[key] } })}
                    className={`relative h-[18px] w-8 shrink-0 rounded-full ${selected.settings[key] ? "bg-[#0f6b3a]" : "bg-[#777671]"}`}
                  >
                    <span className={`absolute top-0.5 size-3.5 rounded-full bg-white ${selected.settings[key] ? "right-0.5" : "left-0.5"}`} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          <WhatSyncs microsoft={selected.provider === "microsoft"} />
        </div>
      )}
    </div>
  );
}
