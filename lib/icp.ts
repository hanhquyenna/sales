// ICP scoring (Knowledge Hub > ICP).
//
// HubSpot-style points rules: each rule is field + operator + values, and
// adds or subtracts points when it matches. The total is clamped to
// [0, limit] and mapped to a band (High / Medium / Low). The same score
// sorts the Calls queue and shows on every meeting with the rules that
// matched ("why 92").
//
// Defaults come from the workspace's targeting fields (aiIcpFields: job
// titles, company size, locations, industries), so a new workspace has a
// working score without typing anything.

export type IcpField = "job_title" | "seniority" | "employees" | "country" | "industry" | "company" | "email_domain";
export type IcpOp = "contains_any" | "is_any" | "is_between" | "not_contains_any";

export interface IcpRule {
  id: string;
  field: IcpField;
  op: IcpOp;
  values: string[]; // is_between: [min, max]
  action: "add" | "subtract";
  points: number;
}

export interface IcpConfig {
  target: "people" | "companies";
  describe: string;
  limit: number;
  bands: { high: number; medium: number }; // High >= high, Medium >= medium, else Low
  rules: IcpRule[];
}

export const ICP_FIELDS: { key: IcpField; label: string; ops: IcpOp[] }[] = [
  { key: "job_title", label: "Job title", ops: ["contains_any", "not_contains_any"] },
  { key: "seniority", label: "Seniority", ops: ["is_any"] },
  { key: "employees", label: "Employees", ops: ["is_between"] },
  { key: "country", label: "Country", ops: ["is_any"] },
  { key: "industry", label: "Industry", ops: ["is_any", "contains_any"] },
  { key: "company", label: "Company", ops: ["contains_any", "not_contains_any"] },
  { key: "email_domain", label: "Email domain", ops: ["is_any"] },
];

export const ICP_OP_LABEL: Record<IcpOp, string> = {
  contains_any: "contains any of",
  not_contains_any: "doesn't contain",
  is_any: "is any of",
  is_between: "is between",
};

export const DEFAULT_BANDS = { high: 70, medium: 40 };

/** A person or company as the scorer sees it. Missing fields never match. */
export interface IcpSubject {
  jobTitle?: string;
  seniority?: string;
  employees?: number | string | null;
  country?: string;
  industry?: string;
  company?: string;
  email?: string;
}

export interface IcpMatch {
  rule: IcpRule;
  matched: boolean;
  points: number; // signed contribution (0 when not matched)
  label: string; // "Job title contains Operations"
}

export interface IcpResult {
  score: number;
  band: "High" | "Medium" | "Low";
  matches: IcpMatch[];
}

const norm = (s: unknown) => String(s ?? "").trim().toLowerCase();

function parseEmployees(v: IcpSubject["employees"]): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  // "51-200", "120", "1,001-5,000", "10K+"
  const m = String(v).replace(/,/g, "").match(/(\d+(?:\.\d+)?)(k)?/i);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (m[2]) n *= 1000;
  const r = String(v).replace(/,/g, "").match(/(\d+)\s*-\s*(\d+)/);
  if (r) n = (parseInt(r[1], 10) + parseInt(r[2], 10)) / 2;
  return n;
}

function subjectValue(s: IcpSubject, f: IcpField): string {
  switch (f) {
    case "job_title": return s.jobTitle ?? "";
    case "seniority": return s.seniority ?? "";
    case "country": return s.country ?? "";
    case "industry": return s.industry ?? "";
    case "company": return s.company ?? "";
    case "email_domain": return (s.email ?? "").split("@")[1] ?? "";
    default: return "";
  }
}

// Country aliases so "UK" matches "United Kingdom" and the reverse.
const COUNTRY_ALIASES: Record<string, string[]> = {
  "united kingdom": ["uk", "gb", "great britain", "england", "scotland", "wales", "northern ireland"],
  netherlands: ["nl", "the netherlands", "holland"],
  "united states": ["us", "usa", "united states of america"],
  germany: ["de", "deutschland"],
};
function countryEq(a: string, b: string): boolean {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  for (const [k, al] of Object.entries(COUNTRY_ALIASES)) {
    const all = [k, ...al];
    if (all.includes(x) && all.includes(y)) return true;
  }
  return false;
}

