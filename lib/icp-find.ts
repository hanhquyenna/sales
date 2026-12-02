// ---- ICP → Find mapping (AUD-265 Slice B remainder, LAND-50) ----
//
// "Find with this ICP": the Knowledge Hub's saved targeting fields
// (T1–T11, lib/standard-input-defs.ts) pre-fill a Find form. The
// mapping is HONEST BY CONSTRUCTION: a field is carried only when the
// Find preview evaluator (lib/demo.ts filterPreviewRows) actually
// honours the equivalent filter — in the exact value shape the
// evaluator matches — and every field that is not carried is returned
// in `unmapped` with the reason, so the opened Find can say plainly
// what did not come across instead of implying the whole ICP applied.
//
// Value-shape rules, all read off the evaluator:
//  - Companies `size` / `revenue` match EXACTLY (row.size === want,
//    row.revenue === want), and the Find form only offers the fixed
//    COMPANY_SIZES / REVENUE_RANGES vocabularies — so free text is
//    carried only when it IS one of those values verbatim.
//  - Companies `country` goes through countryMatches (a term matches
//    a row when it equals the row's country, a UK/USA alias applies,
//    or the row's location contains it), so location terms carry as-is.
//  - Companies `industry` is a substring match on the row's industry,
//    so industry terms carry as-is.
//  - People title chips match with "is similar to" (substring on the
//    person's title) and industry chips with "is" (substring on the
//    person's company industry) — the same operators a hand-built
//    search gets when restoring a saved record.
//  - People seniority values are matched against the row's seniority
//    verbatim by the evaluator; the ICP stores registry labels, which
//    are the SENIORITY vocabulary (plus the "C-Level" alias the
//    evaluator itself translates), so they carry as-is.
//  - Suppression entries mean different things per kind: for Companies
//    they exclude companies (name/domain substring), for People they
//    exclude people (name/email substring) — the evaluator's two
//    exclusion filters. Both are honest carries of "never contact".
//
// Fields with NO evaluator-honoured equivalent on either kind —
// disqualifiers (T7), buying signals (T8), business model (T9) and
// technologies (T11) — are always unmapped. Nothing here invents a
// filter the evaluator would ignore.

import { COMPANY_SIZES, REVENUE_RANGES } from "./find-fields";

// The accessor's field-state shape, structurally — all the mapping
// reads is each field's value. (lib/standard-inputs.ts's
// StandardInputs["fields"] satisfies this; the client component can
// pass the /api/settings/ai-context response without importing the
// server accessor.)
type Fields = Record<string, { value: unknown } | undefined>;

export interface IcpFindMapping {
  // A filters record in the exact shape FindForm.applyFiltersRecord
  // restores (the saved-search shape): FLAT top-level keys — for
  // companies the flat filter keys themselves; for people a
  // matchGroups array plus top-level countryChips and flat keys.
  // Null when nothing at all could be carried.
  record: Record<string, unknown> | null;
  // Registry labels of the fields that WERE carried, in registry order.
  applied: string[];
  // Fields that hold a value but were not carried, with the reason.
  unmapped: { label: string; reason: string }[];
  // True when the ICP holds no targeting values at all.
  empty: boolean;
}

function listValue(fields: Fields, key: string): string[] {
  const v = fields[key]?.value;
  return Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];
}

function textValue(fields: Fields, key: string): string {
  const v = fields[key]?.value;
  return typeof v === "string" ? v.trim() : "";
}

const NO_EQUIVALENT = "Find has no filter for this — it shapes the Knowledge Hub's guidance, not the search.";

// Registry positions, so `unmapped` reads in the Hub's field order.
const ORD: Record<string, number> = {
  companySize: 3, seniorityLevels: 5, revenueRange: 10,
  disqualifiers: 7, buyingSignals: 8, businessModel: 9, technologies: 11,
};
type Unmapped = { label: string; reason: string; ord: number };

