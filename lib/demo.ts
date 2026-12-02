// Fictional demo data generators. Every record here is invented for the demo
// table / find previews and is labelled as demo in the UI.

import { REVENUE_RANGES } from "./find-fields";

export interface DemoRow {
  [k: string]: string;
}

const UK_COMPANIES: Array<[string, string, string, string]> = [
  // company, domain, industry, location
  ["Northgate Engineering Ltd", "northgateengineering.co.uk", "Engineering", "Manchester, North West"],
  ["Pennine Construction Group", "pennineconstruction.co.uk", "Construction", "Leeds, Yorkshire"],
  ["Forge & Beam Structures", "forgeandbeam.co.uk", "Construction", "Sheffield, Yorkshire"],
  ["Midland Precision Works", "midlandprecision.co.uk", "Engineering", "Birmingham, West Midlands"],
  ["Atlas Civils Ltd", "atlascivils.co.uk", "Construction", "Liverpool, North West"],
  ["Ridgeway Mechanical Services", "ridgewaymechanical.co.uk", "Engineering", "Wolverhampton, West Midlands"],
  ["Harbourline Building Co", "harbourlinebuilding.co.uk", "Construction", "Blackpool, North West"],
  ["Vector Fabrication Ltd", "vectorfabrication.co.uk", "Engineering", "Coventry, West Midlands"],
  ["Summit Plant Hire Group", "summitplanthire.co.uk", "Construction", "Preston, North West"],
  ["Coregrid Utilities Ltd", "coregridutilities.co.uk", "Engineering", "Stoke-on-Trent, West Midlands"],
];

const PEOPLE: Array<[string, string, string]> = [
  // name, title, seniority
  ["Sarah Whitfield", "HR Director", "Director"],
  ["James O'Connell", "Hiring Manager", "Manager"],
  ["Priya Kaur", "Head of People", "Head"],
  ["Tom Ellery", "Operations Director", "Director"],
  ["Laura Baines", "Talent Acquisition Manager", "Manager"],
  ["Mark Donnelly", "Managing Director", "C-suite"],
  ["Emma Sutcliffe", "HR Manager", "Manager"],
  ["David Anwar", "Commercial Director", "Director"],
  ["Katie Rowland", "People Partner", "Manager"],
  ["Chris Fallon", "Owner", "Owner"],
];

const SIZES = ["11-50", "51-200", "11-50", "51-200", "201-500"];

// LAND-43: founded years for the preview rows' internal `founded`
// attribute (see previewBase) — the rotation spans every threshold the
// Find Companies "Year founded" options offer (After 2020/2015/2010/
// 2000/1990, Before 1990), so each option selects a distinct, proper
// subset of the preview set.
const FOUNDED_YEARS = [1985, 1996, 2004, 2009, 2013, 2017, 2021, 2023];

// Extra fictional records used only by the Find previews, so a 12-row
// preview never repeats a company or person (checker round 1, fix 9).
const PREVIEW_EXTRA: Array<[string, string, string, string, string, string, string]> = [
  // company, domain, industry, location, person, title, seniority
  ["Calder & Wray Engineering", "calderandwray.co.uk", "Engineering", "Halifax, Yorkshire", "Nina Calder", "HR Business Partner", "Manager"],
  ["Severn Bridge Civils", "severnbridgecivils.co.uk", "Construction", "Gloucester, South West", "Owen Pritchard", "Resourcing Lead", "Head"],
  ["Kelvin Fabrications Ltd", "kelvinfabrications.co.uk", "Engineering", "Glasgow, Scotland", "Fiona McAllister", "People Director", "Director"],
  ["Trent Valley Plant Ltd", "trentvalleyplant.co.uk", "Construction", "Nottingham, East Midlands", "George Adeyemi", "Talent Manager", "Manager"],
  ["Solent Marine Works", "solentmarine.co.uk", "Engineering", "Southampton, South East", "Harriet Lowe", "Head of HR", "Head"],
  ["Pennine Rail Services", "penninerail.co.uk", "Construction", "York, Yorkshire", "Callum Briggs", "Recruitment Manager", "Manager"],
];

