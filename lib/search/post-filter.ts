import {
  matchCount, matchQualityOf, matchText, MATCH_QUALITY_THRESHOLDS, seedTermMatchesRow, similarityScore,
  type DemoRow, type MatchGroupFilter, type TitleChip,
} from "../demo";
import type { SearchQuery, StdRecord } from "./types";

function terms(value: unknown): string[] {
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return values.filter((part): part is string => typeof part === "string").map((part) => part.trim()).filter(Boolean);
}

function includesAny(text: string, value: unknown): boolean {
  const list = terms(value);
  return list.length === 0 || list.some((part) => matchText(text, "is similar to", part));
}

function chips(value: unknown): TitleChip[] {
  return Array.isArray(value) ? value.flatMap((chip) => {
    if (typeof chip === "string") return [{ operator: "is", value: chip } satisfies TitleChip];
    return chip && typeof chip.operator === "string" ? [{ operator: chip.operator, value: chip.value ?? "" }] : [];
  }) : [];
}

function countryMatches(row: DemoRow, value: unknown): boolean {
  const list = terms(value);
  return list.length === 0 || list.some((term) => {
    const country = term.toLowerCase();
    if (["uk", "united kingdom", "great britain", "britain", "england"].includes(country)) {
      return (matchText(row.country, "is", "United Kingdom") || /\b(united kingdom|uk|england)\b/i.test(row.location))
        && (country !== "england" || !/scotland|wales|northern ireland/i.test(row.location));
    }
    if (["us", "usa", "united states of america", "america"].includes(country)) {
      return matchText(row.country, "is", "United States") || /\b(usa|united states)\b/i.test(row.location);
    }
    return matchText(row.country, "is", term) || includesAny(row.location, term);
  });
}

function demoFields({ data, kind }: StdRecord): DemoRow {
  const company = (kind === "company" ? data.name || data.company : data.company) ?? "";
  const location = data.location ?? "";
  return {
    ...data,
    person: kind === "person" ? data.name ?? data.person ?? "" : "",
    company,
    domain: data.domain ?? "",
    location,
    country: data.country ?? "",
    language: data.languages ?? data.language ?? "",
    industry: data.companyIndustry ?? data.industry ?? "",
    size: (data.companySize ?? data.size ?? "").replace(/\s+employees?$/i, "").replace(/[–—]/g, "-"),
    type: data.type ?? "",
    title: data.jobTitle ?? data.title ?? "",
    seniority: data.seniority ?? "",
    description: data.description ?? `${company} ${data.industry ?? ""} ${location}`,
    companyLinkedin: data.companyLinkedin ?? (kind === "company" ? data.linkedin ?? "" : ""),
    prevCompany: data.previousCompany ?? data.prevCompany ?? "",
    prevDomain: data.previousDomain ?? data.prevDomain ?? "",
  };
}

function groupMatches(row: DemoRow, group: MatchGroupFilter): boolean {
  const titleOk = chips(group.titleChips).every((chip) => matchText(row.title, chip.operator, chip.value));
  const seniority = terms(group.seniority);
  const seniorityOk = seniority.length === 0 || seniority.some((value) => matchText(row.seniority, "is", value));
  const industry = chips(group.industryChips);
  const industryOk = industry.length === 0 || industry.some((chip) => matchText(row.industry, chip.operator, chip.value));
  const matches = group.tenure !== "past" && titleOk && seniorityOk && industryOk && countryMatches(row, group.countryChips);
  return matchCount(Number(matches), group.op, group.count);
}

function linkedinKey(value: string): string {
  return value.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
}

export function hasPostFilters(q: SearchQuery, supportedBy: (key: string) => boolean): boolean {
  const { filters } = q;
  const unsupported = (key: string) => !supportedBy(key);
  const usesTerms = (key: string) => unsupported(key) && terms(filters[key]).length > 0;
  const usesChips = (key: string) => unsupported(key) && chips(filters[key]).length > 0;
  const people = q.kind === "people";
  const grouped = people && Array.isArray(filters.matchGroups) && filters.matchGroups.length > 0;
  const hasCountryChips = chips(filters.countryChips).length > 0;

  if (["size", "location"].some(usesTerms) || usesChips("countryChips")
    || (!grouped && !hasCountryChips && usesTerms("country"))) return true;
  if (people) {
    return (grouped ? unsupported("matchGroups")
      : usesTerms("seniority") || (chips(filters.titleChips).length ? usesChips("titleChips") : usesTerms("title")))
      || ["languages", "companyIndustry", "excludedPeople", "targetCompanies"].some(usesTerms);
  }
  return ["industry", "companyName", "domain", "description", "title", "type", "revenue", "linkedin", "excludedCompanies"].some(usesTerms)
    || (unsupported("founded") && typeof filters.founded === "string" && filters.founded.length > 0)
    || (q.kind === "lookalikes" && (unsupported("seedTerms") || unsupported("matchQuality"))
      && (terms(filters.seedTerms).length > 0 || !!filters.seedSource));
}