export function icpFindMapping(fields: Fields, kind: "companies" | "people"): IcpFindMapping {
  const industries = listValue(fields, "industries");
  const locations = listValue(fields, "locations");
  const companySize = textValue(fields, "companySize");
  const jobTitles = listValue(fields, "jobTitles");
  const seniority = listValue(fields, "seniorityLevels");
  const suppression = listValue(fields, "suppression");
  const disqualifiers = textValue(fields, "disqualifiers");
  const buyingSignals = listValue(fields, "buyingSignals");
  const businessModel = textValue(fields, "businessModel");
  const revenueRange = textValue(fields, "revenueRange");
  const technologies = listValue(fields, "technologies");

  const empty = !industries.length && !locations.length && !companySize && !jobTitles.length
    && !seniority.length && !suppression.length && !disqualifiers && !buyingSignals.length
    && !businessModel && !revenueRange && !technologies.length;

  const applied: string[] = [];
  const unmapped: Unmapped[] = [];
  const f: Record<string, string> = {};

  if (kind === "companies") {
    if (industries.length) { f.industry = industries.join(", "); applied.push("Industries"); }
    if (locations.length) { f.country = locations.join(", "); applied.push("Locations"); }
    if (companySize) {
      if (COMPANY_SIZES.includes(companySize)) { f.size = companySize; applied.push("Company size"); }
      else unmapped.push({ label: "Company size", ord: ORD.companySize, reason: `“${companySize}” is not one of Find's size bands (${COMPANY_SIZES.join(", ")}), and Find matches size by band.` });
    }
    if (jobTitles.length) { f.title = jobTitles.join(", "); applied.push("Job titles"); }
    if (seniority.length) unmapped.push({ label: "Seniority", ord: ORD.seniorityLevels, reason: "On Find Companies, seniority narrows people, not companies — use Find people with this ICP for it." });
    if (suppression.length) { f.excludedCompanies = suppression.join(", "); applied.push("Never contact (suppression list)"); }
    if (revenueRange) {
      if (REVENUE_RANGES.includes(revenueRange)) { f.revenue = revenueRange; applied.push("Company revenue range"); }
      else unmapped.push({ label: "Company revenue range", ord: ORD.revenueRange, reason: `“${revenueRange}” is not one of Find's revenue bands, and Find matches revenue by band.` });
    }
    return finish(f, applied, unmapped, fields, empty);
  }

  // People: the match-group shape is the evaluator's primary people
  // path (title / seniority / industry chips in one group, restored
  // by applyFiltersRecord into the same group state a hand-built
  // search uses). Country rides as the top-level countryChips the
  // restoration reads; size and exclusions are flat keys.
  const group: Record<string, unknown> = { op: "≥", count: 1, tenure: "current", titleChips: [], seniority: [], countryChips: [], industryChips: [] };
  let groupUsed = false;
  if (jobTitles.length) {
    group.titleChips = jobTitles.map((t) => ({ value: t, operator: "is similar to" }));
    applied.push("Job titles"); groupUsed = true;
  }
  if (seniority.length) { group.seniority = seniority; applied.push("Seniority"); groupUsed = true; }
  if (industries.length) {
    group.industryChips = industries.map((t) => ({ value: t, operator: "is" }));
    applied.push("Industries"); groupUsed = true;
  }
  const record: Record<string, unknown> = {};
  if (locations.length) { record.countryChips = locations; applied.push("Locations"); }
  if (companySize) {
    if (COMPANY_SIZES.includes(companySize)) { record.size = companySize; applied.push("Company size"); }
    else unmapped.push({ label: "Company size", ord: ORD.companySize, reason: `“${companySize}” is not one of Find's size bands (${COMPANY_SIZES.join(", ")}), and Find matches size by band.` });
  }
  if (suppression.length) { record.excludedPeople = suppression.join(", "); applied.push("Never contact (suppression list)"); }
  if (revenueRange) unmapped.push({ label: "Company revenue range", ord: ORD.revenueRange, reason: "On Find People, revenue narrows companies, not people — use Find companies with this ICP for it." });
  if (groupUsed) record.matchGroups = [group];
  return finish(record, applied, unmapped, fields, empty);
}

function finish(
  record: Record<string, unknown> | null,
  applied: string[],
  unmapped: Unmapped[],
  fields: Fields,
  empty: boolean,
): IcpFindMapping {
  // The always-unmapped fields, in registry order, when they hold values.
  if (textValue(fields, "disqualifiers")) unmapped.push({ label: "Hard rules — who never counts", ord: ORD.disqualifiers, reason: NO_EQUIVALENT });
  if (listValue(fields, "buyingSignals").length) unmapped.push({ label: "Buying signals / need triggers", ord: ORD.buyingSignals, reason: NO_EQUIVALENT });
  if (textValue(fields, "businessModel")) unmapped.push({ label: "Business model", ord: ORD.businessModel, reason: NO_EQUIVALENT });
  if (listValue(fields, "technologies").length) unmapped.push({ label: "Technologies they use", ord: ORD.technologies, reason: NO_EQUIVALENT });
  const clean = record && Object.keys(record).length > 0 ? record : null;
  const APPLIED_ORD: Record<string, number> = {
    Industries: 1, Locations: 2, "Company size": 3, "Job titles": 4, Seniority: 5,
    "Never contact (suppression list)": 6, "Company revenue range": 10,
  };
  const appliedSorted = [...applied].sort((a, b) => (APPLIED_ORD[a] ?? 99) - (APPLIED_ORD[b] ?? 99));
  return { record: clean, applied: appliedSorted, unmapped: unmapped.sort((a, b) => a.ord - b.ord).map(({ label, reason }) => ({ label, reason })), empty };
}
