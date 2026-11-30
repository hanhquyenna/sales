"use client";
import { useMemo, useState } from "react";
import Link from "next/link";

/* Integrations directory: the providers a user can connect with their own
   account (bring-your-own-key), from the 29 Nov connect research
   (CONNECT NOW set). Copy states what the connection does and how it
   connects. Nothing here claims a connection exists before the user
   makes one in Settings > Connections.
   Logos are the providers' real brand artwork, self-hosted under
   public/logos/ (same files as Settings > Connections). Every entry
   now has a sourced logo; the monogram tile remains only as a safety
   fallback for any future entry whose logo cannot be sourced - never
   a drawn fake. */

export type Entry = {
  name: string;
  category: string;
  method: string;
  body: string;
  logo?: string;
};

const CATEGORIES = ["All", "Data", "CRM and destinations", "Outreach", "AI models", "Scraping and capture", "Notifications and automation"];

export const ENTRIES: Entry[] = [
  // Data (user's own accounts)
  { name: "Icypeas", category: "Data", method: "API key", logo: "/logos/icypeas.png", body: "Run find-email and verify columns on your own Icypeas credits, inside your BeeBlast tables." },
  { name: "Apollo", category: "Data", method: "API key", logo: "/logos/apollo.png", body: "Search and enrich from your own Apollo account inside BeeBlast. Your account, your data, your terms." },
  { name: "Prospeo", category: "Data", method: "API key", logo: "/logos/prospeo.png", body: "Find email and mobile columns powered by your own Prospeo plan." },
  { name: "Findymail", category: "Data", method: "API key", logo: "/logos/findymail.png", body: "Find and verify email columns on your own Findymail credits." },
  { name: "Hunter", category: "Data", method: "API key", logo: "/logos/hunter.png", body: "Find and verify email columns on your own Hunter plan." },
  { name: "LeadMagic", category: "Data", method: "API key", logo: "/logos/leadmagic.svg", body: "Find email and mobile columns on your own LeadMagic account." },
  { name: "Enrow", category: "Data", method: "API key", logo: "/logos/enrow.png", body: "Find and verify email columns on your own Enrow credits." },
  { name: "MillionVerifier", category: "Data", method: "API key", logo: "/logos/millionverifier.png", body: "Bulk verification columns on your own MillionVerifier account." },
  { name: "Reoon", category: "Data", method: "API key", logo: "/logos/reoon.png", body: "Verify columns on your own Reoon account, with its generous free tier." },
  { name: "People Data Labs", category: "Data", method: "API key", logo: "/logos/people-data-labs.png", body: "Person and company enrichment columns on your own PDL account." },
  { name: "Coresignal", category: "Data", method: "API key", logo: "/logos/coresignal.png", body: "Enrichment columns built on your own Coresignal data." },
  // CRM and destinations
  { name: "HubSpot", category: "CRM and destinations", method: "Service key", logo: "/logos/hubspot.svg", body: "Push enriched rows into HubSpot as contacts and companies, deduped by email, and pull contacts back for suppression." },
  { name: "Pipedrive", category: "CRM and destinations", method: "API token", logo: "/logos/pipedrive.png", body: "Push rows as people, organizations and leads straight into your Pipedrive pipeline." },
  { name: "Attio", category: "CRM and destinations", method: "API key", logo: "/logos/attio.png", body: "Push rows as people and company records in Attio, matched on email and domain." },
  { name: "Close", category: "CRM and destinations", method: "API key", logo: "/logos/close.png", body: "Push rows as leads and contacts in Close, with activities logged against them." },
  { name: "Marketo", category: "CRM and destinations", method: "Client ID and secret", logo: "/logos/marketo.svg", body: "Push rows into Marketo as leads, add them to static lists and trigger campaigns." },
  { name: "Airtable", category: "CRM and destinations", method: "Access token", logo: "/logos/airtable.svg", body: "Append or update BeeBlast rows as records in a base and table you choose." },
  { name: "Notion", category: "CRM and destinations", method: "Connection token", logo: "/logos/notion.svg", body: "Create and update rows in a Notion database you share with the connection." },
  { name: "Coda", category: "CRM and destinations", method: "API token", logo: "/logos/coda.svg", body: "Insert or update rows in a table inside your Coda doc." },
  { name: "Typeform", category: "CRM and destinations", method: "Access token", logo: "/logos/typeform.svg", body: "Pull form responses straight into a BeeBlast table as new lead rows, ready to enrich." },
  // Outreach
  { name: "Instantly", category: "Outreach", method: "API key", logo: "/logos/instantly.png", body: "Push table rows into an Instantly campaign or lead list, up to 1,000 leads per call." },
  { name: "Smartlead", category: "Outreach", method: "API key", logo: "/logos/smartlead.png", body: "Push table rows into a Smartlead campaign as leads, ready to send." },
  { name: "Lemlist", category: "Outreach", method: "API key", logo: "/logos/lemlist.png", body: "Push table rows into a Lemlist campaign as leads." },
  { name: "Reply", category: "Outreach", method: "API key", logo: "/logos/reply.png", body: "Push table rows as contacts straight into a Reply sequence." },
  { name: "HeyReach", category: "Outreach", method: "API key", logo: "/logos/heyreach.png", body: "Push rows with LinkedIn URLs into a HeyReach LinkedIn campaign or list." },
  { name: "Salesforge", category: "Outreach", method: "API key", logo: "/logos/salesforge.png", body: "Push rows as contacts into a Salesforge sequence." },
  // AI models
  { name: "OpenAI", category: "AI models", method: "API key", logo: "/logos/openai.svg", body: "Power AI columns and agents: classify, summarise, draft outreach and extract fields, billed to your own account." },
  { name: "Anthropic", category: "AI models", method: "API key", logo: "/logos/anthropic.svg", body: "AI columns and agents on Claude models, strong for long-form research and writing." },
  { name: "Google Gemini", category: "AI models", method: "API key", logo: "/logos/gemini.svg", body: "AI columns and agents on Gemini, with a real free tier to start and search grounding built in." },
  { name: "Perplexity", category: "AI models", method: "API key", logo: "/logos/perplexity.svg", body: "Web-grounded research columns with citations, including people search for lead research." },
  { name: "Mistral", category: "AI models", method: "API key", logo: "/logos/mistral.svg", body: "EU-hosted AI columns and agents, plus OCR models that turn documents into rows." },
  // Scraping and capture
  { name: "Apify", category: "Scraping and capture", method: "API token", logo: "/logos/apify.svg", body: "Run Store actors for Maps, LinkedIn, Instagram and crawlers from a table; results land as rows." },
  { name: "PhantomBuster", category: "Scraping and capture", method: "API key", logo: "/logos/phantombuster.svg", body: "Launch your own Phantoms from BeeBlast and land their output in the table." },
  { name: "Bright Data", category: "Scraping and capture", method: "API key", logo: "/logos/bright-data.png", body: "Pull structured records from LinkedIn, Maps and social sources into tables." },
  { name: "ZenRows", category: "Scraping and capture", method: "API key", logo: "/logos/zenrows.svg", body: "Turn any URL in a table into clean HTML, Markdown or JSON." },
  // Notifications and automation
  { name: "Slack", category: "Notifications and automation", method: "Webhook URL", logo: "/logos/slack.svg", body: "Post a card to a channel when a run finishes: 500 verified leads ready." },
  { name: "Microsoft Teams", category: "Notifications and automation", method: "Webhook URL", logo: "/logos/microsoft-teams.svg", body: "Post a card to a Teams channel or chat when runs finish or rows land." },
  { name: "Webhooks", category: "Notifications and automation", method: "Your HTTPS URL", logo: "/logos/webhooks.svg", body: "BeeBlast posts signed events to any URL you give it, which also covers Zapier and Make catch hooks." },
];