export function ruleMatches(rule: IcpRule, s: IcpSubject): boolean {
  const vals = rule.values.map(norm).filter(Boolean);
  if (rule.field === "employees") {
    const n = parseEmployees(s.employees);
    if (n == null) return false;
    const lo = parseFloat(rule.values[0] ?? "");
    const hi = parseFloat(rule.values[1] ?? "");
    return (Number.isNaN(lo) || n >= lo) && (Number.isNaN(hi) || n <= hi);
  }
  const v = norm(subjectValue(s, rule.field));
  if (!v || vals.length === 0) return false;
  switch (rule.op) {
    case "contains_any": return vals.some((x) => v.includes(x));
    case "not_contains_any": return !vals.some((x) => v.includes(x));
    case "is_any":
      if (rule.field === "country") {
        // "Leeds, England, United Kingdom" -> try every comma part
        const parts = [v, ...v.split(",").map((p) => p.trim()).filter(Boolean)];
        return vals.some((x) => parts.some((p) => countryEq(x, p)));
      }
      return vals.some((x) => x === v || v.includes(x));
    default: return false;
  }
}

export function ruleLabel(r: IcpRule): string {
  const f = ICP_FIELDS.find((x) => x.key === r.field)?.label ?? r.field;
  if (r.op === "is_between") return `${f} ${r.values[0] ?? "?"} to ${r.values[1] ?? "?"}`;
  return `${f} ${ICP_OP_LABEL[r.op]} ${r.values.filter(Boolean).join(", ")}`;
}

export function bandOf(score: number, bands = DEFAULT_BANDS): IcpResult["band"] {
  return score >= bands.high ? "High" : score >= bands.medium ? "Medium" : "Low";
}

export const BAND_COLOR: Record<IcpResult["band"], string> = { High: "#16a34a", Medium: "#d97706", Low: "#dc2626" };

export function scoreSubject(cfg: IcpConfig, s: IcpSubject): IcpResult {
  let total = 0;
  const matches: IcpMatch[] = cfg.rules.map((rule) => {
    const matched = ruleMatches(rule, s);
    const pts = matched ? (rule.action === "subtract" ? -Math.abs(rule.points) : Math.abs(rule.points)) : 0;
    total += pts;
    return { rule, matched, points: pts, label: ruleLabel(rule) };
  });
  const score = Math.max(0, Math.min(cfg.limit || 100, Math.round(total)));
  return { score, band: bandOf(score, cfg.bands), matches };
}

