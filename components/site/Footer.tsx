import Image from "next/image";
import Link from "next/link";

// Every link in this footer resolves to a real route in the build
// (no-dead-buttons rule - audited before commit).
const COLS: Array<[string, Array<[string, string]>]> = [
  ["Use cases", [
    ["Finding your whole market", "/use-cases/tam-sourcing"],
    ["Recruitment agencies", "/use-cases/recruitment-agencies"],
    ["Booked discovery calls", "/use-cases/booked-discovery-calls"],
    ["Held qualified meetings", "/use-cases/held-qualified-meetings"],
  ]],
  ["Product", [
    ["Tables", "/tables"],
    ["Find companies", "/find-companies"],
    ["Find people", "/find-people"],
    ["Waterfall enrichment", "/waterfall-enrichment"],
    ["Audiences", "/audiences"],
    ["Agent plugin & API", "/agent-plugin"],
    ["Integrations", "/integrations"],
    ["Pricing", "/pricing"],
  ]],
  ["Blog", [
    ["BeeBlast vs Clay", "/blog/quarry-vs-clay"],
    ["How waterfall enrichment works", "/blog/how-waterfall-enrichment-works"],
    ["Pay per result, not per seat", "/blog/pay-per-result-not-per-seat"],
    ["All posts", "/blog"],
  ]],
  ["Resources", [
    ["Docs", "/docs"],
    ["FAQ", "/faq"],
    ["Changelog", "/changelog"],
  ]],
  ["Company", [
    ["About", "/about"],
    ["Contact us", "/contact"],
  ]],
  ["Customers", [
    ["Recruitment agencies", "/use-cases/recruitment-agencies"],
    ["Business services", "/use-cases/business-services"],
    ["SaaS teams", "/use-cases/saas-teams"],
  ]],
  ["Legal", [
    ["Privacy policy", "/privacy"],
    ["Terms of service", "/terms"],
  ]],
];

export default function Footer() {
  return (
    <footer className="mx-auto w-full max-w-[1280px] px-4 pb-10 sm:px-6">
      <div className="rounded-[32px] bg-white p-8 ring-1 ring-black/5 md:p-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-7">
          {COLS.map(([title, items]) => (
            <div key={title}>
              <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-ink-soft">{title}</div>
              <ul className="space-y-2">
                {items.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-[13px] text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-line pt-5">
          <span className="block h-7 w-7 overflow-hidden">
            <Image src="/brand/quarry-mark.webp" alt="BeeBlast" width={128} height={128} className="h-7 w-7 scale-[1.12] object-contain" />
          </span>
          <span className="text-xs text-ink-soft">© 2026 BeeBlast. Every source. One table.</span>
          <span className="ml-auto flex gap-4 text-xs text-ink-soft">
            <Link href="/blog" className="transition-colors duration-100 hover:text-ink">Blog</Link>
            <Link href="/about" className="transition-colors duration-100 hover:text-ink">About</Link>
            <Link href="/contact" className="transition-colors duration-100 hover:text-ink">Contact</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
