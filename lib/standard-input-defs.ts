// ---- Standardized field registry: definitions (pure) ----
//
// The ONE place field keys are defined (hub-input Slice 1). This
// module has no server imports on purpose: the Knowledge Hub editors
// (client components) import the definitions directly, while
// lib/standard-inputs.ts owns the accessor and re-exports everything
// here. A field key defined anywhere else is a bug — see brief §3.3.

export type StandardFieldGroup = "targeting" | "offer" | "booking" | "status" | "data-default";
export type StandardFieldStorage = "icp" | "booking" | "workspace";
export type StandardFieldType = "text" | "list" | "url" | "number" | "bool" | "minutes";
// "never" is stronger than "no": deal size and proof points are
// commercial facts only the user knows — an AI-filled value would
// poison a vendor fit gate / fabricate a case study (brief §1.2).
export type AiPrefill = "yes" | "partial" | "no" | "never";
export type StandardFieldSource =
  | "user" | "website" | "hubspot" | "company-enrich" | "booking" | "default";

export interface StandardFieldDef {
  code: string; // T1…T11 · O1…O6 · B1…B10 · S1…S3 (brief numbering)
  key: string;
  label: string; // plain words — the label every surface uses
  group: StandardFieldGroup;
  storage: StandardFieldStorage;
  type: StandardFieldType;
  why: string; // one line, shown when the booking flow asks for the field
  aiPrefill: AiPrefill;
  defaultValue?: unknown; // standing default (never a placement blocker)
}

// The stored shape of one field's value + provenance (brief §3.2):
// a value, where it came from, when it was written, and when a human
// last stood behind it (null = never human-confirmed).
export interface StandardFieldState {
  value: unknown;
  source: StandardFieldSource | null;
  updatedAt: string | null; // ISO
  confirmedAt: string | null; // ISO; null = never human-confirmed
}

export const STANDARD_FIELDS: StandardFieldDef[] = [
  // ---- Targeting — Hub home: the Ideal Customer Profile section ----
  { code: "T1", key: "industries", label: "Industries", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "The booking team only targets companies in these industries." },
  { code: "T2", key: "locations", label: "Locations", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "The booking team only works these countries and regions." },
  { code: "T3", key: "companySize", label: "Company size", group: "targeting", storage: "icp", type: "text", aiPrefill: "yes",
    why: "Companies outside this size band don't count." },
  { code: "T4", key: "jobTitles", label: "Job titles", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "The titles the booking team aims to get in the room." },
  { code: "T5", key: "seniorityLevels", label: "Seniority", group: "targeting", storage: "icp", type: "list", aiPrefill: "yes",
    why: "Only these seniority levels count as qualified." },
  { code: "T6", key: "suppression", label: "Never contact (suppression list)", group: "targeting", storage: "icp", type: "list", aiPrefill: "partial",
    why: "These companies and people are never contacted — existing customers, open deals, competitors." },
  { code: "T7", key: "disqualifiers", label: "Hard rules — who never counts", group: "targeting", storage: "icp", type: "text", aiPrefill: "no",
    why: "Rules about who never counts — types of business, not names." },
  { code: "T8", key: "buyingSignals", label: "Buying signals / need triggers", group: "targeting", storage: "icp", type: "list", aiPrefill: "partial",
    why: "The signs that count as a real need — hiring, expansion, a trigger event." },
  { code: "T9", key: "businessModel", label: "Business model", group: "targeting", storage: "icp", type: "text", aiPrefill: "no",
    why: "How your target companies make money, e.g. SaaS subscription." },
  { code: "T10", key: "revenueRange", label: "Company revenue range", group: "targeting", storage: "icp", type: "text", aiPrefill: "no",
    why: "Target companies outside this revenue band don't count." },
  { code: "T11", key: "technologies", label: "Technologies they use", group: "targeting", storage: "icp", type: "list", aiPrefill: "no",
    why: "Tools and platforms your target companies already run." },

  // ---- Offer — Hub home: the Company Description section ----
  { code: "O1", key: "whatYouSell", label: "What you sell", group: "offer", storage: "booking", type: "text", aiPrefill: "yes",
    why: "The booking team pitches this — it has to be in your words." },
  { code: "O2", key: "problemSolved", label: "Problem it solves", group: "offer", storage: "booking", type: "text", aiPrefill: "yes",
    why: "The problem your offer removes for the buyer." },
  { code: "O3", key: "dealSize", label: "Typical deal size", group: "offer", storage: "booking", type: "text", aiPrefill: "never",
    why: "Some booking partners only take programs above a deal size — only you know this number." },
  { code: "O4", key: "positioning", label: "Positioning", group: "offer", storage: "booking", type: "text", aiPrefill: "yes",
    why: "How you differ from the alternatives, in one or two lines." },
  { code: "O5", key: "proofPoints", label: "Proof points / case studies", group: "offer", storage: "booking", type: "text", aiPrefill: "never",
    why: "Results you can stand behind — the booking team quotes these, so they must be real." },
  { code: "O6", key: "toneRules", label: "Tone & claims rules", group: "offer", storage: "booking", type: "text", aiPrefill: "no",
    why: "Tone and language for outreach, plus claims that must never be made." },

  // ---- Booking setup — Meetings home: the "Booking setup" area on the Meetings page ----
  { code: "B1", key: "calendarLink", label: "Your booking link", group: "booking", storage: "booking", type: "url", aiPrefill: "no",
    why: "The booking team books straight into your calendar." },
  { code: "B2", key: "hostNameTitle", label: "Meeting host — name & title", group: "booking", storage: "booking", type: "text", aiPrefill: "no",
    why: "The named person prospects will meet, and who outreach speaks for." },
  { code: "B3", key: "hostLinkedin", label: "Host's LinkedIn profile", group: "booking", storage: "booking", type: "url", aiPrefill: "no",
    why: "Some booking partners run outreach through this authorised profile." },
  { code: "B4", key: "hostEmail", label: "Host's email", group: "booking", storage: "booking", type: "text", aiPrefill: "no",
    why: "Booking confirmations are sent here." },
  { code: "B5", key: "meetingLength", label: "Meeting length", group: "booking", storage: "booking", type: "minutes", aiPrefill: "no", defaultValue: 30,
    why: "How long a booked meeting runs, in minutes." },
  { code: "B6", key: "timezoneHours", label: "Timezone & bookable hours", group: "booking", storage: "booking", type: "text", aiPrefill: "partial",
    why: "When meetings may be booked." },
  { code: "B7", key: "meetingCap", label: "Meeting cap (per week)", group: "booking", storage: "booking", type: "number", aiPrefill: "no",
    why: "The most meetings your team can take in a week. Empty means no cap." },
  { code: "B8", key: "salesTeamReady", label: "Sales team ready for calls", group: "booking", storage: "booking", type: "bool", aiPrefill: "no",
    why: "Someone on your team will actually take the calls." },
  { code: "B9", key: "crmDelivery", label: "Send booked meetings to my CRM", group: "booking", storage: "booking", type: "bool", aiPrefill: "no", defaultValue: false,
    why: "Booked meetings also land in your connected CRM." },
  { code: "B10", key: "timingWindow", label: "Timing window", group: "booking", storage: "booking", type: "text", aiPrefill: "no",
    why: "When outreach should run and meetings are wanted. Empty means no window." },

  // ---- Standing statuses and data defaults ----
  { code: "S1", key: "launchApproval", label: "Launch approval (criteria + copy)", group: "status", storage: "booking", type: "text", aiPrefill: "no",
    why: "Your approval of the acceptance criteria — and the outreach copy, when a partner produces it — before a program launches. Written by the booking flow, never typed." },
  { code: "S2", key: "verifyAcceptance", label: "Verification strictness", group: "data-default", storage: "booking", type: "text", aiPrefill: "no",
    why: "Your saved rule for catch-all email addresses on verify runs: count them as valid, or report them separately." },
  { code: "S3", key: "website", label: "Your website", group: "data-default", storage: "workspace", type: "url", aiPrefill: "no",
    why: "The site your Knowledge Hub draft is built from — the pre-fill source, not a vendor input." },
];

