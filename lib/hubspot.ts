// HubSpot API client - server-side only.
//
// Auth: the workspace's own credential from the Connections BYO-key flow
// (Connection row, provider "hubspot"). HubSpot Service Keys and Private
// App tokens are both Bearer tokens against api.hubapi.com, so one code
// path serves both. The raw key is read here, on the server, and never
// returned to the client (the Connections API only ever exposes the mask).
//
// Base URL override: HUBSPOT_API_BASE_URL exists so the integration can
// be exercised end to end against a local stand-in in development; in
// production it is unset and every call goes to https://api.hubapi.com.
//
// Endpoints (HubSpot developer docs, CRM v3 + account-info v3):
//  - Account test:  GET  /account-info/v3/details
//      -> { portalId, accountType, timeZone, companyCurrency,
//           dataHostingLocation } - needs no CRM scopes, so it proves the
//      token itself is valid even before scopes are granted.
//  - Lists:         POST /crm/v3/lists/search { query: "", objectTypeId }
//      -> { lists: [...], hasMore, offset, total } - HubSpot's documented
//      way to enumerate every list. The plain multi-list GET returned an
//      empty array against the live portal (148505369) although the portal
//      has lists (AUD-247, 1 Dec 2026), so it is NOT used. Search hits
//      carry the size in additionalProperties.hs_list_size.
//  - One list:      GET  /crm/v3/lists/{listId} -> { list: {...} }
//      (the response WRAPS the list; it is not the list itself).
//  - Memberships:   GET  /crm/v3/lists/{listId}/memberships?limit&after
//      -> { results: [{ recordId }], paging: { next: { after } } }
//  - Contacts:      POST /crm/v3/objects/contacts/batch/read
//      (properties + company associations), then company domains via
//      POST /crm/v3/objects/companies/batch/read.
//  - Match:         POST /crm/v3/objects/contacts/search (email EQ).
//  - Write back:    PATCH /crm/v3/objects/contacts/{id} { properties }.
//  - Properties:    GET/POST /crm/v3/properties/contacts[/{name}].

import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

const DEFAULT_BASE = "https://api.hubapi.com";
const CONTACT_OBJECT_TYPE = "0-1"; // contacts in the Lists API
const PAGE = 100; // CRM batch/read + list page ceiling

function baseUrl(): string {
  return (process.env.HUBSPOT_API_BASE_URL || DEFAULT_BASE).replace(/\/+$/, "");
}

export class HubSpotError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function hsFetch<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new HubSpotError(0, "Could not reach HubSpot. Check your connection and try again.");
  }
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
  if (!res.ok) {
    // HubSpot error shape: { status: "error", message, category, ... }.
    const msg = json?.message || `HubSpot returned an error (${res.status}).`;
    throw new HubSpotError(res.status, msg);
  }
  return json as T;
}

