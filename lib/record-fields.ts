import { COMPANY_SIZES, INDUSTRIES, REVENUE_RANGES } from "./find-fields";

const SENIORITY = ["Founder", "Owner", "Board member", "Partner", "C-suite", "VP", "Director", "Head", "Manager", "Senior", "Mid-level", "Entry"];
const COMPANY_TYPES = ["Private company", "Private limited company", "Public company", "Non-profit", "Partnership"];

export type RecordField = { key: string; label: string; options?: readonly string[] };
export type RecordData = Record<string, unknown> & {
  _edits?: Record<string, { by: string; at: string }>;
};

export const PERSON_FIELDS: readonly RecordField[] = [
  { key: "title", label: "Job title" },
  { key: "seniority", label: "Seniority", options: SENIORITY },
  { key: "location", label: "Location" },
  { key: "email", label: "Email" },
  { key: "mobile", label: "Mobile" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "inRole", label: "In role" },
  { key: "previousCompany", label: "Before" },
  { key: "stage", label: "Stage" },
  { key: "owner", label: "Owner" },
];

export const COMPANY_FIELDS: readonly RecordField[] = [
  { key: "domain", label: "Website" },
  { key: "industry", label: "Industry", options: INDUSTRIES },
  { key: "size", label: "Size", options: COMPANY_SIZES.map((range) => `${range} employees`) },
  { key: "employees", label: "Employees" },
  { key: "founded", label: "Founded" },
  { key: "revenue", label: "Revenue", options: REVENUE_RANGES },
  { key: "type", label: "Company type", options: COMPANY_TYPES },
  { key: "location", label: "Head office" },
  { key: "linkedin", label: "LinkedIn" },
];

export function fieldValue(data: RecordData, key: string): string {
  const cell = data[key];
  if (typeof cell === "string") return cell;
  if (cell && typeof cell === "object" && "value" in cell && typeof cell.value === "string") {
    return cell.value;
  }
  return "";
}

export function applyEdit(data: RecordData, key: string, value: string, editedBy: string, at: string): RecordData {
  return { ...data, [key]: value, _edits: { ...data._edits, [key]: { by: editedBy, at } } };
}

export function isEdited(data: RecordData, key: string): boolean {
  return Boolean(data._edits && Object.hasOwn(data._edits, key));
}

export function normaliseSize(raw: string): string {
  const size = raw.trim().replace(/\s+employees?$/i, "").replace(/[–—]/g, "-");
  if (COMPANY_SIZES.includes(size)) return `${size} employees`;
  if (!/^\d+$/.test(size) || Number(size) === 0) return raw;
  const count = Number(size);
  const range = COMPANY_SIZES.find((option) => {
    const [min, max] = option.split("-");
    return max ? count >= Number(min) && count <= Number(max) : count >= Number(min.replace("+", ""));
  });
  return range ? `${range} employees` : raw;
}

export function companyKey(data: RecordData): string {
  const domain = fieldValue(data, "domain").trim();
  if (!domain) return "";
  try {
    const url = new URL(domain.includes("://") ? domain : `https://${domain}`);
    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}
