// Guarantee logic for upgrade orders (booked discovery call / held meeting).
//
// State machine (statuses on UpgradeOrder.status):
//   received ──report──▶ in_progress ──report+booking evidence──▶ booked
//   booked ──report: time passed + attendance confirmed──▶ held   (TERMINAL)
//   booked ──report: time passed + attendee absent──▶ no_show
//   no_show ──customer choice "replace"──▶ in_progress (new SLA, re-book)
//   no_show ──customer choice "refund"──▶ refunded                 (TERMINAL, credits back when a charge was taken)
//   received|in_progress|booked ──report failed + reason──▶ failed (TERMINAL, charge already taken is auto-refunded)
//
// Rules enforced here and in the API routes:
//  - Every order stores the customer's acceptance definition from intake.
//  - Booking evidence is validated against BOTH the source-table row and the
//    definition; a mismatch cannot be marked booked (and therefore not held).
//  - Booked ≠ held: the credit charge is final at "booked" for a booked
//    discovery call and only at "held" for a held qualified meeting. The
//    7-day dispute window runs from the HELD timestamp.
//  - Exclusion list is enforced at order creation.
//  - Duplicate protection: no two OPEN orders for the same contact + type in
//    a workspace; a contact already delivered as a HELD meeting to this
//    workspace cannot be sold another held meeting.

export interface AcceptanceDefinition {
  titles: string[]; // target job titles (empty = any)
  seniority: string[]; // target seniority values (empty = any)
  companySize: string; // e.g. "11-50" (empty = any)
  industry: string; // empty = any
  geography: string; // empty = any
  exclusions: string[]; // names / companies / domains / emails that must never be contacted
  calendarLink: string; // customer's booking calendar
  // Hub-input Slice 3 (snapshot v2): the routed outcome vendor's key
  // (OWNER-SIDE ONLY — the customer never sees a vendor's name), the
  // registry fields this placement confirmed, and the frozen copy of
  // the routed vendor's required-input package the brief is generated
  // from. Absent on v1 snapshots (placed before Slice 3), which stay
  // fully valid — parseDefinition tolerates both shapes.
  vendorKey?: string;
  confirmedFieldKeys?: string[];
  inputs?: Record<string, unknown>;
  snapshotVersion?: number;
}

export const EMPTY_DEFINITION: AcceptanceDefinition = {
  titles: [], seniority: [], companySize: "", industry: "", geography: "",
  exclusions: [], calendarLink: "",
};

export function parseDefinition(json: string | null | undefined): AcceptanceDefinition {
  try {
    const v = JSON.parse(json || "{}");
    const def: AcceptanceDefinition = {
      titles: Array.isArray(v.titles) ? v.titles.map(String) : [],
      seniority: Array.isArray(v.seniority) ? v.seniority.map(String) : [],
      companySize: String(v.companySize ?? ""),
      industry: String(v.industry ?? ""),
      geography: String(v.geography ?? ""),
      exclusions: Array.isArray(v.exclusions) ? v.exclusions.map(String) : [],
      calendarLink: String(v.calendarLink ?? ""),
    };
    // Snapshot-v2 keys (Slice 3): read tolerantly, present only when
    // the stored snapshot actually carries them.
    if (typeof v.vendorKey === "string" && v.vendorKey) def.vendorKey = v.vendorKey;
    if (Array.isArray(v.confirmedFieldKeys)) def.confirmedFieldKeys = v.confirmedFieldKeys.map(String);
    if (v.inputs && typeof v.inputs === "object" && !Array.isArray(v.inputs)) def.inputs = v.inputs as Record<string, unknown>;
    if (typeof v.snapshotVersion === "number") def.snapshotVersion = v.snapshotVersion;
    return def;
  } catch {
    return { ...EMPTY_DEFINITION };
  }
}

