"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Knowledge Hub sub-navigation: the hub itself (Overview) and ICP scoring.
const TABS = [
  { href: "/app/knowledge-hub", label: "Your business" },
  { href: "/app/knowledge-hub/icp", label: "Fit score" },
];

export default function HubTabs() {
  const pathname = usePathname() ?? "";
  const active = pathname.startsWith("/app/knowledge-hub/icp") ? "/app/knowledge-hub/icp" : "/app/knowledge-hub";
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
