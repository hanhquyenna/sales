// AUD-271 — "Write with AI" column config: the pure, client-safe half
// of lib/ai-write.ts (no node imports, so the table UI can import it).
// One column = one writing setup, written once by the user: a brief,
// an output mode, an optional fallback text, the fields a row must
// have before we write for it, and which parts of the workspace
// Knowledge Hub the writing may use.

export type AiWriteMode = "email" | "snippet";

export interface AiWriteConfig {
  brief: string;
  mode: AiWriteMode;
  fallbackText: string;
  requiredFields: string[];
  useCompanyDescription: boolean;
  useIcp: boolean;
  usePersonas: boolean;
  useFiles: boolean;
  // Amendment 3: the row's company homepage, fetched by OUR fetcher
  // (never by the model), may feed the fact block. Default ON.
  useWebsiteFacts: boolean;
  // Amendment 3: one example email the user pastes — the writing
  // mirrors its structure and tone, never its facts. "" = none.
  exampleEmail: string;
}

export const DEFAULT_REQUIRED_FIELDS = ["firstName", "company"];

export function defaultAiWriteConfig(): AiWriteConfig {
  return {
    brief: "",
    mode: "email",
    fallbackText: "",
    requiredFields: [...DEFAULT_REQUIRED_FIELDS],
    useCompanyDescription: true,
    useIcp: true,
    usePersonas: true,
    useFiles: true,
    useWebsiteFacts: true,
    exampleEmail: "",
  };
}

const MAX_REQUIRED_FIELDS = 12;

export function parseAiWriteConfig(raw: string | null | undefined): AiWriteConfig {
  const d = defaultAiWriteConfig();
  if (!raw) return d;
  try {
    const v = JSON.parse(raw) as Partial<AiWriteConfig>;
    return {
      brief: typeof v.brief === "string" ? v.brief.slice(0, 4000) : "",
      mode: v.mode === "snippet" ? "snippet" : "email",
      fallbackText: typeof v.fallbackText === "string" ? v.fallbackText.slice(0, 2000) : "",
      requiredFields:
        Array.isArray(v.requiredFields) && v.requiredFields.every((f) => typeof f === "string")
          ? [...new Set(v.requiredFields)].slice(0, MAX_REQUIRED_FIELDS)
          : [...DEFAULT_REQUIRED_FIELDS],
      useCompanyDescription: v.useCompanyDescription !== false,
      useIcp: v.useIcp !== false,
      usePersonas: v.usePersonas !== false,
      useFiles: v.useFiles !== false,
      useWebsiteFacts: v.useWebsiteFacts !== false,
      exampleEmail: typeof v.exampleEmail === "string" ? v.exampleEmail.slice(0, 3000) : "",
    };
  } catch {
    return d;
  }
}

// Friendly names for lead fields — used in the config ("Rows must
// have…") and in the plain skip message in the cell ("Skipped —
// missing company").
export const AI_WRITE_FIELD_LABELS: Record<string, string> = {
  firstName: "first name",
  lastName: "last name",
  fullName: "full name",
  company: "company",
  title: "job title",
  domain: "company domain",
  email: "email",
  linkedinUrl: "LinkedIn URL",
  industry: "industry",
  location: "location",
  seniority: "seniority",
  companySize: "company size",
  description: "description",
};

export function aiWriteFieldLabel(key: string): string {
  return AI_WRITE_FIELD_LABELS[key] ?? key.replace(/[_-]+/g, " ");
}

// The lead fields a user can pick from when configuring required
// fields, before table-specific base fields are added by the UI.
export const STANDARD_LEAD_FIELDS = Object.keys(AI_WRITE_FIELD_LABELS);
