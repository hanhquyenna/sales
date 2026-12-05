"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/app/knowledge-hub", label: "Your business" },
  { href: "/app/knowledge-hub/icp", label: "Fit score" },
  { href: "/app/knowledge-hub/follow-ups", label: "Pipeline and follow-ups" },
  { href: "/app/knowledge-hub/call-guide", label: "Call guide" },
];

export default function HubTabs() {
  const pathname = usePathname() ?? "";
  const active = TABS.slice(1).find(({ href }) => pathname === href || pathname.startsWith(href + "/"))?.href ?? TABS[0].href;
  return (
    <nav className="mx-auto flex max-w-[1080px] gap-5 border-b border-line dark:border-[#2c2c2a]" aria-label="Knowledge Hub">
      {TABS.map((t) => {
        const on = t.href === active;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2 text-sm font-medium transition-colors ${
              on ? "border-ink text-ink dark:border-[#f2f1ec] dark:text-[#f2f1ec]" : "border-transparent text-ink hover:border-line dark:text-[#d6d5cf]"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
