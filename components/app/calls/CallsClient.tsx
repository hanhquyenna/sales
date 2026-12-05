"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppButton } from "@/components/ui/buttons";
import { useToasts } from "@/components/app/Toasts";
import { usePopoverDismiss } from "@/components/app/usePopoverDismiss";
import { fillValuesFor, type CallGuide } from "@/lib/call-guide";
import { savedCallMessage, showCallDate } from "@/lib/call-screen";
import { fmtDuration, telHref } from "@/lib/calls";
import type { Rules } from "@/lib/follow-ups";
import { COMPANY_FIELDS, fieldValue, PERSON_FIELDS, type RecordData, type RecordField } from "@/lib/record-fields";
import GuidePanel from "./GuidePanel";
import LogCallModal from "./LogCallModal";
import { Dot, Select } from "./ui";

export interface QueuePerson {
  id: string;
  recordId?: string;
  tableId?: string;
  rowId?: string;
  name: string;
  company: string;
  title: string;
  email: string;
  phone: string;
  stage?: string;
  score?: number;
  data: RecordData;
}

export interface CallActivity {
  id: string;
  calledAt: string;
  outcome: string;
  userName: string;
  notes: string;
}

type CallState = { startedAt: number; endedAt: number | null };

const TABS = ["Guide", "Person and company", "Activity"] as const;
const OUTCOME_COLORS: Record<string, string> = {
  "Meeting booked": "#0a7a44",
  Interested: "#26714e",
  "Call back": "#a46b1d",
  "Not now": "#756290",
  "No answer": "#76736e",
  "Wrong person": "#b3261e",
};

