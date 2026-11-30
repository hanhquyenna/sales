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
  logo?: string; // self-hosted real brand logo under public/logos/ (absent = monogram fallback)
  hue: string; // monogram tile color, used only when no real logo is available
}

export const PROVIDERS: ProviderDef[] = [
  // ---- Data vendors (the user's own accounts power find/verify/enrich) ----
  { key: "icypeas", name: "Icypeas", category: "Data", keyLabel: "API key", hint: "Find it in Icypeas under Settings, API.", logo: "/logos/icypeas.png", hue: "#0a7a44" },
  { key: "apollo", name: "Apollo.io", category: "Data", keyLabel: "API key", hint: "Find it in Apollo under Settings, Integrations, API.", logo: "/logos/apollo.png", hue: "#1f6feb" },
  { key: "prospeo", name: "Prospeo", category: "Data", keyLabel: "API key", hint: "Find it in Prospeo under Settings, API.", logo: "/logos/prospeo.png", hue: "#7c3aed" },
  { key: "findymail", name: "Findymail", category: "Data", keyLabel: "API key", hint: "Find it in Findymail under Settings, API.", logo: "/logos/findymail.png", hue: "#db2777" },
  { key: "hunter", name: "Hunter", category: "Data", keyLabel: "API key", hint: "Find it in Hunter under Settings, API.", logo: "/logos/hunter.png", hue: "#ea580c" },
  { key: "leadmagic", name: "LeadMagic", category: "Data", keyLabel: "API key", hint: "Find it in LeadMagic under Settings, API keys.", logo: "/logos/leadmagic.svg", hue: "#0891b2" },
  { key: "enrow", name: "Enrow", category: "Data", keyLabel: "API key", hint: "Find it in Enrow under Settings, API. Paid plans include the API key.", logo: "/logos/enrow.png", hue: "#4d7c0f" },
  { key: "millionverifier", name: "MillionVerifier", category: "Data", keyLabel: "API key", hint: "Find it in MillionVerifier under API.", logo: "/logos/millionverifier.png", hue: "#0f766e" },
  { key: "reoon", name: "Reoon", category: "Data", keyLabel: "API key", hint: "Find it in Reoon under API, API keys.", logo: "/logos/reoon.png", hue: "#9333ea" },
  { key: "people-data-labs", name: "People Data Labs", category: "Data", keyLabel: "API key", hint: "Find it in the People Data Labs dashboard under API keys.", logo: "/logos/people-data-labs.png", hue: "#b45309" },
  { key: "coresignal", name: "Coresignal", category: "Data", keyLabel: "API key", hint: "Find it in the Coresignal dashboard under API keys.", logo: "/logos/coresignal.png", hue: "#0369a1" },
  { key: "rocketreach", name: "RocketReach", category: "Data", keyLabel: "API key", hint: "Find it in RocketReach under Account, API.", logo: "/logos/rocketreach.png", hue: "#be123c" },

  // ---- CRM destinations ----
  { key: "hubspot", name: "HubSpot", category: "CRM", keyLabel: "Service Key", hint: "Create one in HubSpot under Development, Keys, Service keys, with contacts read and write scopes.", logo: "/logos/hubspot.svg", hue: "#e8590c" },
  { key: "pipedrive", name: "Pipedrive", category: "CRM", keyLabel: "Personal API token", hint: "Find it in Pipedrive under Personal preferences, API.", logo: "/logos/pipedrive.png", hue: "#1a7f37" },
  { key: "attio", name: "Attio", category: "CRM", keyLabel: "Workspace API key", hint: "Find it in Attio under Workspace settings, Developers, API keys.", logo: "/logos/attio.png", hue: "#111827" },
  { key: "close", name: "Close", category: "CRM", keyLabel: "API key", hint: "Find it in Close under Settings, API keys.", logo: "/logos/close.png", hue: "#2563eb" },

  // ---- Destinations ----
  { key: "airtable", name: "Airtable", category: "Destination", keyLabel: "Personal access token", hint: "Create one in Airtable under Account, Developer hub, Personal access tokens.", logo: "/logos/airtable.svg", hue: "#f59e0b" },
  { key: "notion", name: "Notion", category: "Destination", keyLabel: "Integration token", hint: "Create an internal integration in Notion under Settings, Connections, and share the database with it.", logo: "/logos/notion.svg", hue: "#111827" },
  { key: "coda", name: "Coda", category: "Destination", keyLabel: "API token", hint: "Find it in Coda under Account settings, API settings.", logo: "/logos/coda.svg", hue: "#d92d20" },

  // ---- Outreach ----
  { key: "instantly", name: "Instantly", category: "Outreach", keyLabel: "API key", hint: "Find it in Instantly under Settings, Integrations, API.", logo: "/logos/instantly.png", hue: "#4f46e5" },
  { key: "smartlead", name: "Smartlead", category: "Outreach", keyLabel: "API key", hint: "Find it in Smartlead under Settings, API. The API is on the Pro plan and up.", logo: "/logos/smartlead.png", hue: "#0ea5e9" },
  { key: "lemlist", name: "Lemlist", category: "Outreach", keyLabel: "API key", hint: "Find it in Lemlist under Settings, Integrations, API.", logo: "/logos/lemlist.png", hue: "#f97316" },
  { key: "reply", name: "Reply.io", category: "Outreach", keyLabel: "API key", hint: "Find it in Reply under Settings, API.", logo: "/logos/reply.png", hue: "#16a34a" },
  { key: "heyreach", name: "HeyReach", category: "Outreach", keyLabel: "API key", hint: "Find it in HeyReach under Settings, API.", logo: "/logos/heyreach.png", hue: "#7c3aed" },
  { key: "salesforge", name: "Salesforge", category: "Outreach", keyLabel: "API key", hint: "Find it in Salesforge under Settings, API. The API is on the Growth plan.", logo: "/logos/salesforge.png", hue: "#b45309" },

  // ---- AI models ----
  { key: "openai", name: "OpenAI", category: "AI", keyLabel: "API key", hint: "Create one in the OpenAI dashboard under API keys.", logo: "/logos/openai.svg", hue: "#0f766e" },
  { key: "anthropic", name: "Anthropic", category: "AI", keyLabel: "API key", hint: "Create one in the Anthropic Console under API keys.", logo: "/logos/anthropic.svg", hue: "#b45309" },
  { key: "gemini", name: "Google Gemini", category: "AI", keyLabel: "API key", hint: "Create one free in Google AI Studio under API keys.", logo: "/logos/gemini.svg", hue: "#2563eb" },
  { key: "perplexity", name: "Perplexity", category: "AI", keyLabel: "API key", hint: "Create one in Perplexity under Settings, API.", logo: "/logos/perplexity.svg", hue: "#0891b2" },
  { key: "mistral", name: "Mistral", category: "AI", keyLabel: "API key", hint: "Create one in the Mistral console under API keys. Billing must be active.", logo: "/logos/mistral.svg", hue: "#ea580c" },

  // ---- Scraping and lead sources ----
  { key: "apify", name: "Apify", category: "Scraping", keyLabel: "API token", hint: "Find it in Apify under Settings, Integrations, API tokens.", logo: "/logos/apify.svg", hue: "#65a30d" },
  { key: "phantombuster", name: "PhantomBuster", category: "Scraping", keyLabel: "API key", hint: "Find it in PhantomBuster under your workspace settings, API.", logo: "/logos/phantombuster.svg", hue: "#6d28d9" },
  { key: "bright-data", name: "Bright Data", category: "Scraping", keyLabel: "API key", hint: "Find it in Bright Data under Settings, API tokens.", logo: "/logos/bright-data.png", hue: "#0369a1" },
  { key: "zenrows", name: "ZenRows", category: "Scraping", keyLabel: "API key", hint: "Find it in ZenRows under API keys.", logo: "/logos/zenrows.svg", hue: "#0d9488" },
  { key: "typeform", name: "Typeform", category: "Lead capture", keyLabel: "Personal access token", hint: "Create one in Typeform under Settings, Personal tokens.", logo: "/logos/typeform.svg", hue: "#111827" },

  // ---- Notifications and automation ----
  { key: "slack", name: "Slack", category: "Notifications", keyLabel: "Incoming Webhook URL", hint: "Create an Incoming Webhook in Slack for the channel you want run updates posted to, then paste its URL.", logo: "/logos/slack.svg", hue: "#611f69" },
  { key: "microsoft-teams", name: "Microsoft Teams", category: "Notifications", keyLabel: "Webhook URL", hint: "Add an Incoming Webhook through the Teams Workflows app, then paste its URL.", logo: "/logos/microsoft-teams.svg", hue: "#4b53bc" },
  { key: "webhooks", name: "Webhooks", category: "Automation", keyLabel: "Webhook URL", hint: "Any HTTPS URL that should receive signed JSON events from BeeBlast, including Zapier and Make catch hooks.", logo: "/logos/webhooks.svg", hue: "#374151" },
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

// Two-letter monogram, used as the tile fallback for the rare provider
// whose real logo could not be obtained (no provider currently lacks
// one; every provider has a self-hosted logo under public/logos/).
export function providerMonogram(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}
