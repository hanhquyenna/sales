import type { RecordData } from "./record-fields";

const callDateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
});

export function showCallDate(value: string): string {
  return callDateFormat.format(new Date(value));
}

export function savedCallMessage(result: {
  next?: { title: string; dueAt: string };
  stopped?: string;
  nothingScheduled?: boolean;
}): string {
  if (result.next) return `Next: ${result.next.title}, ${showCallDate(result.next.dueAt)}`;
  if (result.stopped) return `Follow-ups stopped: ${result.stopped}`;
  if (result.nothingScheduled) return "Saved. Nothing scheduled";
  return "Saved";
}

export function parseCallRecord(raw: string): RecordData {
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    return {};
  }
  return {};
}

// As in the record details route, the first exact companyKey match wins.
// The caller supplies companies in creation order.
export function matchCompany(
  person: RecordData,
  companies: readonly RecordData[],
  companyKey: (data: RecordData) => string,
): RecordData | null {
  const key = companyKey(person);
  return key ? companies.find((company) => companyKey(company) === key) ?? null : null;
}

export function savedFit(data: RecordData): number | undefined {
  for (const cell of [data.fitScore, data.fit, data.score]) {
    const value = cell && typeof cell === "object" && "value" in cell ? cell.value : cell;
    if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) continue;
    const score = Number(value);
    if (Number.isFinite(score)) return score;
  }
}

// Keep the original order for ties and put people without a score last.
export function sortSavedQueue<T extends { score?: number }>(people: readonly T[]): T[] {
  return [...people].sort(({ score: left }, { score: right }) => {
    if (left === undefined) return right === undefined ? 0 : 1;
    return right === undefined ? -1 : right - left;
  });
}
