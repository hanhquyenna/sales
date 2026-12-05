"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { applyEdit, companyKey, COMPANY_FIELDS, fieldValue, PERSON_FIELDS, type RecordData, type RecordField } from "@/lib/record-fields";
import type { Stage } from "@/lib/follow-ups";
import EditableField from "./EditableField";

export interface RecordView {
  id: string;
  kind: string;
  data: RecordData;
  source: string;
  sourceLabel: string;
  hubspotId: string;
  createdAt: string;
}

type Detail = { record: RecordView; company?: RecordView | null; people?: RecordView[]; stages: Stage[] };
type Saved = (record: RecordView, key: string) => void;

export function mergeRecordEdit(current: RecordView, updated: RecordView, key: string): RecordView {
  const edit = updated.data._edits?.[key];
  if (current.id !== updated.id || !edit) return current;
  return { ...current, data: applyEdit(current.data, key, fieldValue(updated.data, key), edit.by, edit.at) };
}

const linkClass = "font-medium text-accent hover:underline";
const actionClass = "inline-flex size-8 items-center justify-center rounded-md border border-line hover:bg-cream disabled:opacity-50 dark:border-[#2c2c2b] dark:hover:bg-[#222221]";
const actionIcons = {
  Call: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  Email: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l9 6 9-6",
  LinkedIn: "M3 3h18v18H3zM8 10v7m0-10v.01M12 17v-4a2 2 0 0 1 4 0v4m-4-7v7",
  "Book meeting": "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4",
};

function webHref(value: string): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return;
  }
}

