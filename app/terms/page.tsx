import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-3xl px-4 pt-14">
        <h1 className="text-4xl font-extrabold tracking-tight">Terms of service</h1>
        <div className="mt-6 space-y-4 rounded-[24px] bg-white p-7 text-[15px] leading-relaxed ring-1 ring-line">
          <p><b>Credits.</b> Credits are a prepaid balance inside Quarry (1 credit = $0.10). Actions are charged per result as listed on the pricing page; lookups that return no result are not charged.</p>
          <p><b>Upgrades guarantee.</b> Booked discovery calls and held meetings follow the guarantee state machine: a charge is final only when a meeting is Held (time passed, attendance confirmed, evidence validated against your acceptance definition). No-show orders are resolved by your choice of replacement booking or credit refund. Failed orders are refunded automatically.</p>
          <p><b>Acceptable use.</b> You are responsible for how you use contact data obtained through Quarry, including compliance with the outreach and privacy laws that apply to you.</p>
          <p><b>Free workspace.</b> The free workspace uses simulated supplier results, clearly marked as sample data. Free credits have no cash value.</p>
          <p><b>Changes.</b> These are v1 terms and will be expanded before public launch; material changes will be announced on this page.</p>
        </div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
