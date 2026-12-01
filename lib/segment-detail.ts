// SW-20: the distinguishing line shown under a saved table's name on the
// Companies / People / Segments lists. Two tables can share a name, so the
// line says what the table actually IS, from data stored on the table row
// itself (DataTable.filters + sourceType) — nothing is invented:
//   - Find tables (sourceType companies/people): a plain-words summary of
//     the stored Find filters (industry · place · size · titles …).
//   - Import tables: the stored origin — "Imported from HubSpot — <list>",
//     "Imported from CSV", or the source table's name for table imports.
//   - Demo tables: "Sample data".
// The Find auto-naming (Find batch) should reuse this summary so a table's
// name and its list line can never drift apart.

type Filters = Record<string, unknown>;

function parseFilters(raw: string): Filters {
  try {
    const v = JSON.parse(raw || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Filters) : {};
  } catch {
    return {};
  }
}

// A filter value -> its plain terms: strings pass through, arrays flatten,
// chip objects ({ field, value }) contribute their value.
function termsOf(v: unknown): string[] {
  if (typeof v === "string") return v.trim() ? [v.trim()] : [];
  if (Array.isArray(v)) return v.flatMap((x) => termsOf(x));
  if (v && typeof v === "object" && "value" in v) return termsOf((v as { value: unknown }).value);
  return [];
}

function findSummary(f: Filters): string {
  const buckets: string[][] = [];
  const push = (...vals: unknown[]) => {
    const terms = vals.flatMap((v) => termsOf(v));
    if (terms.length) buckets.push(terms);
  };
  // People-find match groups carry their criteria as chips — fold them in.
  if (Array.isArray(f.matchGroups)) {
    for (const g of f.matchGroups) {
      const chips = (g as { chips?: unknown })?.chips;
      if (Array.isArray(chips)) {
        for (const field of ["title", "seniority", "country", "industry"] as const) {
          push(chips.filter((c) => (c as { field?: string })?.field === field));
        }
      }
    }
  }
  push(f.titleChips, f.title); // job titles (people)
  push(f.seniority);
  push(f.industry, f.companyIndustry);
  push(f.location);
  push(f.countryChips, f.country);
  push(f.size);
  push(f.type);
  push(f.targetCompanies, f.companyName);
  push(f.domain);
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const bucket of buckets) {
    for (const term of bucket) {
      const key = term.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      parts.push(term);
    }
  }
  if (parts.length === 0) return "Find search — no filters set";
  const line = parts.join(" · ");
  return line.length > 110 ? `${line.slice(0, 107)}…` : line;
}

export function segmentDetail(
  t: { sourceType: string; filters: string },
  tableNameById?: Map<string, string>,
): string {
  const f = parseFilters(t.filters);
  const importedFrom = typeof f.importedFrom === "string" ? f.importedFrom : "";
  if (importedFrom === "hubspot") {
    const list = typeof f.hubspotListName === "string" && f.hubspotListName.trim() ? f.hubspotListName.trim() : "";
    return list ? `Imported from HubSpot — ${list}` : "Imported from HubSpot";
  }
  if (importedFrom === "csv") return "Imported from CSV";
  if (importedFrom) {
    const srcName = tableNameById?.get(importedFrom);
    return srcName ? `Imported from “${srcName}”` : "Imported from another table";
  }
  if (t.sourceType === "demo") return "Sample data";
  if (t.sourceType === "companies" || t.sourceType === "people") return findSummary(f);
  if (t.sourceType === "import") return "Imported";
  return t.sourceType;
}
