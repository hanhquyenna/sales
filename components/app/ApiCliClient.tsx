"use client";
import { useState } from "react";
import { useToasts } from "./Toasts";

const TABS = ["Routine runs", "API keys", "Webhooks"] as const;

const AGENT_PROMPT = `Install the Quarry agent plugin and use my workspace API key to search and enrich leads from my tables. Always check the LookupCache-backed endpoints first — cached results cost fewer credits.`;

export default function ApiCliClient({ workspaceName, apiKeyPrefix, searchUsed }: {
  workspaceName: string; apiKeyPrefix: string | null; searchUsed: number;
}) {
  const { push } = useToasts();
  const [tab, setTab] = useState<(typeof TABS)[number]>("API keys");
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [prefix, setPrefix] = useState(apiKeyPrefix);

  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); push("Đã copy", label); }
    catch { push("Copy thất bại", "Trình duyệt chặn clipboard."); }
  }

  async function regenerate() {
    const res = await fetch("/api/workspace/key", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { push("Tạo key thất bại", j.error || ""); return; }
    setRawKey(j.apiKey);
    setPrefix(j.prefix);
    push("Đã tạo API key mới", "Key cũ đã bị thu hồi. Copy key mới ngay — nó chỉ hiện một lần.");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">{workspaceName}</h1>
      <p className="mt-1 text-sm text-ink-soft">API and CLI · <span className="text-accent">Developer docs</span></p>

      {/* Agent plugin card — inventory 09 */}
      <div className="mt-5 rounded-[24px] bg-white p-6 ring-1 ring-line">
        <div className="font-bold">Let your agent use Quarry</div>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Give your AI agent (Claude Code, Cursor, Codex…) this prompt — it installs the Quarry plugin and connects with your workspace API key.
        </p>
        <div className="mt-3 flex items-start gap-2">
          <code className="min-w-0 flex-1 rounded-2xl bg-cream p-4 text-xs leading-relaxed ring-1 ring-line">{AGENT_PROMPT}</code>
          <button onClick={() => copy(AGENT_PROMPT, "Agent prompt")} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">Copy prompt</button>
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Search usage</span>
            <span className="text-ink-soft">{searchUsed} of 100 results · last 30 days</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-dark">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, searchUsed)}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-6 flex gap-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === t ? "bg-ink text-white" : "hover:bg-cream-dark"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-[24px] bg-white p-6 ring-1 ring-line">
        {tab === "Routine runs" && (
          <div className="py-10 text-center text-sm text-ink-soft">No results — no routine runs yet. Runs created by agents appear here.</div>
        )}
        {tab === "API keys" && (
          <div>
            <div className="font-bold">Workspace API key</div>
            <p className="mt-1 text-sm text-ink-soft">Stored hashed — only the prefix is shown. Regenerating revokes the old key immediately.</p>
            {rawKey ? (
              <div className="mt-3 rounded-2xl bg-cream p-4 ring-1 ring-line">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Your new key — shown once</div>
                <code className="mt-1 block break-all text-sm font-semibold">{rawKey}</code>
                <button onClick={() => copy(rawKey, "API key")} className="mt-2 rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">Copy key</button>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-3">
                <code className="rounded-xl bg-cream px-3.5 py-2 text-sm ring-1 ring-line">{prefix ? `${prefix}••••••••••••` : "No key yet"}</code>
                <button onClick={regenerate} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">Regenerate key</button>
              </div>
            )}
          </div>
        )}
        {tab === "Webhooks" && (
          <div className="py-10 text-center text-sm text-ink-soft">No results — no webhooks configured. Webhook delivery arrives with the external-agent API (roadmap).</div>
        )}
      </div>
    </div>
  );
}
