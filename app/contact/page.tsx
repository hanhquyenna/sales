import Nav from "@/components/site/Nav";
import Footer from "@/components/site/Footer";
import ContactForm from "@/components/site/ContactForm";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-cream">
      <Nav />
      <section className="mx-auto max-w-2xl px-4 pt-14">
        <h1 className="text-center text-5xl font-extrabold tracking-tight">Get a demo</h1>
        <p className="mx-auto mt-3 max-w-md text-center text-ink-soft">
          Tell us what you are sourcing and we will walk you through Quarry on your own use case. Or just start the free demo workspace — it needs no call.
        </p>
        <div className="mt-8"><ContactForm /></div>
      </section>
      <div className="pt-16"><Footer /></div>
    </div>
  );
}
