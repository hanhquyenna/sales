import Link from "next/link";
import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

const SECTIONS: Array<{ h: string; body: React.ReactNode }> = [
  {
    h: "What this policy covers",
    body: (
      <>
        <p>
          This policy explains what data BeeBlast holds when you use the platform, why we hold it, and the choices you
          have. BeeBlast is a self-serve platform for building tables of people and companies, enriching them, and
          ordering booked calls and held meetings. We keep this document plain on purpose: it describes what the
          product actually does today, not a template borrowed from somewhere else.
        </p>
      </>
    ),
  },
  {
    h: "Account and workspace data",
    body: (
      <>
        <p>
          When you create an account we store your email address and your password as a one-way cryptographic hash.
          The plain password is never stored and cannot be read back by us or by you; signing in checks a new hash
          against the stored one. Your workspace holds the data you create while using BeeBlast: tables and their
          rows, saved searches and segments, your credit history, your upgrade orders, your plan and billing details,
          and workspace settings such as name, billing email and appearance.
        </p>
        <p>
          If you invite team members, we store their email addresses and roles so the invite and their access work.
          Members only see the workspaces they belong to.
        </p>
      </>
    ),
  },
  {
    h: "Data you import and data you build",
    body: (
      <>
        <p>
          Tables you import from a CSV or a connected CRM, and lists you build with the find tools, are your data.
          We process them only to run the actions you choose: displaying them in your workspace, deduplicating them,
          enriching the rows you select, and exporting them when you ask. On every import, rows are deduplicated
          against your table on email, company domain and LinkedIn URL before any paid action runs, so the same
          contact is not charged for twice.
        </p>
        <p>
          We do not sell your workspace data, and we do not add contacts from your imports to a shared database for
          other customers. Your rows stay in your workspace until you delete them or close the account.
        </p>
      </>
    ),
  },
  {
    h: "Lookups, sources and caching",
    body: (
      <>
        <p>
          When you run a find, verify or enrich action, the fields needed for that lookup, such as a name, a company
          domain or an email address, are sent to the data source performing it, and the result is written back into
          your table. Sources only receive what the specific lookup requires.
        </p>
        <p>
          Results of lookups are cached. That is how a repeat lookup can be served at the lower cached price instead
          of buying the same result twice. The cache holds lookup results, not your imported files, and cached
          results are charged at the cached price shown on the pricing page.
        </p>
      </>
    ),
  },
  {
    h: "Provider keys you connect",
    body: (
      <>
        <p>
          In Settings, under Connections, you can paste your own API key for a provider you already use. Keys are
          stored server-side and are used only to call that provider on your behalf, from your workspace. After a
          key is saved, the product shows it masked, with only a few characters visible, and the full key is never
          displayed again, including to us in the app interface. A provider counts as connected only while a key you
          saved exists. You can disconnect a provider at any time, which removes the stored key.
        </p>
      </>
    ),
  },
  {
    h: "Payments",
    body: (
      <>
        <p>
          Card payments are handled by our payment processor. BeeBlast itself stores only the card brand, the last
          four digits and the expiry date, so you can recognise the card on your billing page. The full card number
          is never stored in BeeBlast. Your billing page also shows your plan, your next payment and a transaction
          history drawn from your credit movements.
        </p>
      </>
    ),
  },
  {
    h: "Upgrade orders",
    body: (
      <>
        <p>
          When you place an upgrade order for a booked discovery call or a held qualified meeting, the order details
          are shared with the partner fulfilling that order: the people you selected, the rules you set for the
          order (the titles, seniority, area and exclusions) and your calendar link. That information is shared
          for that order only, so the partner can book against your rules and report evidence back. Order
          statuses in your workspace change only when a result is confirmed.
        </p>
      </>
    ),
  },
  {
    h: "Sample data",
    body: (
      <>
        <p>
          Tables marked as sample data contain fictional records created for evaluation. They are not real people,
          and simulated results are labelled as simulated wherever they appear, in the product and on this
          site.
        </p>
      </>
    ),
  },
  {
    h: "Cookies",
    body: (
      <>
        <p>
          BeeBlast sets one httpOnly session cookie to keep you signed in. It is a functional cookie, not a tracking
          cookie. BeeBlast does not set advertising trackers and does not sell cookie data. If you block the session
          cookie, the site will still load, but you will not be able to stay signed in.
        </p>
      </>
    ),
  },
  {
    h: "Logs and security",
    body: (
      <>
        <p>
          We keep the minimum operational logs needed to run and monitor the service, such as sign-in events, job
          runs and errors. Passwords are stored hashed, sessions are httpOnly, provider keys are shown masked, and
          every grant, charge and refund on your credit balance is a line you can read in Settings, under
          Usage.
        </p>
      </>
    ),
  },
  {
    h: "Retention and deletion",
    body: (
      <>
        <p>
          Your workspace data is kept while your account is open. You can export any table as a CSV at any time,
          free. You can ask us to delete your account and workspace data at any time through the{" "}
          <Link href="/contact" className="font-semibold text-accent underline">Contact page</Link>; deletion
          removes your tables, imports and account details. A small set of records, such as invoices and credit
          records, may be kept for as long as accounting and tax rules require us to keep them, and for nothing
          else.
        </p>
      </>
    ),
  },
  {
    h: "Your rights",
    body: (
      <>
        <p>
          You can ask for a copy of the data we hold about you, ask for something wrong to be corrected, export your
          tables yourself at any time, or ask for your account data to be deleted. Send any of these requests
          through the <Link href="/contact" className="font-semibold text-accent underline">Contact page</Link> and
          we will act on them. If data protection law where you live gives you further rights, those rights are
          yours as well; nothing in this policy takes them away.
        </p>
      </>
    ),
  },
  {
    h: "Changes to this policy",
    body: (
      <>
        <p>
          When this policy changes, the new version is published on this page with a new date at the top. If a
          change affects how your existing workspace data is handled, we will say so plainly in the update.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <section className="mx-auto max-w-3xl px-4 pt-14">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Legal</div>
        <h1 className="mt-2 text-4xl font-semibold leading-[1.0] tracking-tight">Privacy policy</h1>
        <p className="mt-3 text-[15px] text-ink-soft">Last updated: 29 November 2026</p>
        <div className="mt-6 rounded-[24px] bg-white px-7 py-2 ring-1 ring-line">
          {SECTIONS.map((s) => (
            <div key={s.h} className="border-b border-line py-6 last:border-b-0">
              <h2 className="text-lg font-bold">{s.h}</h2>
              <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-ink-soft">{s.body}</div>
            </div>
          ))}
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
