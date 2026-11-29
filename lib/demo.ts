// Fictional demo data generators. Every record here is invented for the demo
// table / find previews and is labelled as demo in the UI.

export interface DemoRow {
  [k: string]: string;
}

const UK_COMPANIES: Array<[string, string, string, string]> = [
  // company, domain, industry, location
  ["Northgate Engineering Ltd", "northgate-eng-demo.co.uk", "Engineering", "Manchester, North West"],
  ["Pennine Construction Group", "pennine-construction-demo.co.uk", "Construction", "Leeds, North West"],
  ["Forge & Beam Structures", "forgebeam-demo.co.uk", "Construction", "Sheffield, North West"],
  ["Midland Precision Works", "midland-precision-demo.co.uk", "Engineering", "Birmingham, West Midlands"],
  ["Atlas Civils Ltd", "atlas-civils-demo.co.uk", "Construction", "Liverpool, North West"],
  ["Ridgeway Mechanical Services", "ridgeway-mech-demo.co.uk", "Engineering", "Wolverhampton, West Midlands"],
  ["Harbourline Building Co", "harbourline-demo.co.uk", "Construction", "Blackpool, North West"],
  ["Vector Fabrication Ltd", "vector-fab-demo.co.uk", "Engineering", "Coventry, West Midlands"],
  ["Summit Plant Hire Group", "summit-plant-demo.co.uk", "Construction", "Preston, North West"],
  ["Coregrid Utilities Ltd", "coregrid-demo.co.uk", "Engineering", "Stoke-on-Trent, West Midlands"],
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
      linkedin: "https://linkedin.com/in/demo-" + (i + 1),
    };
  });
}

export function demoCompanyRows(seedText: string, n = 12): DemoRow[] {
  const base = demoEmployerRows();
  const out: DemoRow[] = [];
  for (let i = 0; i < n; i++) {
    const r = base[(i + seedText.length) % base.length];
    out.push({
      company: r.company,
      domain: r.domain,
      industry: r.industry,
      size: r.size,
      location: r.location,
      type: i % 3 === 0 ? "Private company" : "Private limited company",
      description: `${r.company} - fictional demo company in ${r.industry.toLowerCase()} (demo data).`,
    });
  }
  return out;
}

export function demoPeopleRows(seedText: string, n = 12): DemoRow[] {
  const base = demoEmployerRows();
  const out: DemoRow[] = [];
  for (let i = 0; i < n; i++) {
    const r = base[(i * 3 + seedText.length) % base.length];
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
