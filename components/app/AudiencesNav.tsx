"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Audiences sub-nav — Clay shot 05 (All Companies / People / Segments /
// Data hub / Reporting). Data hub = the import page; Reporting = usage.
const ITEMS: Array<[string, string]> = [
  ["All Companies", "/app/companies"],
  ["People", "/app/people"],
  ["Segments", "/app/segments"],
  ["Data hub", "/app/import"],
  ["Reporting", "/app/usage"],
];

export default function AudiencesNav() {
  const pathname = usePathname();
  return (
    <div className="mb-5 flex flex-wrap gap-1 border-b border-line pb-3">
      {ITEMS.map(([label, href]) => (
        <Link
          key={href + label}
          href={href}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${pathname === href ? "bg-ink text-white" : "hover:bg-cream-dark"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