// International preview records (SW-18): the UK-only set dead-ended the
// first combinations a new user actually tries — Founder/Manager hiring
// managers at Dutch accommodation companies, US rows, other languages.
// Each row's country agrees with its location string, and the person's
// language is the working language of that country, so the Country and
// Languages filters join through the company exactly like the UK rows.
const PREVIEW_INTL: Array<[string, string, string, string, string, string, string, string, string]> = [
  // company, domain, industry, location, country, person, title, seniority, language
  ["Van der Berg Hotels", "vanderberghotels.nl", "Accommodation Services", "Amsterdam, Netherlands", "Netherlands", "Sanne de Vries", "Hiring Manager", "Manager", "Dutch"],
  ["Zuiderzee Stays Group", "zuiderzeestays.nl", "Accommodation Services", "Rotterdam, Netherlands", "Netherlands", "Bram Janssen", "Hiring Manager", "Founder", "Dutch"],
  ["Oranje Hotel Groep", "oranjehotelgroep.nl", "Accommodation Services", "Utrecht, Netherlands", "Netherlands", "Lotte Vermeulen", "HR Manager", "Manager", "Dutch"],
  ["Deltawerkt Engineering", "deltawerkt.nl", "Engineering", "Eindhoven, Netherlands", "Netherlands", "Femke van Dijk", "HR Director", "Director", "Dutch"],
  ["Hollandse Bouwgroep", "hollandsebouwgroep.nl", "Construction", "Utrecht, Netherlands", "Netherlands", "Thijs Willems", "Talent Acquisition Manager", "Manager", "Dutch"],
  ["Lone Star Hospitality Group", "lonestarhospitality.com", "Accommodation Services", "Austin, Texas", "United States", "Emily Carter", "Hiring Manager", "Manager", "English"],
  ["Cascade Robotics Inc", "cascaderobotics.com", "Engineering", "Seattle, Washington", "United States", "Daniel Cho", "Head of People", "Head", "English"],
  ["Heartland Builders LLC", "heartlandbuilders.com", "Construction", "Denver, Colorado", "United States", "Mike Donovan", "Owner", "Owner", "English"],
  ["Cotswold Stays Ltd", "cotswoldstays.co.uk", "Accommodation Services", "Bath, South West", "United Kingdom", "Oliver Grant", "Hiring Manager", "Founder", "English"],
  ["Highland Lodges Group", "highlandlodges.co.uk", "Accommodation Services", "Inverness, Scotland", "United Kingdom", "Isla Robertson", "Hiring Manager", "Manager", "English"],
  ["Thames Gateway Civils", "thamesgatewaycivils.co.uk", "Construction", "London, South East", "United Kingdom", "Hannah Osei", "Senior Recruiter", "Senior", "English"],
  ["Rhein Main Bau GmbH", "rheinmainbau.de", "Construction", "Frankfurt, Germany", "Germany", "Jonas Weber", "Hiring Manager", "Manager", "German"],
  ["Lumière Hôtels", "lumierehotels.fr", "Accommodation Services", "Lyon, France", "France", "Camille Moreau", "Hiring Manager", "Manager", "French"],
];

function nameSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const COMPANY_TYPES = ["Private company", "Private limited company"];