export const STANDARD_FIELDS_BY_KEY: Record<string, StandardFieldDef> = Object.fromEntries(
  STANDARD_FIELDS.map((f) => [f.key, f]),
);

// Validate one submitted value for a field. Returns the plain-words
// problem, or null when the value is acceptable. Rules are ours and
// deliberately loose where the brief says so: a booking link (B1/B3)
// must look like an https URL — any https URL is accepted, the check
// only warns when it is not a link at all (brief §1.3 B1). Empty is
// never an error here: emptiness is the matcher's job, not validation's
// (an empty required field blocks at booking; an empty optional field
// is simply unset).
export function validateStandardFieldValue(def: StandardFieldDef, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  switch (def.type) {
    case "url": {
      if (typeof value !== "string") return "That doesn't look like a link.";
      const v = value.trim();
      if (!/^https?:\/\//i.test(v)) return "That doesn't look like a link — paste the full link starting with https://";
      try { new URL(v); return null; } catch { return "That doesn't look like a link."; }
    }
    case "number":
    case "minutes": {
      const n = Number(value);
      if (Number.isNaN(n) || n < 0) return "Enter a number, 0 or more.";
      return null;
    }
    case "bool":
      return typeof value === "boolean" ? null : "Choose yes or no.";
    case "list":
      return Array.isArray(value) && value.every((v) => typeof v === "string") ? null : "Enter a list of values.";
    default:
      return typeof value === "string" ? null : "Enter text.";
  }
}

export function isStandardFieldEmpty(def: StandardFieldDef, value: unknown): boolean {
  switch (def.type) {
    case "list":
      return !Array.isArray(value) || value.every((v) => typeof v !== "string" || v.trim() === "");
    case "bool":
      // A required bool is an attestation (e.g. B8 sales team ready):
      // anything but an explicit yes is unanswered.
      return value !== true;
    case "number":
    case "minutes":
      return value === null || value === undefined || value === "" || Number.isNaN(Number(value));
    default: // text | url
      return typeof value !== "string" || value.trim() === "";
  }
}