// Assemble the order snapshot from the standardized registry at
// placement (hub-input brief §3.5): the acceptance criteria are the
// registry's targeting fields, the brief package is the routed
// vendor's required-input set frozen at its placed values, and the
// routed vendor + the fields this placement confirmed ride along.
// The registry stays the living copy; this snapshot never changes
// afterwards, so a later Hub edit cannot rewrite what a placed
// order promised.
export function definitionFromInputs(
  fields: Record<string, { value: unknown }>,
  vendorKey: string,
  requiredKeys: string[],
): AcceptanceDefinition {
  const str = (k: string): string => (typeof fields[k]?.value === "string" ? (fields[k].value as string) : "");
  const list = (k: string): string[] =>
    Array.isArray(fields[k]?.value) ? (fields[k].value as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const inputs: Record<string, unknown> = {};
  for (const k of requiredKeys) inputs[k] = fields[k]?.value ?? null;
  return {
    titles: list("jobTitles"),
    seniority: list("seniorityLevels"),
    companySize: str("companySize"),
    industry: list("industries").join(", "),
    geography: list("locations").join(", "),
    exclusions: list("suppression"),
    calendarLink: str("calendarLink"),
    vendorKey,
    confirmedFieldKeys: [...requiredKeys],
    inputs,
    snapshotVersion: 2,
  };
}

export function norm(s: unknown): string {
  return String(s ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}

export function contactKeyOf(personName: string, companyName: string): string {
  return `${norm(personName)}@${norm(companyName)}`;
}

export const OPEN_STATUSES = ["received", "in_progress", "booked", "no_show"];
export const TERMINAL_STATUSES = ["held", "refunded", "failed"];

// Is this contact on the customer's exclusion list? Matches against the
// contact's name, company, domain, or any email already found for the row.
export function exclusionHit(def: AcceptanceDefinition, row: Record<string, any>): string | null {
  if (def.exclusions.length === 0) return null;
  const haystacks = [row.person, row.name, row.company, row.domain]
    .filter(Boolean).map(norm);
  for (const c of Object.values(row)) {
    if (c && typeof c === "object" && typeof c.value === "string" && c.value.includes("@")) {
      haystacks.push(norm(c.value));
    }
  }
  for (const exRaw of def.exclusions) {
    const ex = norm(exRaw);
    if (!ex) continue;
    if (haystacks.some((h) => h === ex || h.includes(ex) || ex.includes(h))) {
      return `Contact is on the exclusion list (“${exRaw}”)`;
    }
  }
  return null;
}

export interface BookingEvidence {
  scheduledAt?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  attendeeTitle?: string;
  attendeeCompany?: string;
  meetingLink?: string; // meeting link OR calendar-invite reference
  supplier?: string;
  inviteAccepted?: boolean;
  attendanceConfirmed?: boolean;
}

// Fields that must exist before an order can move to "booked".
export function missingBookingEvidence(ev: BookingEvidence): string[] {
  const missing: string[] = [];
  if (!ev.scheduledAt) missing.push("scheduled date-time");
  if (!ev.attendeeName) missing.push("attendee name");
  if (!ev.attendeeEmail) missing.push("attendee work email");
  if (!ev.attendeeTitle) missing.push("attendee title");
  if (!ev.attendeeCompany) missing.push("attendee company");
  if (!ev.meetingLink) missing.push("meeting link or calendar-invite reference");
  if (!ev.supplier) missing.push("supplier used");
  if (ev.inviteAccepted !== true) missing.push("invite accepted confirmation");
  return missing;
}

const FREE_MAIL = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "aol.com"];

// Validate booking evidence against the source row AND the definition.
// Returns a list of human-readable mismatch reasons; empty = valid.
export function validateEvidence(
  def: AcceptanceDefinition,
  row: Record<string, any> | null,
  ev: BookingEvidence,
): string[] {
  const errors: string[] = [];
  if (row) {
    const rowPerson = row.person || row.name;
    if (rowPerson && norm(ev.attendeeName) !== norm(rowPerson)) {
      errors.push(`Attendee name “${ev.attendeeName}” does not match the table row (“${rowPerson}”)`);
    }
    if (row.company && norm(ev.attendeeCompany) !== norm(row.company)) {
      errors.push(`Attendee company “${ev.attendeeCompany}” does not match the table row (“${row.company}”)`);
    }
    if (row.title && norm(ev.attendeeTitle) !== norm(row.title) && !def.titles.some((t) => norm(t) === norm(ev.attendeeTitle))) {
      errors.push(`Attendee title “${ev.attendeeTitle}” does not match the table row (“${row.title}”) or the definition titles`);
    }
    // If an email was already found for this row, the booking must use it.
    let foundEmail: string | null = typeof row.email === "string" ? row.email : null;
    for (const c of Object.values(row)) {
      if (c && typeof c === "object" && c.status === "found" && typeof c.value === "string" && c.value.includes("@")) {
        foundEmail = c.value;
      }
    }
    if (foundEmail && norm(ev.attendeeEmail) !== norm(foundEmail)) {
      errors.push(`Attendee email “${ev.attendeeEmail}” does not match the email found for this row (“${foundEmail}”)`);
    }
    if (!foundEmail && row.domain) {
      const emailDomain = norm(ev.attendeeEmail).split("@")[1] ?? "";
      if (emailDomain && emailDomain !== norm(row.domain)) {
        errors.push(`Attendee email domain “${emailDomain}” does not match the company domain (“${row.domain}”)`);
      }
    }
    // Definition checks against the row's own attributes.
    if (def.seniority.length > 0 && row.seniority && !def.seniority.some((s) => norm(s) === norm(row.seniority))) {
      errors.push(`Row seniority “${row.seniority}” is outside the definition (${def.seniority.join(", ")})`);
    }
    if (def.industry && row.industry && !norm(row.industry).includes(norm(def.industry)) && !norm(def.industry).includes(norm(row.industry))) {
      errors.push(`Row industry “${row.industry}” is outside the definition (“${def.industry}”)`);
    }
    if (def.companySize && row.size && norm(row.size) !== norm(def.companySize)) {
      errors.push(`Row company size “${row.size}” is outside the definition (“${def.companySize}”)`);
    }
    if (def.geography && row.location && !norm(row.location).includes(norm(def.geography))) {
      errors.push(`Row location “${row.location}” is outside the definition geography (“${def.geography}”)`);
    }
  }
  const emailDomain = norm(ev.attendeeEmail).split("@")[1] ?? "";
  if (emailDomain && FREE_MAIL.includes(emailDomain)) {
    errors.push(`Attendee email must be a work email - “${emailDomain}” is a free-mail domain`);
  }
  return errors;
}

// Allowed operator-report transitions (from → [to]).
export const REPORT_TRANSITIONS: Record<string, string[]> = {
  received: ["in_progress", "booked", "failed"],
  in_progress: ["booked", "failed"],
  booked: ["held", "no_show", "failed"],
  no_show: [], // only the customer can resolve a no-show (replace / refund)
  held: [],
  refunded: [],
  failed: [],
};
