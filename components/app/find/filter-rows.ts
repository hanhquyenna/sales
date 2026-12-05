export function summaryFor(values: string[] | string): string {
  if (typeof values === "string") return values.trim() || "Any";
  const picked = [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  if (!picked.length) return "Any";
  return picked.length === 1 ? picked[0] : `${picked[0]} +${picked.length - 1}`;
}

export function ruleValues(
  rules: readonly { value: string; operator: string; disabled?: boolean }[],
  exclude = false,
) {
  const included: string[] = [];
  const excluded: string[] = [];
  const empty: string[] = [];
  for (const rule of rules) {
    if (rule.disabled) continue;
    if (rule.operator === "is empty" || rule.operator === "isn't empty") {
      empty.push(rule.operator === "is empty" ? "Empty" : "Not empty");
      continue;
    }
    const value = rule.value.trim();
    if (!value) continue;
    const negative = rule.operator.startsWith("is not") || rule.operator.startsWith("doesn't ");
    (exclude !== negative ? excluded : included).push(value);
  }
  return { included, excluded, empty };
}

export function ruleSummary({ included, excluded, empty }: ReturnType<typeof ruleValues>): string {
  return [
    included.length ? summaryFor(included) : "",
    excluded.length ? `Not: ${summaryFor(excluded)}` : "",
    ...new Set(empty),
  ].filter(Boolean).join(", ");
}

export function matchesRuleValue(
  rule: { value: string; operator: string },
  value: string,
  commaSeparated = false,
): boolean {
  if (rule.operator === "is empty" || rule.operator === "isn't empty") return false;
  const values = commaSeparated ? rule.value.split(",") : [rule.value];
  return values.some((part) => part.trim().toLowerCase() === value.trim().toLowerCase());
}

export function enableOrAddRule<T extends { disabled?: boolean }>(
  rules: T[],
  matches: (rule: T) => boolean,
  add: () => T[],
): T[] {
  const existing = rules.find((rule) => !rule.disabled && matches(rule)) ?? rules.find(matches);
  if (!existing) return add();
  if (!existing.disabled) return rules;
  return rules.map((rule) => rule === existing ? { ...rule, disabled: false } : rule);
}

export function visibleOptions(all: string[], selected: string[], query: string, limit = 60) {
  const needle = query.trim().toLowerCase();
  const matches = [...new Set([...selected, ...all])].filter(
    (option) => option && option.toLowerCase().includes(needle),
  );
  return { shown: matches.slice(0, limit), total: matches.length };
}

export function rowsToShow<T extends { id: string; group: string; applied: boolean }>(
  entries: T[],
  added: ReadonlySet<string>,
): T[] {
  return entries.filter((entry) => entry.group === "Popular" || entry.applied || added.has(entry.id));
}
