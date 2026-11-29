"use client";
import { useMemo, useState } from "react";

/* Integrations directory: the providers a user can connect with their own
   account (bring-your-own-key), from the 29 Nov connect research
   (CONNECT NOW set). Copy states what the connection does and how it
   connects. Nothing here claims a connection exists before the user
   makes one in Settings > Connections. */

export type Entry = {
  name: string;
  category: string;
  method: string;
  body: string;
  tint: string;
};

const CATEGORIES = ["All", "Data", "CRM and destinations", "Outreach", "AI models", "Scraping and capture", "Notifications and automation"];

export const ENTRIES: Entry[] = [
  // Data (user's own accounts)
  { name: "Icypeas", category: "Data", method: "API key", tint: "bg-pop-blue", body: "Run find-email and verify columns on your own Icypeas credits, inside your Quarry tables." },
  { name: "Apollo", category: "Data", method: "API key", tint: "bg-pop-purple", body: "Search and enrich from your own Apollo account inside Quarry. Your account, your data, your terms." },
  { name: "Prospeo", category: "Data", method: "API key", tint: "bg-pop-lime", body: "Find email and mobile columns powered by your own Prospeo plan." },
  { name: "Findymail", category: "Data", method: "API key", tint: "bg-pop-peach", body: "Find and verify email columns on your own Findymail credits." },
  { name: "Hunter", category: "Data", method: "API key", tint: "bg-pop-peach", body: "Find and verify email columns on your own Hunter plan." },
  { name: "LeadMagic", category: "Data", method: "API key", tint: "bg-pop-blue", body: "Find email and mobile columns on your own LeadMagic account." },
  { name: "Enrow", category: "Data", method: "API key", tint: "bg-pop-pink", body: "Find and verify email columns on your own Enrow credits." },
  { name: "MillionVerifier", category: "Data", method: "API key", tint: "bg-pop-purple", body: "Bulk verification columns on your own MillionVerifier account." },
  { name: "Reoon", category: "Data", method: "API key", tint: "bg-accent", body: "Verify columns on your own Reoon account, with its generous free tier." },
  { name: "People Data Labs", category: "Data", method: "API key", tint: "bg-pop-blue", body: "Person and company enrichment columns on your own PDL account." },
  { name: "Coresignal", category: "Data", method: "API key", tint: "bg-pop-lime", body: "Enrichment columns built on your own Coresignal data." },
  // CRM and destinations
  { name: "HubSpot", category: "CRM and destinations", method: "Service key", tint: "bg-pop-peach", body: "Push enriched rows into HubSpot as contacts and companies, deduped by email, and pull contacts back for suppression." },
  { name: "Pipedrive", category: "CRM and destinations", method: "API token", tint: "bg-accent", body: "Push rows as people, organizations and leads straight into your Pipedrive pipeline." },
  { name: "Attio", category: "CRM and destinations", method: "API key", tint: "bg-pop-purple", body: "Push rows as people and company records in Attio, matched on email and domain." },
  { name: "Close", category: "CRM and destinations", method: "API key", tint: "bg-pop-blue", body: "Push rows as leads and contacts in Close, with activities logged against them." },
  { name: "Marketo", category: "CRM and destinations", method: "Client ID and secret", tint: "bg-pop-pink", body: "Push rows into Marketo as leads, add them to static lists and trigger campaigns." },
  { name: "Airtable", category: "CRM and destinations", method: "Access token", tint: "bg-pop-lime", body: "Append or update Quarry rows as records in a base and table you choose." },
  { name: "Notion", category: "CRM and destinations", method: "Connection token", tint: "bg-ink", body: "Create and update rows in a Notion database you share with the connection." },
  { name: "Coda", category: "CRM and destinations", method: "API token", tint: "bg-pop-peach", body: "Insert or update rows in a table inside your Coda doc." },
  { name: "Typeform", category: "CRM and destinations", method: "Access token", tint: "bg-ink", body: "Pull form responses straight into a Quarry table as new lead rows, ready to enrich." },
  // Outreach
  { name: "Instantly", category: "Outreach", method: "API key", tint: "bg-pop-blue", body: "Push table rows into an Instantly campaign or lead list, up to 1,000 leads per call." },
  { name: "Smartlead", category: "Outreach", method: "API key", tint: "bg-pop-purple", body: "Push table rows into a Smartlead campaign as leads, ready to send." },
  { name: "Lemlist", category: "Outreach", method: "API key", tint: "bg-pop-lime", body: "Push table rows into a Lemlist campaign as leads." },
  { name: "Reply", category: "Outreach", method: "API key", tint: "bg-pop-peach", body: "Push table rows as contacts straight into a Reply sequence." },
  { name: "HeyReach", category: "Outreach", method: "API key", tint: "bg-pop-blue", body: "Push rows with LinkedIn URLs into a HeyReach LinkedIn campaign or list." },
  { name: "Salesforge", category: "Outreach", method: "API key", tint: "bg-pop-pink", body: "Push rows as contacts into a Salesforge sequence." },
  // AI models
  { name: "OpenAI", category: "AI models", method: "API key", tint: "bg-ink", body: "Power AI columns and agents: classify, summarise, draft outreach and extract fields, billed to your own account." },
  { name: "Anthropic", category: "AI models", method: "API key", tint: "bg-pop-peach", body: "AI columns and agents on Claude models, strong for long-form research and writing." },
  { name: "Google Gemini", category: "AI models", method: "API key", tint: "bg-pop-blue", body: "AI columns and agents on Gemini, with a real free tier to start and search grounding built in." },
  { name: "Perplexity", category: "AI models", method: "API key", tint: "bg-accent", body: "Web-grounded research columns with citations, including people search for lead research." },
  { name: "Mistral", category: "AI models", method: "API key", tint: "bg-pop-peach", body: "EU-hosted AI columns and agents, plus OCR models that turn documents into rows." },
  // Scraping and capture
  { name: "Apify", category: "Scraping and capture", method: "API token", tint: "bg-ink", body: "Run Store actors for Maps, LinkedIn, Instagram and crawlers from a table; results land as rows." },
  { name: "PhantomBuster", category: "Scraping and capture", method: "API key", tint: "bg-pop-purple", body: "Launch your own Phantoms from Quarry and land their output in the table." },
  { name: "Bright Data", category: "Scraping and capture", method: "API key", tint: "bg-pop-blue", body: "Pull structured records from LinkedIn, Maps and social sources into tables." },
  { name: "ZenRows", category: "Scraping and capture", method: "API key", tint: "bg-pop-lime", body: "Turn any URL in a table into clean HTML, Markdown or JSON." },
  // Notifications and automation
  { name: "Slack", category: "Notifications and automation", method: "Webhook URL", tint: "bg-pop-pink", body: "Post a card to a channel when a run finishes: 500 verified leads ready." },
  { name: "Microsoft Teams", category: "Notifications and automation", method: "Webhook URL", tint: "bg-pop-purple", body: "Post a card to a Teams channel or chat when runs finish or rows land." },
  { name: "Webhooks", category: "Notifications and automation", method: "Your HTTPS URL", tint: "bg-ink", body: "Quarry posts signed events to any URL you give it, which also covers Zapier and Make catch hooks." },
];

