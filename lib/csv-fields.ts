// CSV column mapping (AUD-324) — shared by the CSV import route
// (server) and the mapping screen (browser). PURE module: no prisma,
// no server imports — safe in the browser bundle.
//
// A mapping value is a target base-field key, the literal "custom"
// (keep the column under a slug of its own header name), or null
// (do not import the column). The server's legacy auto-map is
// exactly mapHeader(); the mapping screen only suggests it.

// Map common CSV headers onto the platform's base fields; unknown
// headers keep a slug of their own name so no data is lost.
export const HEADER_MAP: Record<string, string> = {
  company: "company", companyname: "company", organisation: "company", organization: "company",
  domain: "domain", website: "domain", url: "domain",
  industry: "industry", size: "size", companysize: "size", employees: "size",
  location: "location", city: "location", country: "location",
  type: "type", companytype: "type", description: "description",
  name: "person", fullname: "person", person: "person", contact: "person",
  title: "title", jobtitle: "title", seniority: "seniority",
  linkedin: "linkedin", linkedinurl: "linkedin",
  email: "email",
};

export function slugHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// The legacy auto-map: a known header → its base field, anything else
// → "custom" (keep as its own column).
export function suggestTarget(h: string): string {
  const slug = slugHeader(h);
  return HEADER_MAP[slug] ?? "custom";
}

// The pre-mapping auto-map the server has always run.
export function mapHeader(h: string): string {
  const slug = slugHeader(h);
  return HEADER_MAP[slug] ?? (slug || "field");
}

// Every field a CSV column can be mapped to, in the order the mapping
// screen lists them. "phone" is a real table-row field (rows carry any
// base key); the store keeps only its canonical fields, so the store
// destinations filter this list (see below).
export const CSV_TARGET_FIELDS: Array<{ key: string; label: string }> = [
  { key: "company", label: "Company" },
  { key: "domain", label: "Domain" },
  { key: "industry", label: "Industry" },
  { key: "size", label: "Company size" },
  { key: "location", label: "Location" },
  { key: "type", label: "Company type" },
  { key: "description", label: "Description" },
  { key: "person", label: "Person name" },
  { key: "title", label: "Job title" },
  { key: "seniority", label: "Seniority" },
  { key: "linkedin", label: "LinkedIn URL" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
];

export const CSV_TARGET_KEYS = new Set(CSV_TARGET_FIELDS.map((f) => f.key));

// The store canonicalises records (lib/store-shared.ts): only these
// fields survive a save into the People / Companies shelf. The mapping
// screen offers exactly these (plus "Do not import") on a store
// destination, so it never offers a mapping the store would silently drop.
export const PERSON_STORE_TARGETS = ["person", "title", "seniority", "company", "domain", "location", "linkedin", "email"];
export const COMPANY_STORE_TARGETS = ["company", "domain", "industry", "size", "location", "type", "description", "linkedin"];

export function allowedTargets(destination: "table" | "person" | "company"): string[] {
  if (destination === "person") return PERSON_STORE_TARGETS;
  if (destination === "company") return COMPANY_STORE_TARGETS;
  return CSV_TARGET_FIELDS.map((f) => f.key);
}

// The suggestion for one header on one destination: a store destination
// cannot keep a column as its own field, so an unknown header suggests
// "Do not import" there instead of "custom".
export function suggestTargetFor(h: string, destination: "table" | "person" | "company"): string | null {
  const s = suggestTarget(h);
  if (destination === "table") return s;
  if (s === "custom") return null;
  return allowedTargets(destination).includes(s) ? s : null;
}