function previewBase(): DemoRow[] {
  // Country/language ride along on the internal rows only: the seeded
  // sample table (demoEmployerRows) keeps its existing columns, while the
  // Find previews filter on both fields.
  const base = demoEmployerRows().map((r, i) => ({
    ...r, type: COMPANY_TYPES[i % 3 === 0 ? 0 : 1], country: "United Kingdom", language: "English",
  }));
  const extra = PREVIEW_EXTRA.map((c, i) => ({
    company: c[0],
    domain: c[1],
    industry: c[2],
    size: SIZES[(i + 2) % SIZES.length],
    location: c[3],
    person: c[4],
    title: c[5],
    seniority: c[6],
    linkedin: "https://linkedin.com/in/" + nameSlug(c[4]),
    type: COMPANY_TYPES[(i + 1) % 3 === 0 ? 0 : 1],
    country: "United Kingdom",
    language: "English",
  }));
  const intl = PREVIEW_INTL.map((c, i) => ({
    company: c[0],
    domain: c[1],
    industry: c[2],
    size: SIZES[(i + 1) % SIZES.length],
    location: c[3],
    country: c[4],
    person: c[5],
    title: c[6],
    seniority: c[7],
    language: c[8],
    linkedin: "https://linkedin.com/in/" + nameSlug(c[5]),
    type: COMPANY_TYPES[i % 3 === 0 ? 0 : 1],
  }));
  const combined: DemoRow[] = [...base, ...extra, ...intl];
  // AUD-318: every preview row also carries a deterministic PREVIOUS
  // employer (internal only — the output maps in filterPreviewRows never
  // include it), so the Find People "Target companies" radios can be
  // honoured: "Previously worked at" matches prevCompany/prevDomain,
  // "Currently or previously worked at" matches either. Rotation by 7
  // over the combined list, never the row's own company.
  return combined.map((r, i) => {
    let j = (i + 7) % combined.length;
    if (combined[j].company === r.company) j = (j + 1) % combined.length;
    return {
      ...r,
      prevCompany: combined[j].company,
      prevDomain: combined[j].domain,
      // LAND-43: deterministic company attributes (internal only — the
      // output maps in filterPreviewRows never include them) so the
      // Find Companies Annual revenue, Year founded and LinkedIn URL
      // filters are honoured against the rows we actually serve, the
      // same pattern as AUD-318's prevCompany above. Revenue bands
      // rotate over REVENUE_RANGES; founded years rotate over
      // FOUNDED_YEARS; the company LinkedIn URL derives from the
      // company name exactly as a person's derives from theirs.
      revenue: REVENUE_RANGES[i % REVENUE_RANGES.length],
      founded: String(FOUNDED_YEARS[i % FOUNDED_YEARS.length]),
      companyLinkedin: "https://linkedin.com/company/" + nameSlug(r.company),
    };
  });
}

