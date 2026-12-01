// Fictional demo data generators. Every record here is invented for the demo
// table / find previews and is labelled as demo in the UI.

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

function nameSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const COMPANY_TYPES = ["Private company", "Private limited company"];

function previewBase(): DemoRow[] {
  const base = demoEmployerRows().map((r, i) => ({ ...r, type: COMPANY_TYPES[i % 3 === 0 ? 0 : 1] }));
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
  }));
  return [...base, ...extra];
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
function countryChipMatches(location: string, chip: TitleChip): boolean {
  switch (chip.operator) {
    case "is": return countryMatches(location, chip.value);
    case "is not": return !countryMatches(location, chip.value);
    case "is empty": return location.trim() === "";
    case "isn't empty": return location.trim() !== "";
    default: return countryMatches(location, chip.value);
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

// The sample dataset is UK-only, so UK-wide terms match every row; a
// devolved nation or a region/city matches against the location string.
function countryMatches(location: string, v: unknown): boolean {
  const t = termsOf(v);
  if (t.length === 0) return true;
  const loc = location.toLowerCase();
  return t.some((x) => {
    if (["uk", "united kingdom", "great britain", "britain"].includes(x)) return true;
    if (x === "england") return !loc.includes("scotland") && !loc.includes("wales");
    return loc.includes(x);
  });
}

export function filterPreviewRows(kind: "companies" | "people", filters: PreviewFilters, n = 12): DemoRow[] {
  const base = previewBase();
  const matched = base.filter((r) => {
    if (kind === "companies") {
      if (!anyTermIn(r.industry, filters.industry)) return false;
      if (!countryMatches(r.location, filters.country)) return false;
      if (filters.size && r.size !== filters.size) return false;
      if (filters.type && r.type !== filters.type) return false;
      if (!anyTermIn(r.location, filters.location)) return false;
      if (!anyTermIn(`${r.company} ${r.industry} ${r.location}`, filters.description)) return false;
      if (!anyTermIn(r.company, filters.companyName)) return false;
      if (!anyTermIn(r.domain, filters.domain)) return false;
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
        const ctryOk = (g.countryChips ?? []).length === 0 || (g.countryChips ?? []).some((c) => countryMatches(r.location, c));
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
      if (countryChipsOf(filters.countryChips).length === 0 && !countryMatches(r.location, filters.country)) return false;
    }
    // Top-level country rows (AUD-235): outside the experience groups,
    // their own AND condition on the row's location, honouring each
    // chip's operator (AUD-234). Applies in both branches above.
    const topCountry = countryChipsOf(filters.countryChips);
    if (topCountry.length > 0 && !topCountry.some((c) => countryChipMatches(r.location, c))) return false;
    if (!anyTermIn(r.industry, filters.companyIndustry)) return false;
    if (filters.size && r.size !== filters.size) return false;
    if (!anyTermIn(`${r.company} ${r.domain}`, filters.targetCompanies)) return false;
    const excluded = termsOf(filters.excludedPeople);
    if (excluded.length > 0 && excluded.some((x) => r.person.toLowerCase().includes(x))) return false;
    return true;
  });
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
          linkedin: r.linkedin,
        },
  );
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
