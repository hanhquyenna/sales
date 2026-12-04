import { NextResponse } from "next/server";
import { getSettingsContext } from "@/lib/settings";
import { fetchWebsiteSignals } from "@/lib/ai-context-draft";

// Knowledge Hub "paste a link": read any public page the customer
// pastes (their LinkedIn company page, a G2 or Crunchbase profile, a
// product page, a blog post) into text the draft can use. POST { url }
// -> { name, url, readable, content? }. Pages that block reading
// (LinkedIn often does) come back readable=false and the UI asks the
// customer to paste the page's text instead.
export async function POST(req: Request) {
  const ctx = await getSettingsContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const raw = typeof body.url === "string" ? body.url.trim().slice(0, 500) : "";
  if (!raw) return NextResponse.json({ error: "Paste a link first." }, { status: 400 });
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return NextResponse.json({ error: "That doesn't look like a link." }, { status: 400 });
  }
  // Public pages only: no local or private network addresses.
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host.includes(":")
  ) {
    return NextResponse.json({ error: "That link can't be read." }, { status: 400 });
  }
  // Profile sites rate-limit now and then; one short retry.
  let signals = await fetchWebsiteSignals(url.toString());
  if (!signals.reachable) {
    await new Promise((r) => setTimeout(r, 1500));
    signals = await fetchWebsiteSignals(url.toString());
  }
  const name = `${signals.domain}${url.pathname !== "/" ? url.pathname.replace(/\/$/, "") : ""}`.slice(0, 120);
  const parts = [signals.title, signals.description, ...signals.headings, ...signals.paragraphs]
    .map((s) => s.trim())
    .filter(Boolean);
  // A login wall reads as "Sign in" / "Join LinkedIn" with no real text.
  const text = Array.from(new Set(parts)).join("\n").slice(0, 8000);
  const wall = /sign ?in|log ?in|join linkedin|authwall|create an account/i.test(signals.title) && text.length < 400;
  if (!signals.reachable || wall || text.length < 60) {
    return NextResponse.json({ name, url: url.toString(), readable: false });
  }
  return NextResponse.json({ name, url: url.toString(), readable: true, content: text });
}
