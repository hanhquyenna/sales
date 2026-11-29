import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-3xl px-4 pt-14">
        <h1 className="text-4xl font-extrabold tracking-tight">Privacy policy</h1>
        <div className="mt-6 space-y-4 rounded-[24px] bg-white p-7 text-[15px] leading-relaxed ring-1 ring-line">
          <p><b>What we store.</b> Your account email and a hashed password, your workspace data (tables, rows, credit ledger, orders), and the minimum logs needed to run and monitor the service.</p>
          <p><b>Supplier calls.</b> When you run a lookup, the fields needed for that lookup (for example a name and company domain) are sent to the supplier performing it. We do not sell your workspace data.</p>
          <p><b>Sample data.</b> Tables marked as sample data contain fictional records generated for evaluation. Simulated supplier results are labelled as simulated wherever they appear.</p>
          <p><b>Cookies.</b> One httpOnly session cookie keeps you signed in. No advertising trackers are set by Quarry.</p>
          <p><b>Your rights.</b> You can ask for an export or deletion of your account data at any time via the contact page. This policy is a v1 summary and will be expanded before public launch.</p>
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