function nameOf(record: RecordView): string {
  return fieldValue(record.data, record.kind === "person" ? "person" : "company") || "Not found";
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line px-[18px] py-3 dark:border-[#2c2c2b]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Fields({ record, fields, stages, onSaved }: { record: RecordView; fields: readonly RecordField[]; stages?: readonly Stage[]; onSaved: Saved }) {
  return (
    <div className="grid gap-y-1">
      {fields.map((field) => <EditableField key={`${record.id}:${field.key}`} field={field} record={record} stages={field.key === "stage" ? stages : undefined} onSaved={onSaved} />)}
    </div>
  );
}

function Action({ label, href, external }: { label: keyof typeof actionIcons; href?: string; external?: boolean }) {
  const icon = (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d={actionIcons[label]} />
    </svg>
  );
  if (!href) return <button type="button" className={actionClass} disabled title={label} aria-label={label}>{icon}</button>;
  if (href.startsWith("/app/")) return <Link className={actionClass} href={href} title={label} aria-label={label}>{icon}</Link>;
  return <a className={actionClass} href={href} title={label} aria-label={label} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{icon}</a>;
}

export default function RecordPanel({ initialId, onClose, onSaved }: {
  initialId: string;
  onClose: () => void;
  onSaved: Saved;
}) {
  const [id, setId] = useState(initialId);
  const [back, setBack] = useState<RecordView | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/store/records/${encodeURIComponent(id)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Record unavailable");
        const result: Detail = await response.json();
        if (!controller.signal.aborted) setDetail(result);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [id]);

  function open(nextId: string, from?: RecordView) {
    setFailed(false);
    setDetail(null);
    setId(nextId);
    setBack(from ?? null);
  }

  function saved(updated: RecordView, key: string) {
    onSaved(updated, key);
    setDetail((current) => current && ({
      ...current,
      record: mergeRecordEdit(current.record, updated, key),
      company: current.company ? mergeRecordEdit(current.company, updated, key) : current.company,
    }));

    if (key === "domain" && updated.id === id) {
      void refreshPeople(updated);
    }
  }

  async function refreshPeople(company: RecordView) {
    try {
      const response = await fetch(`/api/store/records/${encodeURIComponent(company.id)}`);
      if (!response.ok) return;
      const result: Detail = await response.json();
      setDetail((current) => current?.record.id === company.id
        && companyKey(current.record.data) === companyKey(result.record.data)
        ? { ...current, people: result.people }
        : current);
    } catch {
      // The website is already saved. Opening the record again reloads its people.
    }
  }

  const record = detail?.record;
  const isPerson = record?.kind === "person";
  const company = detail?.company && companyKey(detail.company.data) === companyKey(record?.data ?? {}) ? detail.company : null;
  const companyName = company ? nameOf(company) : fieldValue(record?.data ?? {}, "company");
  const title = fieldValue(record?.data ?? {}, "title");
  const domain = fieldValue(record?.data ?? {}, "domain");
  const email = fieldValue(record?.data ?? {}, "email");
  const website = webHref(domain);
  const people = detail?.people?.filter((person) => companyKey(person.data) === companyKey(record?.data ?? {}));

  return (
    <aside aria-label="Record details" className="fixed inset-y-0 right-0 z-30 mt-[49px] flex w-[380px] max-w-full flex-col overflow-hidden border-l border-line bg-white text-[13px] text-ink shadow-lg dark:border-[#2c2c2b] dark:bg-[#141413]">
      <div className="flex items-start gap-2 px-[18px] pb-3 pt-4">
        <div className="min-w-0 flex-1">
          {back && <button type="button" className={`${linkClass} mb-1 text-xs`} onClick={() => open(back.id)}>← {nameOf(back)}</button>}
          {record ? (
            <>
              <h2 className="break-words text-[17px] font-semibold">{nameOf(record)}</h2>
              {isPerson ? (
                <div className="break-words">
                  {title}{title && companyName && " at "}
                  {company ? <button type="button" className={linkClass} onClick={() => open(company.id, record)}>{companyName}</button> : companyName}
                </div>
              ) : website ? (
                <a className={`${linkClass} break-all`} href={website} target="_blank" rel="noopener noreferrer">{domain}</a>
              ) : domain}
            </>
          ) : <p role="status">{failed ? "Could not load record" : "Loading…"}</p>}
        </div>
        <button type="button" className={`${actionClass} shrink-0 text-lg`} aria-label="Close record panel" onClick={onClose}>×</button>
      </div>

      {record && isPerson && (
        <div className="flex gap-1.5 px-[18px] pb-3.5">
          <Action label="Call" href={`/app/calls?record=${encodeURIComponent(record.id)}`} />
          <Action label="Email" href={email.trim() ? `mailto:${encodeURIComponent(email.trim()).replace(/%40/g, "@")}` : undefined} />
          <Action label="LinkedIn" href={webHref(fieldValue(record.data, "linkedin"))} external />
          <Action label="Book meeting" href="/app/orders" />
        </div>
      )}

      {record && (
        <div key={record.id} className="min-h-0 flex-1 overflow-y-auto">
          {isPerson ? (
            <>
              <Section title="Person"><Fields record={record} fields={PERSON_FIELDS} stages={detail?.stages} onSaved={saved} /></Section>
              <Section title="Company" action={company && <button type="button" className={linkClass} onClick={() => open(company.id, record)}>Open company</button>}>
                {company ? <Fields record={company} fields={COMPANY_FIELDS} onSaved={saved} /> : <p>Not saved yet</p>}
              </Section>
              <Section title="Activity">
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="font-semibold">Saved to People</span>
                  <time dateTime={record.createdAt}>{new Date(record.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</time>
                </div>
              </Section>
            </>
          ) : (
            <>
              <Section title="Company"><Fields record={record} fields={COMPANY_FIELDS} onSaved={saved} /></Section>
              <Section title="Signals"><p>No signals found</p></Section>
              <Section title="People here">
                {people?.length ? people.map((person) => (
                  <button type="button" key={person.id} onClick={() => open(person.id)} className="flex w-full flex-wrap items-baseline gap-x-2 rounded-md px-2 py-2 text-left hover:bg-cream dark:hover:bg-[#222221]">
                    <span className="font-semibold">{nameOf(person)}</span>
                    <span>{fieldValue(person.data, "title")}</span>
                  </button>
                )) : <p>No people found</p>}
              </Section>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