const METHODS = ["All methods", ...Array.from(new Set(ENTRIES.map((e) => e.method)))];

// Card click-through target: the in-app connect flow, keyed by the
// provider keys in lib/connections.ts. Most keys are the slugified name;
// the exceptions live here. Marketo has no in-app provider (client ID +
// secret onboarding), so its card links to the Connections index instead
// of a connect deep link that would resolve to nothing.
const SLUG_EXCEPTIONS: Record<string, string | null> = {
  "Google Gemini": "gemini",
  Marketo: null,
};

function connectHref(name: string) {
  const slug = name in SLUG_EXCEPTIONS
    ? SLUG_EXCEPTIONS[name]
    : name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug ? `/app/settings/connections?connect=${slug}` : "/app/settings/connections";
}

function initials(name: string) {
  const words = name.replace(/[^a-zA-Z0-9 ]/g, "").split(" ").filter(Boolean);
  return (words[0]?.[0] ?? "") + (words[1]?.[0] ?? "");
}

function Accordion({ title, open, onToggle, children }: {
  title: string; open: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="border-b border-line pb-5">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center justify-between text-left">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">{title}</span>
        <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 text-ink-soft transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" aria-hidden>
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

function FilterList({ options, value, onPick, counts }: {
  options: string[]; value: string; onPick: (v: string) => void; counts: Map<string, number>;
}) {
  return (
    <div className="space-y-1">
      {options.map((o) => {
        const active = value === o;
        return (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            aria-pressed={active}
            className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2.5 text-left text-[14px] font-medium transition ${active ? "bg-ink text-white" : "hover:bg-white"}`}
          >
            {o}
            <span className={`text-[12px] ${active ? "text-white/70" : "text-ink-soft"}`}>{counts.get(o) ?? 0}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function Directory() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [method, setMethod] = useState("All methods");
  const [catOpen, setCatOpen] = useState(true);
  const [methodOpen, setMethodOpen] = useState(true);

  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    m.set("All", ENTRIES.length);
    for (const e of ENTRIES) m.set(e.category, (m.get(e.category) ?? 0) + 1);
    return m;
  }, []);
  const methodCounts = useMemo(() => {
    const m = new Map<string, number>();
    m.set("All methods", ENTRIES.length);
    for (const e of ENTRIES) m.set(e.method, (m.get(e.method) ?? 0) + 1);
    return m;
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENTRIES.filter((e) =>
      (cat === "All" || e.category === cat) &&
      (method === "All methods" || e.method === method) &&
      (!q || e.name.toLowerCase().includes(q) || e.body.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
    );
  }, [query, cat, method]);

  const filtered = query || cat !== "All" || method !== "All methods";
  const clearAll = () => { setQuery(""); setCat("All"); setMethod("All methods"); };

  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      {/* Filter rail: search + filter accordions, as on Clay's directory */}
      <aside>
        <div className="lg:sticky lg:top-28">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Search</span>
            {filtered && (
              <button type="button" onClick={clearAll} className="text-[12.5px] font-semibold text-ink underline underline-offset-2">Clear all</button>
            )}
          </div>
          <div className="relative mt-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations"
              className="w-full rounded-[8px] bg-white py-3 pl-4 pr-10 text-[14px] ring-1 ring-line outline-none placeholder:text-ink-soft/70 focus:ring-2 focus:ring-accent"
            />
            <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" fill="none" aria-hidden><circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.7" /><path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          </div>
          <div className="mt-7 space-y-5">
            <Accordion title="Category" open={catOpen} onToggle={() => setCatOpen(!catOpen)}>
              <FilterList options={CATEGORIES} value={cat} onPick={setCat} counts={catCounts} />
            </Accordion>
            <Accordion title="Connection method" open={methodOpen} onToggle={() => setMethodOpen(!methodOpen)}>
              <FilterList options={METHODS} value={method} onPick={setMethod} counts={methodCounts} />
            </Accordion>
          </div>
          <div className="mt-8 rounded-[12px] bg-tint-lime p-5">
            <div className="text-[14px] font-bold">Missing a tool?</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">Generic webhooks cover most systems we have not listed. Tell us what you run and we will look at it.</p>
            <a href="/contact" className="mt-3 inline-block text-[13px] font-bold text-accent hover:underline">Contact us →</a>
          </div>
        </div>
      </aside>

      {/* Grid */}
      <div>
        {/* Category chips */}
        <div className="mb-5 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const active = cat === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                aria-pressed={active}
                className={`rounded-[8px] px-3.5 py-2 text-[13px] font-semibold ring-1 transition ${active ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-line hover:bg-cream"}`}
              >
                {c}
              </button>
            );
          })}
        </div>
        <div className="mb-4 text-[13.5px] text-ink-soft">
          <span className="font-bold text-ink">{shown.length}</span> {shown.length === 1 ? "integration" : "integrations"}
          {cat !== "All" && <> in{" "}<span className="font-semibold text-ink">{cat}</span></>}
          {method !== "All methods" && <> via{" "}<span className="font-semibold text-ink">{method}</span></>}
          {query && <> matching{" "}<span className="font-semibold text-ink">“{query}”</span></>}
        </div>
        {shown.length === 0 ? (
          <div className="rounded-[12px] bg-white px-6 py-16 text-center ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/spot.png" alt="" className="mx-auto h-28 w-28 object-contain" />
            <div className="mt-5 text-lg font-bold">Nothing matches that search</div>
            <p className="mx-auto mt-2 max-w-sm text-[14.5px] text-ink-soft">Try a shorter name, or clear the filters. Generic webhooks can still connect most tools.</p>
            <button type="button" onClick={clearAll} className="mt-5 btn-site btn-site-primary btn-site-sm">Clear search and filters</button>
          </div>
        ) : (
          <div className={`grid gap-px overflow-hidden rounded-[12px] bg-line ring-1 ring-line ${shown.length === 1 ? "grid-cols-1" : shown.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
            {shown.map((e) => (
              <Link key={e.name} href={connectHref(e.name)} className="group flex flex-col bg-white p-6 transition duration-300 [transition-timing-function:cubic-bezier(0.075,0.82,0.165,1)] hover:bg-panel">
                <div className="flex items-start justify-between">
                  {e.logo ? (
                    <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[8px] bg-white ring-1 ring-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.logo} alt={`${e.name} logo`} className="max-h-8 max-w-8 object-contain" />
                    </span>
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-cream text-[15px] font-semibold text-ink-soft ring-1 ring-line" aria-hidden>{initials(e.name)}</span>
                  )}
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-soft">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden><circle cx="7.5" cy="7.5" r="4.5" stroke="currentColor" strokeWidth="1.6" /><path d="M11 11l5.5 5.5M14.5 14.5l2-2M12 12l1.8-1.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                    {e.method}
                  </span>
                </div>
                <h3 className="mt-4 text-[19px] font-bold tracking-tight">{e.name}</h3>
                <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-ink-soft">{e.body}</p>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="inline-block rounded-[8px] bg-cream px-2.5 py-1 text-[12px] font-semibold ring-1 ring-line">{e.category}</span>
                  <span className="text-[13px] font-bold text-accent group-hover:underline">Connect →</span>
                </div>
              </Link>
            ))}
            {/* White filler cells complete the last row so a filtered grid
                never shows a large empty grey (bg-line) panel. */}
            {shown.length >= 3 && Array.from({ length: (6 - (shown.length % 6)) % 6 }).map((_, i) => (
              <div key={`filler-${i}`} className="hidden bg-white sm:block" aria-hidden />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