// The workspace's HubSpot connection (default first, else earliest saved).
// Returns the row WITH the secret - server-side callers only.
export async function getHubSpotConnection(workspaceId: string) {
  const rows = await prisma.connection.findMany({
    where: { workspaceId, provider: "hubspot" },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  return rows[0] ?? null;
}

// ---- Account test ----

export interface HubSpotAccountInfo {
  portalId: number;
  accountType?: string;
  timeZone?: string;
  companyCurrency?: string;
  dataHostingLocation?: string;
}

export async function getAccountInfo(token: string): Promise<HubSpotAccountInfo> {
  return hsFetch<HubSpotAccountInfo>(token, "/account-info/v3/details");
}

// ---- Lists ----

export interface HubSpotList {
  listId: string;
  name: string;
  objectTypeId: string;
  processingType?: string;
  size?: number;
}

function listSize(l: any): number | undefined {
  const hs = l?.additionalProperties?.hs_list_size;
  if (hs !== undefined && hs !== null && hs !== "") {
    const n = Number(hs);
    if (Number.isFinite(n)) return n;
  }
  if (typeof l?.objectCount === "number") return l.objectCount;
  if (typeof l?.size === "number") return l.size;
  return undefined;
}

function toHubSpotList(l: any): HubSpotList {
  return {
    listId: String(l.listId),
    name: String(l.name ?? ""),
    objectTypeId: String(l.objectTypeId ?? ""),
    processingType: l.processingType ? String(l.processingType) : undefined,
    size: listSize(l),
  };
}

// All CONTACT lists in the account, via the Lists search endpoint with an
// empty query (imports only make sense for contacts, objectTypeId 0-1;
// the client-side filter stays as a second guard).
export async function listContactLists(token: string): Promise<HubSpotList[]> {
  const out: HubSpotList[] = [];
  let offset = 0;
  for (let page = 0; page < 20; page++) {
    const json = await hsFetch<{ lists?: any[]; hasMore?: boolean; offset?: number }>(
      token,
      "/crm/v3/lists/search",
      {
        method: "POST",
        body: JSON.stringify({ query: "", count: 500, offset, objectTypeId: CONTACT_OBJECT_TYPE }),
      },
    );
    const rows = json.lists ?? [];
    for (const l of rows) {
      if (String(l.objectTypeId) !== CONTACT_OBJECT_TYPE) continue;
      out.push(toHubSpotList(l));
    }
    if (!json.hasMore || rows.length === 0) break;
    offset = typeof json.offset === "number" ? json.offset : offset + rows.length;
  }
  return out;
}

export async function getList(token: string, listId: string): Promise<HubSpotList | null> {
  try {
    const json = await hsFetch<any>(token, `/crm/v3/lists/${encodeURIComponent(listId)}`);
    const l = json?.list ?? json; // real API wraps: { list: {...} }
    if (!l) return null;
    return { ...toHubSpotList(l), listId: String(l.listId ?? listId) };
  } catch {
    return null;
  }
}

// Every member record id of a list, following the membership cursor.
export async function listMembershipIds(token: string, listId: string, cap: number): Promise<string[]> {
  const ids: string[] = [];
  let after: string | undefined;
  while (ids.length < cap) {
    const qs = new URLSearchParams({ limit: String(PAGE) });
    if (after) qs.set("after", after);
    const json = await hsFetch<{ results?: { recordId?: string }[]; paging?: { next?: { after?: string } } }>(
      token,
      `/crm/v3/lists/${encodeURIComponent(listId)}/memberships?${qs}`,
    );
    for (const r of json.results ?? []) if (r.recordId) ids.push(String(r.recordId));
    after = json.paging?.next?.after;
    if (!after) break;
  }
  return ids.slice(0, cap);
}

// ---- Contacts ----

export interface HubSpotContact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  title: string;
  domain: string;
}

const CONTACT_PROPERTIES = ["firstname", "lastname", "email", "company", "jobtitle"];

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

// Fetch contacts by id (batch read, 100 per call), resolving each
// contact's primary company domain through its company association.
export async function fetchContactsByIds(token: string, ids: string[]): Promise<HubSpotContact[]> {
  const contacts: HubSpotContact[] = [];
  const companyIds = new Set<string>();
  const raw: { id: string; props: Record<string, string>; companyId?: string }[] = [];

  for (const part of chunk(ids, PAGE)) {
    const json = await hsFetch<{ results?: any[] }>(token, "/crm/v3/objects/contacts/batch/read", {
      method: "POST",
      body: JSON.stringify({
        inputs: part.map((id) => ({ id })),
        properties: CONTACT_PROPERTIES,
        associations: ["companies"],
      }),
    });
    for (const r of json.results ?? []) {
      const companyId = r.associations?.companies?.results?.[0]?.id;
      if (companyId) companyIds.add(String(companyId));
      raw.push({ id: String(r.id), props: r.properties ?? {}, companyId: companyId ? String(companyId) : undefined });
    }
  }

  const domains = new Map<string, string>();
  const companyNames = new Map<string, string>();
  for (const part of chunk([...companyIds], PAGE)) {
    const json = await hsFetch<{ results?: any[] }>(token, "/crm/v3/objects/companies/batch/read", {
      method: "POST",
      body: JSON.stringify({ inputs: part.map((id) => ({ id })), properties: ["domain", "name"] }),
    });
    for (const r of json.results ?? []) {
      if (r.properties?.domain) domains.set(String(r.id), String(r.properties.domain));
      if (r.properties?.name) companyNames.set(String(r.id), String(r.properties.name));
    }
  }

  for (const r of raw) {
    contacts.push({
      id: r.id,
      firstName: r.props.firstname ?? "",
      lastName: r.props.lastname ?? "",
      email: r.props.email ?? "",
      company: r.props.company || (r.companyId ? companyNames.get(r.companyId) ?? "" : ""),
      title: r.props.jobtitle ?? "",
      domain: r.companyId ? domains.get(r.companyId) ?? "" : "",
    });
  }
  return contacts;
}

// Match a contact by its email address (the write-back match rule).
export async function findContactByEmail(
  token: string,
  email: string,
): Promise<{ id: string; email: string } | null> {
  const json = await hsFetch<{ results?: any[] }>(token, "/crm/v3/objects/contacts/search", {
    method: "POST",
    body: JSON.stringify({
      filterGroups: [{ filters: [{ propertyName: "email", operator: "EQ", value: email }] }],
      properties: ["email"],
      limit: 1,
    }),
  });
  const hit = json.results?.[0];
  if (!hit) return null;
  return { id: String(hit.id), email: String(hit.properties?.email ?? email) };
}

// ---- Write back ----

// The two custom contact properties Quarry maintains on every contact it
// syncs. Created on first sync when missing; never overwritten in shape.
export const QUARRY_PROPERTIES = {
  emailStatus: "quarry_email_status",
  lastRun: "quarry_last_run",
} as const;

export const QUARRY_EMAIL_STATUS_OPTIONS = ["verified", "invalid", "not_found", "found"] as const;
export type QuarryEmailStatus = (typeof QUARRY_EMAIL_STATUS_OPTIONS)[number];

async function propertyExists(token: string, name: string): Promise<boolean> {
  try {
    await hsFetch(token, `/crm/v3/properties/contacts/${encodeURIComponent(name)}`);
    return true;
  } catch (e) {
    if (e instanceof HubSpotError && e.status === 404) return false;
    throw e;
  }
}

export async function ensureQuarryProperties(token: string): Promise<void> {
  if (!(await propertyExists(token, QUARRY_PROPERTIES.emailStatus))) {
    await hsFetch(token, "/crm/v3/properties/contacts", {
      method: "POST",
      body: JSON.stringify({
        name: QUARRY_PROPERTIES.emailStatus,
        label: "Quarry email status",
        description: "Result of the latest Quarry find / verify run for this contact.",
        groupName: "contactinformation",
        type: "enumeration",
        fieldType: "select",
        options: QUARRY_EMAIL_STATUS_OPTIONS.map((v, i) => ({
          label: v.replace("_", " ").replace(/^./, (c) => c.toUpperCase()),
          value: v,
          displayOrder: i,
          hidden: false,
        })),
      }),
    });
  }
  if (!(await propertyExists(token, QUARRY_PROPERTIES.lastRun))) {
    await hsFetch(token, "/crm/v3/properties/contacts", {
      method: "POST",
      body: JSON.stringify({
        name: QUARRY_PROPERTIES.lastRun,
        label: "Quarry last run",
        description: "Date of the latest Quarry sync for this contact.",
        groupName: "contactinformation",
        type: "date",
        fieldType: "date",
      }),
    });
  }
}

// PATCH one contact's properties.
export async function updateContact(
  token: string,
  contactId: string,
  properties: Record<string, string>,
): Promise<void> {
  await hsFetch(token, `/crm/v3/objects/contacts/${encodeURIComponent(contactId)}`, {
    method: "PATCH",
    body: JSON.stringify({ properties }),
  });
}

// POST a new contact (AUD-276: tables that did not come from HubSpot
// push their rows back too — a row whose email matches no contact
// becomes a new contact instead of being dropped).
export async function createContact(
  token: string,
  properties: Record<string, string>,
): Promise<{ id: string }> {
  const json = await hsFetch<{ id?: string }>(token, "/crm/v3/objects/contacts", {
    method: "POST",
    body: JSON.stringify({ properties }),
  });
  return { id: String(json?.id ?? "") };
}

// ---- Companies (AUD-287 Slice 4b: the Companies shelf pushes to
// HubSpot companies, matched by domain — the same search / create /
// PATCH shape as contacts, on the companies object). ----

// Match a company by its domain (the write-back match rule).
export async function findCompanyByDomain(
  token: string,
  domain: string,
): Promise<{ id: string; domain: string } | null> {
  const json = await hsFetch<{ results?: any[] }>(token, "/crm/v3/objects/companies/search", {
    method: "POST",
    body: JSON.stringify({
      filterGroups: [{ filters: [{ propertyName: "domain", operator: "EQ", value: domain }] }],
      properties: ["domain"],
      limit: 1,
    }),
  });
  const hit = json.results?.[0];
  if (!hit) return null;
  return { id: String(hit.id), domain: String(hit.properties?.domain ?? domain) };
}

// POST a new company.
export async function createCompany(
  token: string,
  properties: Record<string, string>,
): Promise<{ id: string }> {
  const json = await hsFetch<{ id?: string }>(token, "/crm/v3/objects/companies", {
    method: "POST",
    body: JSON.stringify({ properties }),
  });
  return { id: String(json?.id ?? "") };
}

// PATCH one company's properties.
export async function updateCompany(
  token: string,
  companyId: string,
  properties: Record<string, string>,
): Promise<void> {
  await hsFetch(token, `/crm/v3/objects/companies/${encodeURIComponent(companyId)}`, {
    method: "PATCH",
    body: JSON.stringify({ properties }),
  });
}

// ---- Shared push helpers (AUD-287 Slice 4: one implementation, two
// callers — the table sync route and the store sync route build the
// same properties from the same record shapes). These are PURE: they
// make no HTTP calls, so swapping a call site to them cannot change
// what is pushed, only where the code lives. ----

// Base-field properties for a person record: firstname / lastname /
// company / jobtitle / hs_linkedin_url from the record's base fields.
export function contactBaseProps(data: Record<string, any>): Record<string, string> {
  const person = String(data.person ?? "").trim();
  const [firstName, ...restName] = person.split(/\s+/).filter(Boolean);
  const props: Record<string, string> = {};
  if (firstName) props.firstname = firstName;
  if (restName.length) props.lastname = restName.join(" ");
  const company = String(data.company ?? "").trim();
  if (company) props.company = company;
  const title = String(data.title ?? "").trim();
  if (title) props.jobtitle = title;
  const linkedin = String(data.linkedin ?? "").trim();
  if (linkedin.includes("linkedin.com")) props.hs_linkedin_url = linkedin;
  return props;
}

// Base-field properties for a company record: name / domain / industry
// / description / website / linkedin_company_page.
export function companyProps(data: Record<string, any>): Record<string, string> {
  const props: Record<string, string> = {};
  const name = String(data.company ?? "").trim();
  if (name) props.name = name;
  const domain = String(data.domain ?? "").trim();
  if (domain) {
    props.domain = domain;
    props.website = `https://${domain}`;
  }
  const industry = String(data.industry ?? "").trim();
  if (industry) props.industry = industry;
  const description = String(data.description ?? "").trim();
  if (description) props.description = description;
  const linkedin = String(data.linkedin ?? "").trim();
  if (linkedin.includes("linkedin.com")) props.linkedin_company_page = linkedin;
  return props;
}

// The verification/find status a push writes as quarry_email_status:
// a verify result wins over a find result; a row with neither writes
// no quarry_* values. Both callers pass the same cell-result shapes.
export function emailStatusFromResults(
  findRes: unknown,
  verifyRes: unknown,
): QuarryEmailStatus | null {
  let status: QuarryEmailStatus | null = null;
  if (verifyRes && typeof verifyRes === "object") {
    const v = (verifyRes as { status?: unknown }).status;
    if (v === "verified") status = "verified";
    else if (v === "invalid") status = "invalid";
    else if (v === "not_found") status = "not_found";
  }
  if (!status && findRes && typeof findRes === "object") {
    const v = (findRes as { status?: unknown }).status;
    if (v === "found") status = "found";
    else if (v === "not_found") status = "not_found";
  }
  return status;
}

// The quarry_* properties for a status, dated today (UTC) — written
// only when a run produced a status.
export function quarryStatusProps(status: QuarryEmailStatus | null, today: string): Record<string, string> {
  return status
    ? { [QUARRY_PROPERTIES.emailStatus]: status, [QUARRY_PROPERTIES.lastRun]: today }
    : {};
}

// Short content hash (the table route's rowHash, shared so both sync
// routes mean the same thing by "unchanged").
export function contentHash(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

// ---- Knowledge Hub evidence ----
//
// The Hub draft can learn from the customer's own CRM: who their
// contacts are (companies, job titles, industries) is the strongest
// ICP / persona evidence there is. The pull rides the same lists ->
// memberships -> batch/read path as the import, capped so a huge
// portal cannot stall a draft.

export interface HubSpotEvidence {
  contactCount: number;
  companies: { name: string; domain: string; industry: string; location: string }[];
  titles: { title: string; count: number }[];
  industries: string[];
  locations: string[];
}

const EVIDENCE_CONTACT_CAP = 200;

// Total contacts across the account's contact lists, from the list
// sizes alone (one search call) — the cheap "is there anything to
// fold in?" check behind the Knowledge Hub source offer.
export async function hubSpotContactTotal(token: string): Promise<number> {
  const lists = await listContactLists(token);
  let total = 0;
  for (const l of lists) total += l.size ?? 0;
  return total;
}

// Distilled ICP/persona evidence from the account's contacts, or null
// when the account holds no contacts at all (an empty HubSpot
// contributes nothing and the Hub must not claim it did).
export async function fetchHubSpotEvidence(token: string): Promise<HubSpotEvidence | null> {
  const lists = await listContactLists(token);
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const l of lists) {
    if (ids.length >= EVIDENCE_CONTACT_CAP) break;
    const memberIds = await listMembershipIds(token, l.listId, EVIDENCE_CONTACT_CAP - ids.length);
    for (const id of memberIds) {
      if (!seen.has(id)) { seen.add(id); ids.push(id); }
    }
  }
  if (ids.length === 0) return null;

  const raw: { props: Record<string, string>; companyId?: string }[] = [];
  const companyIds = new Set<string>();
  for (const part of chunk(ids, PAGE)) {
    const json = await hsFetch<{ results?: any[] }>(token, "/crm/v3/objects/contacts/batch/read", {
      method: "POST",
      body: JSON.stringify({
        inputs: part.map((id) => ({ id })),
        properties: CONTACT_PROPERTIES,
        associations: ["companies"],
      }),
    });
    for (const r of json.results ?? []) {
      const companyId = r.associations?.companies?.results?.[0]?.id;
      if (companyId) companyIds.add(String(companyId));
      raw.push({ props: r.properties ?? {}, companyId: companyId ? String(companyId) : undefined });
    }
  }
  if (raw.length === 0) return null;

  const companiesById = new Map<string, { name: string; domain: string; industry: string; location: string }>();
  for (const part of chunk([...companyIds], PAGE)) {
    const json = await hsFetch<{ results?: any[] }>(token, "/crm/v3/objects/companies/batch/read", {
      method: "POST",
      body: JSON.stringify({ inputs: part.map((id) => ({ id })), properties: ["domain", "name", "industry", "city", "country"] }),
    });
    for (const r of json.results ?? []) {
      const city = String(r.properties?.city ?? "").trim();
      const country = String(r.properties?.country ?? "").trim();
      companiesById.set(String(r.id), {
        name: String(r.properties?.name ?? ""),
        domain: String(r.properties?.domain ?? ""),
        industry: String(r.properties?.industry ?? ""),
        location: [city, country].filter(Boolean).join(", "),
      });
    }
  }

  const companyMap = new Map<string, { name: string; domain: string; industry: string; location: string }>();
  const titleMap = new Map<string, number>();
  for (const r of raw) {
    const assoc = r.companyId ? companiesById.get(r.companyId) : undefined;
    const name = r.props.company || assoc?.name || "";
    const domain = assoc?.domain ?? "";
    const industry = assoc?.industry ?? "";
    const location = assoc?.location ?? "";
    if (name || domain) {
      const key = (domain || name).toLowerCase();
      const prev = companyMap.get(key);
      companyMap.set(key, {
        name: prev?.name || name,
        domain: prev?.domain || domain,
        industry: prev?.industry || industry,
        location: prev?.location || location,
      });
    }
    const title = (r.props.jobtitle ?? "").trim();
    if (title) titleMap.set(title, (titleMap.get(title) ?? 0) + 1);
  }

  const companies = [...companyMap.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 12);
  const titles = [...titleMap.entries()]
    .map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
    .slice(0, 10);
  const industries = [...new Set(companies.map((c) => c.industry).filter(Boolean))].slice(0, 8);
  const locations = [...new Set(companies.map((c) => c.location).filter(Boolean))].slice(0, 8);
  return { contactCount: raw.length, companies, titles, industries, locations };
}