function Fields({ fields, data, stageName }: {
  fields: readonly RecordField[];
  data: RecordData | null;
  stageName?: string;
}) {
  return (
    <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      {fields.map(({ key, label }) => (
        <div key={key} className="contents">
          <dt className="font-medium">{label}</dt>
          <dd className="break-words">{(key === "stage" ? stageName : fieldValue(data ?? {}, key)) || "Not found"}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function CallsClient({
  tables, tableId, queue, focusedPerson, focusRowId, emptyText, linkToLeads, guide, rules, activity, companyDataByPerson, userName,
}: {
  tables: Array<{ id: string; name: string }>;
  tableId: string;
  queue: QueuePerson[];
  focusedPerson?: QueuePerson;
  focusRowId?: string;
  emptyText: string;
  linkToLeads: boolean;
  guide: CallGuide;
  rules: Rules;
  activity: Record<string, CallActivity[]>;
  companyDataByPerson: Record<string, RecordData | null>;
  userName: string;
}) {
  const router = useRouter();
  const { push } = useToasts();
  const [selectedId, setSelectedId] = useState<string | undefined>(() =>
    focusedPerson?.id ?? (focusRowId ? queue.find((item) => item.rowId === focusRowId)?.id : undefined) ?? queue[0]?.id,
  );
  const [tab, setTab] = useState<(typeof TABS)[number]>("Guide");
  const [findOut, setFindOut] = useState<Record<string, string>>({});
  const [call, setCall] = useState<CallState | null>(null);
  const [now, setNow] = useState(0);
  const [muted, setMuted] = useState(false);
  const [keypad, setKeypad] = useState(false);
  const [keys, setKeys] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  usePopoverDismiss(keypad, () => setKeypad(false), "keypad");

  const person = queue.find(({ id }) => id === selectedId) ?? (focusedPerson?.id === selectedId ? focusedPerson : undefined);
  const companyData = person ? companyDataByPerson[person.id] ?? null : null;
  const company = (companyData && fieldValue(companyData, "company").trim()) || person?.company || "";
  const { stages } = rules;
  const stage = stages.find(({ key }) => key === person?.stage);
  const logs = person ? activity[person.id] ?? [] : [];
  const activeTab = TABS.indexOf(tab);
  const elapsed = call ? Math.max(0, Math.round(((call.endedAt ?? now) - call.startedAt) / 1000)) : 0;

  useEffect(() => {
    if (!call || call.endedAt) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [call]);

  function selectPerson(id: string | undefined) {
    setSelectedId(id);
    setFindOut({});
    setTab("Guide");
  }

  function startCall() {
    if (!person?.phone || call) return;
    const startedAt = Date.now();
    setNow(startedAt);
    setMuted(false);
    setKeys("");
    setCall({ startedAt, endedAt: null });
    window.location.href = telHref(person.phone);
  }

  function endCall() {
    if (!call) return;
    setCall({ ...call, endedAt: Date.now() });
    setKeypad(false);
    setLogOpen(true);
  }

  function onSaved(result: Parameters<typeof savedCallMessage>[0]) {
    const index = queue.findIndex(({ id }) => id === selectedId);
    const following = queue[index + 1] ?? queue[0];
    push(savedCallMessage(result));
    setCall(null);
    setLogOpen(false);
    selectPerson(following?.id === selectedId ? undefined : following?.id);
    router.refresh();
  }

  return (
    <div className="text-ink dark:text-[#f2f1ec]">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Calls</h1>
        <Select
          aria-label="Call list"
          value={tableId}
          disabled={!!call}
          onChange={({ target }) => router.push(target.value ? `/app/calls?table=${encodeURIComponent(target.value)}` : "/app/calls")}
          className="min-w-[180px]"
        >
          <option value="">Saved people</option>
          {tables.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </Select>
      </div>

      <div className="mt-4 grid items-start gap-4 md:grid-cols-[minmax(10rem,15rem)_minmax(0,1fr)]">
        <section aria-label="Call queue" className="overflow-hidden rounded-xl border border-line bg-white dark:border-[#2c2c2b] dark:bg-[#1a1a19]">
          <h2 className="border-b border-line px-4 py-2.5 text-sm font-semibold dark:border-[#2c2c2b]">Queue</h2>
          <ul className="max-h-52 divide-y divide-line overflow-y-auto md:max-h-[calc(100dvh-180px)] dark:divide-[#2c2c2b]">
            {queue.length === 0 && (
              <li className="px-4 py-3 text-sm">
                {emptyText}
                {linkToLeads && <> <Link href="/app/people" className="underline underline-offset-2 hover:text-accent">Leads</Link>.</>}
              </li>
            )}
            {queue.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={item.id === selectedId}
                  disabled={!!call}
                  onClick={() => item.id !== selectedId && selectPerson(item.id)}
                  className={`flex min-h-10 w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-cream/60 disabled:cursor-default dark:hover:bg-[#222221] ${item.id === selectedId ? "bg-cream font-semibold dark:bg-[#242423]" : ""}`}
                >
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  {item.score !== undefined && <span className="tabular-nums" aria-label={`Fit ${item.score}`}>{item.score}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>

        {person && (
          <section aria-label="Call" className="min-w-0 space-y-4">
            <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-line bg-white px-4 py-4 dark:border-[#2c2c2b] dark:bg-[#1a1a19]">
              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold">{person.name}</h2>
                <p className="break-words text-sm">{[person.title, company].filter(Boolean).join(" at ") || "Not found"}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <span className="tabular-nums">{person.phone || "Not found"}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f0efec] px-2 py-0.5 font-medium dark:bg-[#2c2c2b]">
                    <Dot color={stage?.color ?? "#76736e"} />{stage?.name ?? "Not found"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {call && (
                  <span className="inline-flex items-center gap-2 text-sm font-semibold tabular-nums">
                    <Dot color={call.endedAt ? "#76736e" : "#b3261e"} />{fmtDuration(elapsed)}
                  </span>
                )}
                {call && !call.endedAt && (
                  <>
                    <AppButton aria-pressed={muted} onClick={() => setMuted((value) => !value)}>{muted ? "Unmute" : "Mute"}</AppButton>
                    <div className="relative" data-popover="keypad">
                      <AppButton aria-expanded={keypad} onClick={() => setKeypad((value) => !value)}>Keypad</AppButton>
                      {keypad && (
                        <div className="absolute right-0 top-full z-30 mt-2 w-48 rounded-lg border border-line bg-white p-3 shadow-xl dark:border-[#2c2c2b] dark:bg-[#242423]">
                          <div className="mb-2 h-6 truncate text-center font-semibold tabular-nums">{keys}</div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((key) => (
                              <AppButton key={key} onClick={() => setKeys((value) => (value + key).slice(-20))}>{key}</AppButton>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
                {!call ? (
                  <AppButton primary disabled={!person.phone} onClick={startCall}>Call</AppButton>
                ) : call.endedAt ? (
                  <AppButton primary onClick={() => setLogOpen(true)}>Log call</AppButton>
                ) : (
                  <AppButton primary onClick={endCall}>End call</AppButton>
                )}
              </div>
            </header>

            <div className="overflow-hidden rounded-xl border border-line bg-white dark:border-[#2c2c2b] dark:bg-[#1a1a19]">
              <div className="border-b border-line px-4 py-3 dark:border-[#2c2c2b]">
                <div role="tablist" aria-label="Call details" className="inline-flex flex-wrap gap-1 rounded-lg bg-[#f0efec] p-1 dark:bg-[#2c2c2b]">
                  {TABS.map((name, index) => (
                    <button
                      key={name}
                      type="button"
                      role="tab"
                      id={`call-tab-${index}`}
                      aria-selected={tab === name}
                      aria-controls="call-tab-panel"
                      tabIndex={tab === name ? 0 : -1}
                      onClick={() => setTab(name)}
                      onKeyDown={(event) => {
                        const targets: Record<string, number> = {
                          ArrowLeft: (index + TABS.length - 1) % TABS.length,
                          ArrowRight: (index + 1) % TABS.length,
                          Home: 0,
                          End: TABS.length - 1,
                        };
                        const target = targets[event.key];
                        if (target === undefined) return;
                        event.preventDefault();
                        setTab(TABS[target]);
                        document.getElementById(`call-tab-${target}`)?.focus();
                      }}
                      className={`rounded-md px-3 py-1.5 text-sm font-medium hover:bg-white dark:hover:bg-[#353534] ${tab === name ? "bg-white shadow-sm dark:bg-[#353534]" : ""}`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div role="tabpanel" id="call-tab-panel" aria-labelledby={`call-tab-${activeTab}`} tabIndex={0}>
                <div hidden={tab !== "Guide"}>
                  <GuidePanel
                    key={person.id}
                    guide={guide}
                    stage={person.stage}
                    values={fillValuesFor(
                      {
                        ...person.data,
                        ...(person.name !== "Not found" ? { person: person.name } : {}),
                        title: person.title,
                        company,
                        lastCallNote: logs[0]?.notes.trim() || person.data.lastCallNote,
                      },
                      companyData,
                      userName,
                      { lastCall: logs[0] ? showCallDate(logs[0].calledAt) : undefined, rules },
                    )}
                    findOut={findOut}
                    onFindOut={(key, value) => setFindOut((current) => ({ ...current, [key]: value }))}
                  />
                </div>
                {tab === "Person and company" && (
                  <div className="p-4">
                    <Link href="/app/people" className="mb-4 inline-block text-sm font-semibold underline underline-offset-2 hover:text-accent">Open in Leads</Link>
                    <div className="grid gap-5 lg:grid-cols-2">
                      <section>
                        <h3 className="mb-2 text-sm font-semibold">Person</h3>
                        <Fields fields={PERSON_FIELDS} data={person.data} stageName={stage?.name} />
                      </section>
                      <section>
                        <h3 className="mb-2 text-sm font-semibold">Company</h3>
                        <Fields fields={COMPANY_FIELDS} data={companyData} />
                      </section>
                    </div>
                  </div>
                )}
                {tab === "Activity" && (
                  <ul className="divide-y divide-line px-4 text-sm dark:divide-[#2c2c2b]">
                    {logs.length === 0 && <li className="py-4">No calls yet</li>}
                    {logs.map(({ id, calledAt, outcome, userName: caller, notes }) => (
                      <li key={id} className="space-y-1 py-3">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="inline-flex items-center gap-2 font-semibold"><Dot color={OUTCOME_COLORS[outcome] ?? "#76736e"} />{outcome}</span>
                          <span>{caller || "Not found"}</span>
                          <time className="ml-auto tabular-nums" dateTime={calledAt}>{showCallDate(calledAt)}</time>
                        </div>
                        {notes && <p className="whitespace-pre-wrap break-words">{notes}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {call?.endedAt && (
              <LogCallModal
                open={logOpen}
                onClose={() => setLogOpen(false)}
                onSaved={onSaved}
                person={{
                  name: person.name,
                  company,
                  phone: person.phone,
                  email: person.email,
                  recordId: person.recordId,
                  tableId: person.tableId,
                  rowId: person.rowId,
                  stage: person.stage,
                }}
                findOut={Object.fromEntries(Object.entries(findOut).filter(([, value]) => value.trim()))}
                durationSec={elapsed}
                stages={stages}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
