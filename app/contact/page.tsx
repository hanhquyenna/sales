import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import ContactForm from "@/components/site/ContactForm";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <Nav />
      <section className="mx-auto max-w-2xl px-4 pt-14">
        <div className="text-center text-[11px] font-bold uppercase tracking-wider text-ink-soft">Contact</div>
        <h1 className="mt-2 text-center text-5xl font-semibold tracking-tight">Get a demo</h1>
        <p className="mx-auto mt-3 max-w-md text-center text-ink-soft">
          Tell us what you are sourcing and we will walk you through BeeBlast on your own use case. Or just start the free workspace - it needs no call.
        </p>
        <div className="mt-8"><ContactForm /></div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
