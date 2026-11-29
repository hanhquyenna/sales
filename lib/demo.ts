// Fictional demo data generators. Every record here is invented for the demo
// table / find previews and is labelled as demo in the UI.

export interface DemoRow {
  [k: string]: string;
}

const UK_COMPANIES: Array<[string, string, string, string]> = [
  // company, domain, industry, location
  ["Northgate Engineering Ltd", "northgateengineering.co.uk", "Engineering", "Manchester, North West"],
  ["Pennine Construction Group", "pennineconstruction.co.uk", "Construction", "Leeds, North West"],
  ["Forge & Beam Structures", "forgeandbeam.co.uk", "Construction", "Sheffield, North West"],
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

function previewBase(): DemoRow[] {
  const base = demoEmployerRows();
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
      type: i % 3 === 0 ? "Private company" : "Private limited company",
      description: `${r.industry} company based in ${r.location}.`,
    });
  }
  return out;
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
export function previewCount(seedText: string, universe: number): number {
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