function seedHash(seedText: string): number {
  let h = 0;
  for (let i = 0; i < seedText.length; i++) h = (h * 31 + seedText.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function demoCompanyRows(seedText: string, n = 12): DemoRow[] {
  const base = previewBase();
  const start = seedHash(seedText) % base.length;
  const out: DemoRow[] = [];
  for (let i = 0; i < n; i++) {
    const r = base[(start + i) % base.length];
    out.push({
      company: r.company,
      domain: r.domain,
      industry: r.industry,
      size: r.size,
      location: r.location,
      type: r.type,
      description: `${r.industry} company based in ${r.location}.`,
    });
  }
  return out;
}

// ---- Find preview filtering ---------------------------------------------
// The Find previews must respond to the criteria the user actually picked:
// the sample dataset is filtered client-side and the visible rows are the
// matching subset (possibly empty). Text criteria are comma-aware - any
// one term matching is enough, mirroring the placeholders ("e.g.
// Construction, Engineering").
//
// Grouped criteria (AUD-138, from the 30 Nov Mac 2 Clay capture): Find
// People criteria live in "People match:" groups — a count operator +
// count + tenure qualifier ("≥ 1 current experience is:") wrapping
// field/operator/value chips. The preview evaluates that model literally:
// every demo row has exactly one current experience, so a group matches a
// row when the row's experience satisfies the group's chips AND the
// count/tenure qualifier holds for 1 matching experience (0 when the
// chips don't match, or when tenure is Past — demo rows are current
// only). Groups combine with AND (ASSUMPTION: the capture did not record
// how two groups combine; AND is the standard reading). The 12 Job-title
// operators are Clay's verbatim list from the capture; other fields use
// "is" only (their operator lists were not captured — do not guess).

export type PreviewFilters = Record<string, string | string[] | MatchGroupFilter[] | TitleChip[] | undefined>;

export type TextOperator =
  | "is" | "is not" | "is similar to" | "is not similar to"
  | "contains" | "doesn't contain" | "starts with" | "doesn't start with"
  | "ends with" | "doesn't end with" | "is empty" | "isn't empty";

export const TEXT_OPERATORS: TextOperator[] = [
  "is", "is not", "is similar to", "is not similar to",
  "contains", "doesn't contain", "starts with", "doesn't start with",
  "ends with", "doesn't end with", "is empty", "isn't empty",
];

// Select-type operator set, captured from Clay's Country row menu
// (clay2/field-map.md, 29 Nov 2026): is / is not / is empty / isn't empty.
// Applies to Country; the same set is used for the Company industry row
// (ASSUMPTION — its operator list was not captured in Clay).
export const COUNTRY_OPERATORS: TextOperator[] = ["is", "is not", "is empty", "isn't empty"];

export function matchText(value: string, operator: TextOperator, pattern: string): boolean {
  const v = value.toLowerCase();
  const p = pattern.trim().toLowerCase();
  switch (operator) {
    case "is": return v === p;
    case "is not": return v !== p;
    case "is similar to": return p === "" || v.includes(p);
    case "is not similar to": return p === "" || !v.includes(p);
    case "contains": return p !== "" && v.includes(p);
    case "doesn't contain": return p === "" || !v.includes(p);
    case "starts with": return p !== "" && v.startsWith(p);
    case "doesn't start with": return p === "" || !v.startsWith(p);
    case "ends with": return p !== "" && v.endsWith(p);
    case "doesn't end with": return p === "" || !v.endsWith(p);
    case "is empty": return v.trim() === "";
    case "isn't empty": return v.trim() !== "";
  }
}

export type CountOperator = "≥" | ">" | "≤" | "<" | "=" | "≠" | "no";
export const COUNT_OPERATORS: CountOperator[] = ["≥", ">", "≤", "<", "=", "≠", "no"];
export type Tenure = "current" | "past" | "current or past";
export const TENURES: Tenure[] = ["current", "past", "current or past"];

// A "People match:" group's count/tenure qualifier, evaluated against the
// number of matching experiences (0 or 1 for demo rows). "no" means zero
// matching experiences.
export function matchCount(n: number, op: CountOperator, count: number): boolean {
  switch (op) {
    case "≥": return n >= count;
    case ">": return n > count;
    case "≤": return n <= count;
    case "<": return n < count;
    case "=": return n === count;
    case "≠": return n !== count;
    case "no": return n === 0;
  }
}

export interface TitleChip { operator: TextOperator; value: string }
export interface MatchGroupSpec { op: CountOperator; count: number; tenure: Tenure }
// One "People match:" group as sent to the preview/API (AUD-138): its own
// chips plus its count/tenure qualifier.
export interface MatchGroupFilter extends MatchGroupSpec {
  titleChips: TitleChip[];
  seniority: string[];
  countryChips: string[];
  // Company-industry chips of an industry experience group (AUD-237):
  // operator + value per chip, like titleChips.
  industryChips: TitleChip[];
}

// Top-level country chips (AUD-235): each chip carries its own operator
// (TitleChip shape); a plain string is a legacy "is" chip.
function countryChipsOf(v: unknown): TitleChip[] {
  if (!Array.isArray(v)) return [];
  return (v as unknown[])
    .map((c): TitleChip | null => {
      if (typeof c === "string") return { operator: "is", value: c };
      if (c && typeof c === "object" && typeof (c as TitleChip).value === "string") {
        return { operator: (c as TitleChip).operator ?? "is", value: (c as TitleChip).value };
      }
      return null;
    })
    .filter((c): c is TitleChip => c !== null);
}

// One top-level country chip against a demo row's location, honouring its
// operator (AUD-234): "is not" inverts the match; "is empty" matches only
// rows with no location (none in the demo set); "isn't empty" matches any
// row that has one.
function countryChipMatches(location: string, chip: TitleChip, country = ""): boolean {
  switch (chip.operator) {
    case "is": return countryMatches(location, chip.value, country);
    case "is not": return !countryMatches(location, chip.value, country);
    case "is empty": return location.trim() === "";
    case "isn't empty": return location.trim() !== "";
    default: return countryMatches(location, chip.value, country);
  }
}

function termsOf(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((s): s is string => typeof s === "string").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (typeof v === "string") return v.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return [];
}

function anyTermIn(haystack: string, v: unknown): boolean {
  const t = termsOf(v);
  if (t.length === 0) return true;
  const h = haystack.toLowerCase();
  return t.some((x) => h.includes(x));
}

// LAND-43: the Find Companies "Year founded" options are thresholds
// ("After 2015", "Before 1990") over the row's internal founded year.
function foundedMatches(founded: string | undefined, v: unknown): boolean {
  if (typeof v !== "string" || v.trim() === "") return true;
  const year = Number.parseInt(founded ?? "", 10);
  if (!Number.isFinite(year)) return false;
  const m = /^(After|Before) (\d{4})$/.exec(v.trim());
  if (!m) return false;
  return m[1] === "After" ? year > Number(m[2]) : year < Number(m[2]);
}

// LAND-43: the Find Companies "LinkedIn URL" identifier, matched
// against the row's internal company LinkedIn URL. Scheme, "www." and
// trailing slashes are normalised away on both sides, so a pasted
// "https://www.linkedin.com/company/acme/" and the bare slug "acme"
// both resolve to the same company.
function linkedinMatches(companyLinkedin: string | undefined, v: unknown): boolean {
  const t = termsOf(v);
  if (t.length === 0) return true;
  const norm = (s: string) => s.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
  const h = norm((companyLinkedin ?? "").toLowerCase());
  return t.some((x) => h.includes(norm(x)));
}

// A country term matches the row's own country first (SW-18: the dataset
// is no longer UK-only, so a UK term must not match Dutch or US rows);
// UK aliases and "England" resolve against the United Kingdom rows, and
// anything else (a devolved nation, region or city) matches against the
// location string, as before.
function countryMatches(location: string, v: unknown, country = ""): boolean {
  const t = termsOf(v);
  if (t.length === 0) return true;
  const loc = location.toLowerCase();
  const ctry = country.toLowerCase();
  return t.some((x) => {
    if (ctry && x === ctry) return true;
    if (["uk", "united kingdom", "great britain", "britain"].includes(x)) return ctry === "united kingdom";
    if (x === "england") return ctry === "united kingdom" && !loc.includes("scotland") && !loc.includes("wales");
    if (x === "usa" || x === "united states of america" || x === "america") return ctry === "united states";
    return loc.includes(x);
  });
}

export const PREVIEW_CAP = 12;

// AUD-294: the rows a Find create actually takes, shared by the Find
// screen (which quotes the count before the click) and /api/find
// (which creates the table) so the quoted number IS the created
// number. Selection: the matched set, an optional per-company cap
// (people only — at most N people from any one company, in match
// order), then the row limit, never above PREVIEW_CAP.
export function selectFindRows(
  kind: "companies" | "people",
  filters: PreviewFilters,
  opts?: { limit?: number; perCompany?: number },
): DemoRow[] {
  const matched = filterPreviewRows(kind, filters, Number.MAX_SAFE_INTEGER);
  let rows = matched;
  if (kind === "people" && opts?.perCompany !== undefined && opts.perCompany > 0) {
    const cap = Math.floor(opts.perCompany);
    const seen = new Map<string, number>();
    rows = matched.filter((r) => {
      const key = (r.company ?? "").toLowerCase();
      const n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      return n <= cap;
    });
  }
  const limit = opts?.limit !== undefined && opts.limit > 0 ? Math.floor(opts.limit) : PREVIEW_CAP;
  return rows.slice(0, Math.min(limit, PREVIEW_CAP));
}

// ---- LAND-34: company lookalikes (Clay Similarity shape) ---------------
// The Find Companies "lookalikes" variant is Clay's Similarity search:
// the user names STARTING companies (a table, a saved Companies search —
// our segment — or a list of URLs/domains) and a MATCH QUALITY, and the
// results are the companies most similar to the seeds. Similarity is a
// real score over the row attributes, and match quality is a threshold
// on it, so "more precise means fewer matches" (Clay's own helper text)
// holds by construction: broader >= balanced >= precise for any seed set.
//
// A seed term resolves against the universe by domain (exact) or by
// company name (canonicalised: case, "&" and punctuation folded away, so
// a LinkedIn slug like "forge-beam-structures" finds "Forge & Beam
// Structures"). The score takes the best value per attribute across the
// whole seed set: same industry +4, same size bucket +2 (adjacent bucket
// +1), same country +1, same company type +1 — max 8.
export type MatchQuality = "broader" | "balanced" | "precise";
export const MATCH_QUALITY_THRESHOLDS: Record<MatchQuality, number> = { broader: 2, balanced: 5, precise: 7 };
const SIZE_ORDER = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1001-5000", "5001+"];

export function matchQualityOf(v: unknown): MatchQuality {
  return v === "broader" || v === "precise" ? v : "balanced";
}

function canonCompanyName(s: string): string {
  return s.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

export function seedTermMatchesRow(term: string, r: DemoRow): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return false;
  if (r.domain.toLowerCase() === t) return true;
  return canonCompanyName(r.company) === canonCompanyName(t);
}

export function similarityScore(r: DemoRow, seeds: DemoRow[]): number {
  let industry = 0, size = 0, country = 0, type = 0;
  const ri = SIZE_ORDER.indexOf(r.size);
  for (const s of seeds) {
    if (s.industry === r.industry) industry = 4;
    const si = SIZE_ORDER.indexOf(s.size);
    if (ri >= 0 && si >= 0) size = Math.max(size, si === ri ? 2 : Math.abs(si - ri) === 1 ? 1 : 0);
    if (r.country && s.country && s.country === r.country) country = 1;
    if (s.type === r.type) type = 1;
  }
  return industry + size + country + type;
}

export function filterPreviewRows(kind: "companies" | "people", filters: PreviewFilters, n = PREVIEW_CAP): DemoRow[] {
  const base = previewBase();
  const matched = base.filter((r) => {
    if (kind === "companies") {
      if (!anyTermIn(r.industry, filters.industry)) return false;
      if (!countryMatches(r.location, filters.country, r.country)) return false;
      if (filters.size && r.size !== filters.size) return false;
      if (filters.type && r.type !== filters.type) return false;
      if (!anyTermIn(r.location, filters.location)) return false;
      if (!anyTermIn(`${r.company} ${r.industry} ${r.location}`, filters.description)) return false;
      if (!anyTermIn(r.company, filters.companyName)) return false;
      if (!anyTermIn(r.domain, filters.domain)) return false;
      // LAND-43: Annual revenue, Year founded, LinkedIn URL and
      // Excluded companies — formerly rendered by the form but never
      // read here (fake doors). All four are now honoured against the
      // internal row attributes (previewBase) and the row's own
      // company/domain, so setting any of them changes the results
      // exactly as the served data predicts.
      if (filters.revenue && r.revenue !== filters.revenue) return false;
      if (!foundedMatches(r.founded, filters.founded)) return false;
      if (!linkedinMatches(r.companyLinkedin, filters.linkedin)) return false;
      const excludedCo = termsOf(filters.excludedCompanies);
      if (excludedCo.length > 0 && excludedCo.some((x) => `${r.company} ${r.domain}`.toLowerCase().includes(x))) return false;
      if (!anyTermIn(r.title, filters.title)) return false;
      return true;
    }
    // Grouped criteria (AUD-138): when the Find form sends matchGroups,
    // each group is evaluated on its OWN chips — title chips ANDed, a
    // seniority chip matching the row's seniority, a country chip matching
    // the row's location — then the group's count/tenure qualifier is
    // applied to the 0/1 match count; groups combine with AND. Without
    // groups, the flat fields apply as before (backwards-compatible
    // fallback for old stored filters and the companies path).
    const matchGroups = Array.isArray(filters.matchGroups) ? (filters.matchGroups as unknown as MatchGroupFilter[]) : null;
    const seniority = termsOf(filters.seniority);
    if (matchGroups && matchGroups.length > 0) {
      const ok = matchGroups.every((g) => {
        const titleOk = (g.titleChips ?? []).every((c) => matchText(r.title, c.operator, c.value));
        const senOk = (g.seniority ?? []).length === 0 || (g.seniority ?? []).some((s) => s.toLowerCase() === r.seniority.toLowerCase());
        const ctryOk = (g.countryChips ?? []).length === 0 || (g.countryChips ?? []).some((c) => countryMatches(r.location, c, r.country));
        // Industry chips of an industry experience group (AUD-237): at
        // least one chip's operator/value must match the row's company
        // industry (matchText, so "is" is exact and "is similar to" is
        // a substring match).
        const indOk = (g.industryChips ?? []).length === 0 || (g.industryChips ?? []).some((c) => matchText(r.industry, c.operator, c.value));
        const matching = titleOk && senOk && ctryOk && indOk ? 1 : 0;
        const n = g.tenure === "past" ? 0 : matching;
        return matchCount(n, g.op, g.count);
      });
      if (!ok) return false;
    } else {
      if (seniority.length > 0 && !seniority.includes(r.seniority.toLowerCase())) return false;
      const titleChips = Array.isArray(filters.titleChips) ? (filters.titleChips as unknown as TitleChip[]) : null;
      const chipsMatch = titleChips
        ? titleChips.every((c) => matchText(r.title, c.operator, c.value))
        : anyTermIn(r.title, filters.title);
      if (!chipsMatch) return false;
      // Legacy flat country string (old saved searches): only when no
      // countryChips are present — chips take precedence, as before.
      if (countryChipsOf(filters.countryChips).length === 0 && !countryMatches(r.location, filters.country, r.country)) return false;
    }
    // Top-level country rows (AUD-235): outside the experience groups,
    // their own AND condition on the row's location, honouring each
    // chip's operator (AUD-234). Applies in both branches above.
    const topCountry = countryChipsOf(filters.countryChips);
    if (topCountry.length > 0 && !topCountry.some((c) => countryChipMatches(r.location, c, r.country))) return false;
    // Languages (SW-19b): a flat multi-value field on the person, matched
    // comma-aware like the other text criteria.
    if (!anyTermIn(r.language, filters.languages)) return false;
    if (!anyTermIn(r.industry, filters.companyIndustry)) return false;
    if (filters.size && r.size !== filters.size) return false;
    // AUD-318: Target companies honour the employment radio
    // (targetCompaniesMode): current employer, previous employer, or
    // either. An absent mode (older stored setups) means current.
    const tcTerms = termsOf(filters.targetCompanies);
    if (tcTerms.length > 0) {
      const mode = typeof filters.targetCompaniesMode === "string" ? filters.targetCompaniesMode : "current";
      const inHay = (hay: string) => tcTerms.some((x) => hay.toLowerCase().includes(x));
      const curHit = inHay(`${r.company} ${r.domain}`);
      const prevHit = inHay(`${r.prevCompany ?? ""} ${r.prevDomain ?? ""}`);
      const ok = mode === "past" ? prevHit : mode === "current or past" ? curHit || prevHit : curHit;
      if (!ok) return false;
    }
    const excluded = termsOf(filters.excludedPeople);
    if (excluded.length > 0 && excluded.some((x) => r.person.toLowerCase().includes(x))) return false;
    return true;
  });
  // LAND-34: lookalikes post-processing (companies only). The record is
  // a similarity record when it carries seed terms, or a seed source
  // with none yet — the form composes seedSource for every lookalikes
  // record (default "urls"), so an armed-but-seedless search matches
  // nothing, exactly Clay's empty-until-identifiers Similarity state.
  // The flat filters above still narrow the candidate pool first; the
  // seed companies themselves are never their own lookalikes.
  if (kind === "companies") {
    const seedTerms = termsOf(filters.seedTerms);
    const armed = typeof filters.seedSource === "string" && filters.seedSource.trim() !== "";
    if (seedTerms.length > 0 || armed) {
      if (seedTerms.length === 0) return [];
      const seeds = base.filter((r) => seedTerms.some((t) => seedTermMatchesRow(t, r)));
      if (seeds.length === 0) return [];
      const threshold = MATCH_QUALITY_THRESHOLDS[matchQualityOf(filters.matchQuality)];
      const seedNames = new Set(seeds.map((s) => s.company));
      return matched
        .filter((r) => !seedNames.has(r.company))
        .map((r) => ({ r, score: similarityScore(r, seeds) }))
        .filter((x) => x.score >= threshold)
        .sort((a, b) => b.score - a.score)
        .slice(0, n)
        .map((x): DemoRow => ({
          company: x.r.company,
          domain: x.r.domain,
          industry: x.r.industry,
          size: x.r.size,
          location: x.r.location,
          type: x.r.type,
          description: `${x.r.industry} company based in ${x.r.location}.`,
        }));
    }
  }
  return matched.slice(0, n).map((r): DemoRow =>
    kind === "companies"
      ? {
          company: r.company,
          domain: r.domain,
          industry: r.industry,
          size: r.size,
          location: r.location,
          type: r.type,
          description: `${r.industry} company based in ${r.location}.`,
        }
      : {
          person: r.person,
          title: r.title,
          seniority: r.seniority,
          company: r.company,
          domain: r.domain,
          location: r.location,
          language: r.language,
          linkedin: r.linkedin,
        },
  );
}

// Auto-naming for tables created from a Find screen (SW-20): two tables
// both called "Find Companies" are indistinguishable in the list, so the
// name is derived from the filters themselves, in plain words —
// companies: "<Industry> companies · <place>", people: "<Job title> ·
// <Country>". Place is the location text when set, else the country.
// Returns null when no distinguishing filter is set; callers then fall
// back to the generic screen name. Deterministic, capped at ~60 chars.
// Works from the filters object itself, so the Find form and the
// /api/find route name a search identically.
export function findTableName(kind: "companies" | "people", filters: PreviewFilters): string | null {
  const first = (v: unknown): string => {
    if (typeof v === "string") return v.split(",").map((s) => s.trim()).filter(Boolean)[0] ?? "";
    if (Array.isArray(v)) {
      for (const item of v) {
        if (typeof item === "string" && item.trim()) return item.trim();
        if (item && typeof item === "object" && typeof (item as TitleChip).value === "string" && (item as TitleChip).value.trim()) {
          return (item as TitleChip).value.trim();
        }
      }
    }
    return "";
  };
  const cap = (s: string) => (s.length > 60 ? s.slice(0, 57).trimEnd() + "…" : s);
  if (kind === "companies") {
    const industry = first(filters.industry);
    const place = first(filters.location) || first(filters.country);
    const head = industry ? `${industry} companies` : "Companies";
    if (industry || place) return cap(place ? `${head} · ${place}` : head);
    const size = first(filters.size);
    const extra = size ? `${size} employees` : first(filters.type) || first(filters.title);
    return extra ? cap(`Companies · ${extra}`) : null;
  }
  const mg = Array.isArray(filters.matchGroups) ? (filters.matchGroups as unknown as MatchGroupFilter[]) : [];
  const jobTitle = mg.map((g) => first(g.titleChips)).find(Boolean) ?? "";
  const industry = mg.map((g) => first(g.industryChips)).find(Boolean) ?? "";
  const country = first(filters.countryChips) || first(filters.country);
  const seniority = first(filters.seniority);
  const head = jobTitle || "People";
  if (country) return cap(`${head} · ${country}`);
  if (jobTitle) return cap(jobTitle);
  if (seniority) return cap(`People · ${seniority}`);
  if (industry) return cap(`People · ${industry}`);
  return null;
}

export function demoPeopleRows(seedText: string, n = 12): DemoRow[] {
  const base = previewBase();
  const start = (seedHash(seedText) * 7 + 3) % base.length;
  const out: DemoRow[] = [];
  for (let i = 0; i < n; i++) {
    const r = base[(start + i) % base.length];
    out.push({
      person: r.person,
      title: r.title,
      seniority: r.seniority,
      company: r.company,
      domain: r.domain,
      location: r.location,
      language: r.language,
      linkedin: r.linkedin,
    });
  }
  return out;
}

export function demoEmployerRows(): DemoRow[] {
  return UK_COMPANIES.map((c, i) => {
    const p = PEOPLE[i % PEOPLE.length];
    return {
      company: c[0],
      domain: c[1],
      industry: c[2],
      size: SIZES[i % SIZES.length],
      location: c[3],
      person: p[0],
      title: p[1],
      seniority: p[2],
      linkedin: "https://linkedin.com/in/" + nameSlug(p[0]),
    };
  });
}

// Deterministic pseudo count for find previews, in Clay's display shape.
// ONE counting model for every surface (header, matches line, footer):
// with no filters in effect the match count IS the universe; with filters
// it is a deterministic fraction of the universe, always <= universe.
export function previewCount(seedText: string, universe: number, hasFilters = true): number {
  if (!hasFilters) return universe;
  let h = 0;
  for (let i = 0; i < seedText.length; i++) h = (h * 31 + seedText.charCodeAt(i)) | 0;
  const frac = 0.02 + (Math.abs(h) % 400) / 1000; // 2%..42% of universe
  return Math.max(120, Math.floor(universe * frac));
}

export function fmtUniverse(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}
