// ---- Table kind (AUD-258, 1 Dec 2026) ----
// Clay keeps object types in their own tables, and the owner decided the
// same for us: a Find append may only land in a same-kind table
// (companies → company tables, people → person tables). DataTable has no
// kind column — sourceType carries it wherever the table's origin says
// so, and the rows themselves say so for imports.
//
// Pure module: no prisma, no server imports — safe to use anywhere.
import type { EntityKind } from "./dedupe";

export type TableKind = EntityKind; // "person" | "company"
export type ResolvedTableKind = TableKind | "unknown";

// Kind from the table's origin. "demo" is the signup sample table
// ("UK Engineering Employers") — company rows that happen to carry a
// hiring-manager name, so they are companies, not people. "import" says
// nothing about kind: the rows decide (see inferTableKindFromRows).
export function tableKindForSourceType(sourceType: string): ResolvedTableKind {
  switch (String(sourceType || "")) {
    case "companies":
    case "demo":
      return "company";
    case "people":
      return "person";
    default:
      return "unknown";
  }
}

// Kind from a table's rows, for tables whose origin does not say
// (imports). Email is the person-identity field: a table whose rows
// mostly carry a person's email is a people table; company rows
// (including the sample table's shape, which carries a hiring-manager
// name and title but no email) carry none. Majority wins so one generic
// info@ row cannot flip a company table; an empty table is unknown —
// nothing is in it to conflict with, so the first append sets its
// content kind.
export function inferTableKindFromRows(rows: Array<Record<string, any>>): ResolvedTableKind {
  if (!rows || rows.length === 0) return "unknown";
  let withEmail = 0;
  for (const r of rows) {
    const email = String(r?.email ?? "").trim();
    if (email.includes("@")) withEmail++;
  }
  return withEmail * 2 > rows.length ? "person" : "company";
}

// One call for both signals: a known origin wins, otherwise the rows
// decide. `rows` may be omitted (or empty) when only the origin is
// available — then an import table resolves "unknown".
export function resolveTableKind(sourceType: string, rows?: Array<Record<string, any>>): ResolvedTableKind {
  const fromOrigin = tableKindForSourceType(sourceType);
  if (fromOrigin !== "unknown") return fromOrigin;
  return inferTableKindFromRows(rows ?? []);
}

// The find kind ("companies" | "people") as a table kind.
export function tableKindForFind(kind: "companies" | "people"): TableKind {
  return kind === "people" ? "person" : "company";
}
