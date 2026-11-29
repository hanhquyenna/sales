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

export type PreviewFilters = Record<string, string | string[] | undefined>;

function termsOf(v: string | string[] | undefined): string[] {
  if (Array.isArray(v)) return v.map((s) => s.trim().toLowerCase()).filter(Boolean);
  return (v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

function anyTermIn(haystack: string, v: string | string[] | undefined): boolean {
  const t = termsOf(v);
  if (t.length === 0) return true;
  const h = haystack.toLowerCase();
  return t.some((x) => h.includes(x));
}

// The sample dataset is UK-only, so UK-wide terms match every row; a
// devolved nation or a region/city matches against the location string.
function countryMatches(location: string, v: string | string[] | undefined): boolean {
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
    const seniority = termsOf(filters.seniority);
    if (seniority.length > 0 && !seniority.includes(r.seniority.toLowerCase())) return false;
    if (!anyTermIn(r.title, filters.title)) return false;
    if (!anyTermIn(r.industry, filters.companyIndustry)) return false;
    if (!countryMatches(r.location, filters.country)) return false;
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
