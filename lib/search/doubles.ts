import { demoCompanyRows, demoPeopleRows, filterPreviewRows, type PreviewFilters } from "../demo";
import { DEFAULT_SEARCH_CHAINS } from "./chains";
import { applyPostFilters } from "./post-filter";
import { queryHash } from "./query";
import { ACTION_FOR, type SearchAdapter, type SearchKind, type SearchQuery, type StdRecord } from "./types";

export interface SearchDoubleControls {
  fail?: boolean;
  empty?: boolean;
  delayMs?: number;
}

const SIMILARITY_FILTERS = ["seedTerms", "seedSource", "matchQuality"];
// Internal estimates for exercising the ledger. These are simulated charges.
const CONFIG: Record<string, { filters: string[]; usdPerRecord: number }> = {
  Crustdata: { filters: ["industry", "companyIndustry", "country", "title", ...SIMILARITY_FILTERS], usdPerRecord: 0.02 },
  TheCompaniesAPI: { filters: ["industry", "domain", "size"], usdPerRecord: 0.008 },
  "AI Ark": { filters: ["seniority", "size", "companyName", ...SIMILARITY_FILTERS], usdPerRecord: 0.012 },
  "Companies House": { filters: ["companyName", "location", "type"], usdPerRecord: 0 },
  "Overheid.io": { filters: ["companyName", "domain", "location"], usdPerRecord: 0.005 },
  Prospeo: { filters: ["titleChips", "countryChips", "targetCompanies"], usdPerRecord: 0.004 },
  RocketReach: { filters: ["title", "seniority", "companyIndustry"], usdPerRecord: 0.035 },
};

function countryFromDemo(domain: string, location: string): string {
  if (domain.endsWith(".uk")) return "United Kingdom";
  if (domain.endsWith(".nl")) return "Netherlands";
  if (domain.endsWith(".de")) return "Germany";
  if (domain.endsWith(".fr")) return "France";
  return /, (Texas|Washington|Colorado)$/.test(location) ? "United States" : "";
}

function demoRecords(q: SearchQuery, vendor: string): StdRecord[] {
  const seed = `${vendor}:${queryHash(q)}`;
  // The generators cycle through the fictional dataset. Keep one of each entity.
  const companies = demoCompanyRows(seed, 128);
  const people = demoPeopleRows(seed, 128);
  const companyByDomain = new Map(companies.map((row) => [row.domain, row]));
  const personByDomain = new Map(people.map((row) => [row.domain, row]));
  const peopleSearch = q.kind === "people";
  const lookalikes = q.kind === "lookalikes" && (q.filters.seedTerms || q.filters.seedSource);
  const source = peopleSearch ? people : lookalikes
    ? filterPreviewRows("companies", Object.fromEntries(SIMILARITY_FILTERS.map((key) => [key, q.filters[key]])) as PreviewFilters, 128)
    : companies;

  const unique = new Map<string, StdRecord>();
  for (const row of source) {
    const country = countryFromDemo(row.domain, row.location);
    if (vendor === "Companies House" && country !== "United Kingdom") continue;
    if (vendor === "Overheid.io" && country !== "Netherlands") continue;
    const person = peopleSearch ? row : personByDomain.get(row.domain);
    const name = peopleSearch ? row.person : row.company;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const linkedin = peopleSearch ? row.linkedin : `https://linkedin.com/company/${slug}`;
    const identity = peopleSearch ? linkedin : row.domain;
    unique.set(identity, {
      kind: peopleSearch ? "person" : "company",
      identity,
      data: {
        ...companyByDomain.get(row.domain),
        ...(peopleSearch ? { company: row.company, seniority: row.seniority, language: row.language } : {}),
        name,
        country,
        linkedin,
        ...(person?.title ? { title: person.title } : {}),
        ...(q.kind === "jobs" && person?.title ? { signals: `Hiring: ${person.title}` } : {}),
      },
    });
  }
  return [...unique.values()];
}

/** In-process test adapters using fictional demo records and simulated costs. */
export function buildSearchDoubles(controls: Record<string, SearchDoubleControls> = {}): Record<string, SearchAdapter> {
  return Object.fromEntries(Object.entries(CONFIG).map(([vendor, config]) => {
    const kinds = (Object.keys(ACTION_FOR) as SearchKind[])
      .filter((kind) => DEFAULT_SEARCH_CHAINS[ACTION_FOR[kind]].includes(vendor));
    const supports = (key: string) => config.filters.includes(key);
    async function recordsFor(q: SearchQuery): Promise<StdRecord[]> {
      const control = controls[vendor];
      if (control?.delayMs) await new Promise((resolve) => setTimeout(resolve, control.delayMs));
      if (control?.fail) throw new Error("Simulated search failure");
      if (control?.empty) return [];
      // Run only the filters this double advertises. The engine handles the rest.
      return applyPostFilters(demoRecords(q, vendor), q, (key) => !supports(key) || SIMILARITY_FILTERS.includes(key));
    }

    return [vendor, {
      vendor,
      kinds,
      supports,
      estimateUsd(phase, limit) {
        return phase === "count" ? 0 : config.usdPerRecord * limit;
      },
      async count(q) {
        const records = await recordsFor(q);
        return { total: records.length, costUsd: 0 };
      },
      async page(q, _key, offset, limit) {
        const records = (await recordsFor(q)).slice(offset, offset + limit);
        return { records, costUsd: records.length * config.usdPerRecord };
      },
    } satisfies SearchAdapter];
  }));
}