export function applyPostFilters(
  records: StdRecord[],
  q: SearchQuery,
  supportedBy: (key: string) => boolean,
): StdRecord[] {
  const filters = q.filters;
  const pending = (key: string) => supportedBy(key) ? undefined : filters[key];
  const rows = records.map((record) => ({ record, row: demoFields(record) }));
  const people = q.kind === "people";
  const grouped = people && Array.isArray(filters.matchGroups) && filters.matchGroups.length > 0;
  const groups = grouped && !supportedBy("matchGroups") ? filters.matchGroups as MatchGroupFilter[] : [];
  const topCountry = chips(filters.countryChips);
  const title = chips(filters.titleChips);
  const targeting = terms(pending("targetCompanies"));
  const seedTerms = terms(filters.seedTerms);
  const localSimilarity = q.kind === "lookalikes" && (!supportedBy("seedTerms") || !supportedBy("matchQuality"));
  const seeds = localSimilarity
    ? rows.map(({ row }) => row).filter((row) => seedTerms.some((term) => seedTermMatchesRow(term, row)))
    : [];
  const threshold = MATCH_QUALITY_THRESHOLDS[matchQualityOf(filters.matchQuality)];

  return rows.filter(({ row }) => {
    const size = terms(pending("size")).map((s) => s.replace(/\s+employees?$/i, "").replace(/[–—]/g, "-"));
    if (size.length && !size.includes(row.size)) return false;
    if (!includesAny(row.location, pending("location"))) return false;
    if (!supportedBy("countryChips") && topCountry.length && !topCountry.some((chip) => {
      if (chip.operator === "is not") return !countryMatches(row, chip.value);
      if (chip.operator === "is empty" || chip.operator === "isn't empty") {
        return matchText(row.location || row.country, chip.operator, "");
      }
      return countryMatches(row, chip.value);
    })) return false;
    if (!grouped && !topCountry.length && !countryMatches(row, pending("country"))) return false;

    if (people) {
      if (!groups.every((group) => groupMatches(row, group))) return false;
      if (!grouped) {
        const seniority = terms(pending("seniority"));
        if (seniority.length && !seniority.some((value) => matchText(row.seniority, "is", value))) return false;
        if (title.length && !supportedBy("titleChips") && !title.every((chip) => matchText(row.title, chip.operator, chip.value))) return false;
        if (!title.length && !includesAny(row.title, pending("title"))) return false;
      }
      if (!includesAny(row.language, pending("languages")) || !includesAny(row.industry, pending("companyIndustry"))) return false;
      if (terms(pending("excludedPeople")).some((value) => includesAny(row.person, value))) return false;
      if (targeting.length) {
        const current = includesAny(`${row.company} ${row.domain}`, targeting);
        const previous = includesAny(`${row.prevCompany} ${row.prevDomain}`, targeting);
        if (filters.targetCompaniesMode === "past") return previous;
        if (filters.targetCompaniesMode === "current or past") return current || previous;
        return current;
      }
      return true;
    }

    if (!includesAny(row.industry, pending("industry")) || !includesAny(row.company, pending("companyName"))
      || !includesAny(row.domain, pending("domain")) || !includesAny(row.description, pending("description"))
      || !includesAny(row.title, pending("title"))) return false;
    for (const key of ["type", "revenue"]) {
      const values = terms(pending(key));
      if (values.length && !values.includes(row[key])) return false;
    }
    const founded = pending("founded");
    if (typeof founded === "string" && founded) {
      const rule = /^(After|Before) (\d{4})$/.exec(founded);
      const year = Number.parseInt(row.founded, 10);
      if (!rule || !(rule[1] === "After" ? year > Number(rule[2]) : year < Number(rule[2]))) return false;
    }
    const linkedin = terms(pending("linkedin"));
    if (linkedin.length && !linkedin.some((value) => linkedinKey(row.companyLinkedin).includes(linkedinKey(value)))) return false;
    if (terms(pending("excludedCompanies")).some((value) => includesAny(`${row.company} ${row.domain}`, value))) return false;
    if (localSimilarity && (seedTerms.length || filters.seedSource)) {
      return seeds.length > 0 && !seedTerms.some((term) => seedTermMatchesRow(term, row))
        && similarityScore(row, seeds) >= threshold;
    }
    return true;
  }).map(({ record }) => record);
}