function initials(name: string) {
  const words = name.replace(/[^a-zA-Z0-9 ]/g, "").split(" ").filter(Boolean);
  return (words[0]?.[0] ?? "") + (words[1]?.[0] ?? "");
}

export default function Directory() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENTRIES.filter((e) =>
      (cat === "All" || e.category === cat) &&
      (!q || e.name.toLowerCase().includes(q) || e.body.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
    );
  }, [query, cat]);

  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      {/* Filter rail */}
      <aside>
        <div className="lg:sticky lg:top-28">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Search</span>
            {(query || cat !== "All") && (
              <button type="button" onClick={() => { setQuery(""); setCat("All"); }} className="text-[12.5px] font-semibold text-pop-blue hover:underline">Clear all</button>
            )}
          </div>
          <div className="relative mt-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations"
              className="w-full rounded-[12px] bg-white py-3 pl-4 pr-10 text-[14px] ring-1 ring-line outline-none placeholder:text-ink-soft/70 focus:ring-2 focus:ring-accent"
            />
            <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-ink-soft" fill="none" aria-hidden><circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.7" /><path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          </div>
          <div className="mt-7">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">Filters</div>
            <div className="mt-3 space-y-1">
              {CATEGORIES.map((c) => {
                const count = c === "All" ? ENTRIES.length : ENTRIES.filter((e) => e.category === c).length;
                const active = cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCat(c)}
                    className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-[14px] font-medium transition ${active ? "bg-ink text-white" : "hover:bg-white"}`}
                  >
                    {c}
                    <span className={`text-[12px] ${active ? "text-white/70" : "text-ink-soft"}`}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-8 rounded-[16px] bg-tint-lime p-5">
            <div className="text-[14px] font-bold">Missing a tool?</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">Generic webhooks cover most systems we have not listed. Tell us what you run and we will look at it.</p>
            <a href="/contact" className="mt-3 inline-block text-[13px] font-bold text-accent hover:underline">Contact us →</a>
          </div>
        </div>
      </aside>

      {/* Grid */}
      <div>
        <div className="mb-4 text-[13.5px] text-ink-soft">
          <span className="font-bold text-ink">{shown.length}</span> {shown.length === 1 ? "integration" : "integrations"}
          {cat !== "All" && <> in <span className="font-semibold text-ink">{cat}</span></>}
          {query && <> matching <span className="font-semibold text-ink">“{query}”</span></>}
        </div>
        {shown.length === 0 ? (
          <div className="rounded-[20px] bg-white px-6 py-16 text-center ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/spot.png" alt="" className="mx-auto h-28 w-28 rounded-[20px] object-cover" />
            <div className="mt-5 text-lg font-bold">Nothing matches that search</div>
            <p className="mx-auto mt-2 max-w-sm text-[14.5px] text-ink-soft">Try a shorter name, or clear the filters. Generic webhooks can still connect most tools.</p>
            <button type="button" onClick={() => { setQuery(""); setCat("All"); }} className="mt-5 rounded-full bg-ink px-5 py-2.5 text-[13.5px] font-semibold text-white">Clear search and filters</button>
          </div>
        ) : (
          <div className="grid gap-px overflow-hidden rounded-[20px] bg-line ring-1 ring-line sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((e) => (
              <article key={e.name} className="group flex flex-col bg-white p-6 transition hover:bg-panel">
                <div className="flex items-start justify-between">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-[12px] text-[15px] font-extrabold text-white ${e.tint}`} aria-hidden>{initials(e.name)}</span>
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-soft">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden><circle cx="7.5" cy="7.5" r="4.5" stroke="currentColor" strokeWidth="1.6" /><path d="M11 11l5.5 5.5M14.5 14.5l2-2M12 12l1.8-1.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                    {e.method}
                  </span>
                </div>
                <h3 className="mt-4 text-[19px] font-bold tracking-tight">{e.name}</h3>
                <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-ink-soft">{e.body}</p>
                <div className="mt-5">
                  <span className="inline-block rounded-[8px] bg-cream px-2.5 py-1 text-[12px] font-semibold ring-1 ring-line">{e.category}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
