// Settings > Connections - the bring-your-own-key provider catalog.
//
// Scope rule (connect-research, 29 Nov 2026): a provider appears here only
// when connecting is "paste a credential from your own account" - an API
// key, a personal token, or a webhook URL. OAuth-only providers (Salesforce,
// Zoho, Google Sheets...) are NOT listed; Clay's full directory is not
// copied. Every provider starts "Disconnected"; a workspace row flips to
// "Connected" only when a key is actually saved for it (Connection table).

export type ConnectionCategory =
  | "Data"
  | "CRM"
  | "Destination"
  | "Outreach"
  | "AI"
  | "Scraping"
  | "Notifications"
  | "Automation"
  | "Lead capture";

export interface ProviderDef {
  key: string;
  name: string;
  category: ConnectionCategory;
  keyLabel: string; // label of the credential field, e.g. "API key"
  hint: string; // one line: where the user creates the credential
  hue: string; // monogram tile color (our own mark, not the brand logo)
}

export const PROVIDERS: ProviderDef[] = [
  // ---- Data vendors (the user's own accounts power find/verify/enrich) ----
  { key: "icypeas", name: "Icypeas", category: "Data", keyLabel: "API key", hint: "Find it in Icypeas under Settings, API.", hue: "#0a7a44" },
  { key: "apollo", name: "Apollo.io", category: "Data", keyLabel: "API key", hint: "Find it in Apollo under Settings, Integrations, API.", hue: "#1f6feb" },
  { key: "prospeo", name: "Prospeo", category: "Data", keyLabel: "API key", hint: "Find it in Prospeo under Settings, API.", hue: "#7c3aed" },
  { key: "findymail", name: "Findymail", category: "Data", keyLabel: "API key", hint: "Find it in Findymail under Settings, API.", hue: "#db2777" },
  { key: "hunter", name: "Hunter", category: "Data", keyLabel: "API key", hint: "Find it in Hunter under Settings, API.", hue: "#ea580c" },
  { key: "leadmagic", name: "LeadMagic", category: "Data", keyLabel: "API key", hint: "Find it in LeadMagic under Settings, API keys.", hue: "#0891b2" },
  { key: "enrow", name: "Enrow", category: "Data", keyLabel: "API key", hint: "Find it in Enrow under Settings, API. Paid plans include the API key.", hue: "#4d7c0f" },
  { key: "millionverifier", name: "MillionVerifier", category: "Data", keyLabel: "API key", hint: "Find it in MillionVerifier under API.", hue: "#0f766e" },
  { key: "reoon", name: "Reoon", category: "Data", keyLabel: "API key", hint: "Find it in Reoon under API, API keys.", hue: "#9333ea" },
  { key: "people-data-labs", name: "People Data Labs", category: "Data", keyLabel: "API key", hint: "Find it in the People Data Labs dashboard under API keys.", hue: "#b45309" },
  { key: "coresignal", name: "Coresignal", category: "Data", keyLabel: "API key", hint: "Find it in the Coresignal dashboard under API keys.", hue: "#0369a1" },
  { key: "rocketreach", name: "RocketReach", category: "Data", keyLabel: "API key", hint: "Find it in RocketReach under Account, API.", hue: "#be123c" },

  // ---- CRM destinations ----
  { key: "hubspot", name: "HubSpot", category: "CRM", keyLabel: "Service Key", hint: "Create one in HubSpot under Development, Keys, Service keys, with contacts read and write scopes.", hue: "#e8590c" },
  { key: "pipedrive", name: "Pipedrive", category: "CRM", keyLabel: "Personal API token", hint: "Find it in Pipedrive under Personal preferences, API.", hue: "#1a7f37" },
  { key: "attio", name: "Attio", category: "CRM", keyLabel: "Workspace API key", hint: "Find it in Attio under Workspace settings, Developers, API keys.", hue: "#111827" },
  { key: "close", name: "Close", category: "CRM", keyLabel: "API key", hint: "Find it in Close under Settings, API keys.", hue: "#2563eb" },

  // ---- Destinations ----
  { key: "airtable", name: "Airtable", category: "Destination", keyLabel: "Personal access token", hint: "Create one in Airtable under Account, Developer hub, Personal access tokens.", hue: "#f59e0b" },
  { key: "notion", name: "Notion", category: "Destination", keyLabel: "Integration token", hint: "Create an internal integration in Notion under Settings, Connections, and share the database with it.", hue: "#111827" },
  { key: "coda", name: "Coda", category: "Destination", keyLabel: "API token", hint: "Find it in Coda under Account settings, API settings.", hue: "#d92d20" },

  // ---- Outreach ----
  { key: "instantly", name: "Instantly", category: "Outreach", keyLabel: "API key", hint: "Find it in Instantly under Settings, Integrations, API.", hue: "#4f46e5" },
  { key: "smartlead", name: "Smartlead", category: "Outreach", keyLabel: "API key", hint: "Find it in Smartlead under Settings, API. The API is on the Pro plan and up.", hue: "#0ea5e9" },
  { key: "lemlist", name: "Lemlist", category: "Outreach", keyLabel: "API key", hint: "Find it in Lemlist under Settings, Integrations, API.", hue: "#f97316" },
  { key: "reply", name: "Reply.io", category: "Outreach", keyLabel: "API key", hint: "Find it in Reply under Settings, API.", hue: "#16a34a" },
  { key: "heyreach", name: "HeyReach", category: "Outreach", keyLabel: "API key", hint: "Find it in HeyReach under Settings, API.", hue: "#7c3aed" },
  { key: "salesforge", name: "Salesforge", category: "Outreach", keyLabel: "API key", hint: "Find it in Salesforge under Settings, API. The API is on the Growth plan.", hue: "#b45309" },

  // ---- AI models ----
  { key: "openai", name: "OpenAI", category: "AI", keyLabel: "API key", hint: "Create one in the OpenAI dashboard under API keys.", hue: "#0f766e" },
  { key: "anthropic", name: "Anthropic", category: "AI", keyLabel: "API key", hint: "Create one in the Anthropic Console under API keys.", hue: "#b45309" },
  { key: "gemini", name: "Google Gemini", category: "AI", keyLabel: "API key", hint: "Create one free in Google AI Studio under API keys.", hue: "#2563eb" },
  { key: "perplexity", name: "Perplexity", category: "AI", keyLabel: "API key", hint: "Create one in Perplexity under Settings, API.", hue: "#0891b2" },
  { key: "mistral", name: "Mistral", category: "AI", keyLabel: "API key", hint: "Create one in the Mistral console under API keys. Billing must be active.", hue: "#ea580c" },

  // ---- Scraping and lead sources ----
  { key: "apify", name: "Apify", category: "Scraping", keyLabel: "API token", hint: "Find it in Apify under Settings, Integrations, API tokens.", hue: "#65a30d" },
  { key: "phantombuster", name: "PhantomBuster", category: "Scraping", keyLabel: "API key", hint: "Find it in PhantomBuster under your workspace settings, API.", hue: "#6d28d9" },
  { key: "bright-data", name: "Bright Data", category: "Scraping", keyLabel: "API key", hint: "Find it in Bright Data under Settings, API tokens.", hue: "#0369a1" },
  { key: "zenrows", name: "ZenRows", category: "Scraping", keyLabel: "API key", hint: "Find it in ZenRows under API keys.", hue: "#0d9488" },
  { key: "typeform", name: "Typeform", category: "Lead capture", keyLabel: "Personal access token", hint: "Create one in Typeform under Settings, Personal tokens.", hue: "#111827" },

  // ---- Notifications and automation ----
  { key: "slack", name: "Slack", category: "Notifications", keyLabel: "Incoming Webhook URL", hint: "Create an Incoming Webhook in Slack for the channel you want run updates posted to, then paste its URL.", hue: "#611f69" },
  { key: "microsoft-teams", name: "Microsoft Teams", category: "Notifications", keyLabel: "Webhook URL", hint: "Add an Incoming Webhook through the Teams Workflows app, then paste its URL.", hue: "#4b53bc" },
  { key: "webhooks", name: "Webhooks", category: "Automation", keyLabel: "Webhook URL", hint: "Any HTTPS URL that should receive signed JSON events from Quarry, including Zapier and Make catch hooks.", hue: "#374151" },
];

export const PROVIDER_BY_KEY: Record<string, ProviderDef> = Object.fromEntries(
  PROVIDERS.map((p) => [p.key, p]),
);

// Display form of a stored credential: first 3 characters, dots, last 4.
// Short secrets are fully hidden. The full secret never leaves the server.
export function maskSecret(secret: string): string {
  const s = secret.trim();
  if (s.length <= 8) return "••••••••";
  return `${s.slice(0, 3)}••••${s.slice(-4)}`;
}

// Two-letter monogram for the provider tile (our own mark, not a logo).
export function providerMonogram(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}