let seq = 0;
const rid = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`;

interface TargetingLike {
  jobTitles?: string[];
  companySize?: string;
  locations?: string[];
  industries?: string[];
}

/** Defaults from the workspace's targeting fields (the order they placed). */
export function defaultIcpConfig(t: TargetingLike | null | undefined): IcpConfig {
  const rules: IcpRule[] = [];
  const titles = (t?.jobTitles ?? []).filter(Boolean);
  if (titles.length) rules.push({ id: rid(), field: "job_title", op: "contains_any", values: titles, action: "add", points: 40 });
  const size = String(t?.companySize ?? "").replace(/,/g, "");
  const r = size.match(/(\d+)\s*-\s*(\d+)/);
  if (r) rules.push({ id: rid(), field: "employees", op: "is_between", values: [r[1], r[2]], action: "add", points: 30 });
  const locs = (t?.locations ?? []).filter(Boolean);
  if (locs.length) rules.push({ id: rid(), field: "country", op: "is_any", values: locs, action: "add", points: 22 });
  const inds = (t?.industries ?? []).filter(Boolean);
  if (inds.length) rules.push({ id: rid(), field: "industry", op: "is_any", values: inds, action: "add", points: 8 });
  rules.push({ id: rid(), field: "job_title", op: "contains_any", values: ["Intern", "Assistant"], action: "subtract", points: 20 });
  return { target: "people", describe: "", limit: 100, bands: { ...DEFAULT_BANDS }, rules };
}

export function parseIcpConfig(raw: string | null | undefined, targeting?: TargetingLike | null): IcpConfig {
  try {
    const v = JSON.parse(raw || "null");
    if (v && Array.isArray(v.rules)) {
      return {
        target: v.target === "companies" ? "companies" : "people",
        describe: String(v.describe ?? ""),
        limit: Number(v.limit) > 0 ? Number(v.limit) : 100,
        bands: {
          high: Number(v.bands?.high ?? DEFAULT_BANDS.high),
          medium: Number(v.bands?.medium ?? DEFAULT_BANDS.medium),
        },
        rules: v.rules
          .filter((r: unknown) => r && typeof r === "object")
          .map((r: Record<string, unknown>) => ({
            id: String(r.id ?? rid()),
            field: (ICP_FIELDS.some((f) => f.key === r.field) ? r.field : "job_title") as IcpField,
            op: (["contains_any", "not_contains_any", "is_any", "is_between"].includes(String(r.op)) ? r.op : "contains_any") as IcpOp,
            values: Array.isArray(r.values) ? r.values.map(String) : [],
            action: r.action === "subtract" ? "subtract" : "add",
            points: Math.abs(Number(r.points) || 0),
          })),
      };
    }
  } catch {
    /* fall through to defaults */
  }
  return defaultIcpConfig(targeting);
}

/** Build a subject from a table row's data JSON (keys vary by source). */
export function subjectFromRow(data: Record<string, unknown>): IcpSubject {
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = data[k];
      if (v != null && String(v).trim() !== "") return String(v);
    }
    return "";
  };
  return {
    jobTitle: pick("title", "jobTitle", "job_title", "Job Title", "Title"),
    seniority: pick("seniority", "Seniority"),
    employees: pick("employees", "employeeCount", "size", "companySize", "company_size", "Employees", "Company Size"),
    country: pick("country", "location", "Country", "Location"),
    industry: pick("industry", "Industry"),
    company: pick("company", "companyName", "company_name", "Company", "Company Name"),
    email: pick("email", "workEmail", "Email", "Work Email"),
  };
}

/** Display name for a table row ("person" on people tables). */
export function nameFromRow(data: Record<string, unknown>): string {
  for (const k of ["person", "name", "fullName", "full_name", "Name", "Full Name"]) {
    const v = data[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  const first = String(data.firstName ?? data.first_name ?? "").trim();
  const last = String(data.lastName ?? data.last_name ?? "").trim();
  return [first, last].filter(Boolean).join(" ");
}

// ---- "✦ Make rules": one sentence in, rules out (deterministic) ----

const ROLE_WORDS: Record<string, string> = {
  operations: "Operations", ops: "Operations", procurement: "Procurement", purchasing: "Purchasing",
  sales: "Sales", marketing: "Marketing", finance: "Finance", hr: "HR", people: "People",
  engineering: "Engineering", estimating: "Estimating", commercial: "Commercial", supply: "Supply chain",
  logistics: "Logistics", it: "IT", technology: "Technology", product: "Product", growth: "Growth",
  projects: "Projects", project: "Projects", construction: "Construction", site: "Site", facilities: "Facilities",
  maintenance: "Maintenance", quality: "Quality", safety: "Safety", talent: "Talent", recruitment: "Recruitment",
  revenue: "Revenue", business: "Business development", customer: "Customer success", design: "Design",
};
const ROLE_NOUN = "(?:heads?|directors?|managers?|leads?|vps?|vice presidents?|chiefs?)";
const EXEC_TITLES: [RegExp, string][] = [
  [/\bceos?\b/i, "CEO"], [/\bcfos?\b/i, "CFO"], [/\bcoos?\b/i, "COO"], [/\bctos?\b/i, "CTO"],
  [/\bcros?\b/i, "CRO"], [/\bcmos?\b/i, "CMO"], [/\bfounders?\b/i, "Founder"], [/\bowners?\b/i, "Owner"],
  [/\bmanaging directors?\b/i, "Managing Director"], [/\bpartners?\b/i, "Partner"],
];

const COUNTRY_WORDS: [RegExp, string][] = [
  [/\b(?:UK|U\.K\.|GB)\b/, "UK"], [/\b(?:united kingdom|great britain|britain|british|england|english|scotland|scottish|wales|welsh)\b/i, "UK"],
  [/\b(?:NL)\b/, "Netherlands"], [/\b(?:netherlands|dutch|holland)\b/i, "Netherlands"],
  [/\b(?:US|USA|U\.S\.)\b/, "US"], [/\b(?:united states|american)\b/i, "US"],
  [/\b(?:germany|german)\b/i, "Germany"], [/\b(?:france|french)\b/i, "France"],
  [/\b(?:ireland|irish)\b/i, "Ireland"], [/\b(?:belgium|belgian)\b/i, "Belgium"],
  [/\b(?:spain|spanish)\b/i, "Spain"], [/\b(?:italy|italian)\b/i, "Italy"],
  [/\b(?:sweden|swedish)\b/i, "Sweden"], [/\b(?:denmark|danish)\b/i, "Denmark"],
  [/\b(?:norway|norwegian)\b/i, "Norway"], [/\b(?:canada|canadian)\b/i, "Canada"],
  [/\b(?:australia|australian)\b/i, "Australia"], [/\b(?:poland|polish)\b/i, "Poland"],
  [/\b(?:switzerland|swiss)\b/i, "Switzerland"], [/\b(?:austria|austrian)\b/i, "Austria"],
];

const INDUSTRY_WORDS: [RegExp, string][] = [
  [/\bconstruction\b/i, "Construction"], [/\bmechanical\b/i, "Mechanical"], [/\belectrical\b/i, "Electrical"],
  [/\bengineering\b/i, "Engineering"], [/\blogistics?\b/i, "Logistics"], [/\bmanufactur\w*/i, "Manufacturing"],
  [/\bsaas\b/i, "SaaS"], [/\bsoftware\b/i, "Software"], [/\brecruit\w*/i, "Recruitment"],
  [/\bcivils?\b|\bcivil engineering\b/i, "Civils"], [/\bfabricat\w*/i, "Fabrication"],
  [/\bplant hire\b/i, "Plant hire"], [/\bhealthcare\b/i, "Healthcare"], [/\bretail\b/i, "Retail"],
  [/\bhospitality\b/i, "Hospitality"], [/\binsurance\b/i, "Insurance"], [/\blegal\b|\blaw firms?\b/i, "Legal"],
  [/\breal estate\b|\bproperty\b/i, "Real estate"], [/\benergy\b/i, "Energy"], [/\butilit\w*/i, "Utilities"],
  [/\btransport\w*/i, "Transport"], [/\beducation\b/i, "Education"], [/\bfintech\b/i, "Fintech"],
  [/\becommerce\b|\be-commerce\b/i, "Ecommerce"], [/\bfacilities management\b/i, "Facilities management"],
];

const num = (s: string) => {
  const t = s.replace(/,/g, "").toLowerCase();
  const n = parseFloat(t);
  return Number.isNaN(n) ? "" : String(t.endsWith("k") ? n * 1000 : n);
};

/**
 * Turn a plain description ("UK and Dutch construction firms, 50 to 500
 * employees. Heads of operations.") into rules: job titles, employee
 * range, countries and industries, plus the usual Intern/Assistant
 * subtraction. Fields the sentence doesn't mention get no rule.
 */
export function rulesFromDescription(text: string): IcpRule[] {
  let rest = ` ${String(text ?? "")} `;
  const titles: string[] = [];
  const addTitle = (t: string) => { if (t && !titles.includes(t)) titles.push(t); };

  // "Heads of operations and procurement", "directors of sales & marketing"
  const ofRe = new RegExp(`\\b${ROLE_NOUN}\\s+of\\s+([a-z ,&/]+?)(?=[.;:!?)]|\\s+(?:at|in|for|with|who|from)\\b|$)`, "gi");
  rest = rest.replace(ofRe, (_m, grp: string) => {
    for (const part of grp.split(/\s*(?:,|&|\/|\band\b|\bor\b)\s*/i)) {
      const w = part.trim().toLowerCase();
      if (!w) continue;
      addTitle(ROLE_WORDS[w] ?? ROLE_WORDS[w.split(/\s+/)[0]] ?? w.replace(/\b\w/g, (c) => c.toUpperCase()));
    }
    return " ";
  });
  // "operations managers", "procurement directors", "head of ops"
  const wordRe = new RegExp(`\\b([a-z]+)\\s+${ROLE_NOUN}\\b`, "gi");
  rest = rest.replace(wordRe, (m, w: string) => {
    const t = ROLE_WORDS[w.toLowerCase()];
    if (!t) return m;
    addTitle(t);
    return " ";
  });
  for (const [re, t] of EXEC_TITLES) {
    if (re.test(rest)) { addTitle(t); rest = rest.replace(new RegExp(re.source, "gi"), " "); }
  }

  // Employees: "50 to 500 employees", "50-500 staff", "employees 50-500",
  // "over 50 employees", "under 200 staff", "50+ employees".
  let emp: [string, string] | null = null;
  const unit = "(?:employees|staff|people|headcount|fte)";
  const range = rest.match(new RegExp(`(?:between\\s+)?(\\d[\\d,]*k?)\\s*(?:to|-|–|—|and)\\s*(\\d[\\d,]*k?)\\s*\\+?\\s*${unit}`, "i"))
    ?? rest.match(new RegExp(`${unit}\\s*(?:of|between|:)?\\s*(\\d[\\d,]*k?)\\s*(?:to|-|–|—|and)\\s*(\\d[\\d,]*k?)`, "i"));
  if (range) emp = [num(range[1]), num(range[2])];
  else {
    const over = rest.match(new RegExp(`(?:over|more than|at least|above|\\b)(\\d[\\d,]*k?)\\s*\\+\\s*${unit}|(?:over|more than|at least|above)\\s+(\\d[\\d,]*k?)\\s*${unit}`, "i"));
    const under = rest.match(new RegExp(`(?:under|less than|fewer than|up to|below)\\s+(\\d[\\d,]*k?)\\s*${unit}`, "i"));
    if (over) emp = [num(over[1] ?? over[2]), ""];
    else if (under) emp = ["", num(under[1])];
  }

  const countries: string[] = [];
  for (const [re, c] of COUNTRY_WORDS) if (re.test(rest) && !countries.includes(c)) countries.push(c);
  const industries: string[] = [];
  for (const [re, i] of INDUSTRY_WORDS) if (re.test(rest) && !industries.includes(i)) industries.push(i);

  const rules: IcpRule[] = [];
  if (titles.length) rules.push({ id: rid(), field: "job_title", op: "contains_any", values: titles, action: "add", points: 40 });
  if (emp) rules.push({ id: rid(), field: "employees", op: "is_between", values: emp, action: "add", points: 30 });
  if (countries.length) rules.push({ id: rid(), field: "country", op: "is_any", values: countries, action: "add", points: 22 });
  if (industries.length) rules.push({ id: rid(), field: "industry", op: "is_any", values: industries, action: "add", points: 8 });
  if (rules.length) rules.push({ id: rid(), field: "job_title", op: "contains_any", values: ["Intern", "Assistant"], action: "subtract", points: 20 });
  return rules;
}
