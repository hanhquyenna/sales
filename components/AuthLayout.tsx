import Image from "next/image";
import Link from "next/link";
import { SIGNUP_GRANT, fmtCredits } from "@/lib/pricing";

/* Standardized split-side auth shell — ONE layout for /login and /signup.
   Structure follows Clay's auth pages (see
   research_notes/clay-ux-capture-20261129/clay2/website/auth/README.md):
   form side carries logo, heading, Google first, OR divider, the form,
   the switch line and a Terms of Service / Privacy Policy footer.
   Right side (desktop only) is the brand panel: the approved hero plate,
   the product line, a customer quote already used on the site, and the
   decided signup-credit fact. Mobile gets a slim art strip instead and
   the form on its own — the panel never squeezes the form. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      {/* Mobile brand strip — the side panel's art, kept short */}
      <div className="relative h-28 overflow-hidden sm:h-32 lg:hidden" aria-hidden="true">
        <Image
          src="/art/hero-landscape.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Form side */}
      <div className="flex flex-col px-5 pb-6 pt-6 sm:px-10 lg:min-h-screen lg:px-12 lg:py-8">
        <Link href="/" aria-label="BeeBlast — home" className="inline-flex w-fit">
          {/* AUD-213: the old quarry-logo.webp wordmark read "Quarry" while every
              other surface says BeeBlast — use the mark + BeeBlast text, as the
              site nav does, until a BeeBlast wordmark asset exists. */}
          <span className="flex items-center gap-2">
            <span className="block h-8 w-8 overflow-hidden">
              <Image src="/brand/quarry-mark.webp" alt="" width={128} height={128} className="h-8 w-8 scale-[1.12] object-contain" />
            </span>
            <span className="text-[23px] font-bold leading-none tracking-[-0.02em]">BeeBlast</span>
          </span>
        </Link>
        <div className="flex flex-1 items-center justify-center py-10 lg:py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-center text-xs text-ink-soft">
          <Link href="/terms" className="transition-colors hover:text-ink hover:underline">
            Terms of Service
          </Link>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <Link href="/privacy" className="transition-colors hover:text-ink hover:underline">
            Privacy Policy
          </Link>
        </p>
      </div>

      {/* Brand panel (desktop) */}
      <aside className="relative hidden overflow-hidden lg:block">
        <Image
          src="/art/hero-landscape.png"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04231a]/90 via-[#04231a]/45 to-transparent px-12 pb-12 pt-44 text-white">
          <p className="text-[32px] font-bold leading-[1.1]">Every source. One table.</p>
          <blockquote className="mt-5 max-w-md">
            <p className="text-[15px] leading-relaxed text-white/90">
              &ldquo;We built our client list for the whole North West in one afternoon. The price was on
              screen before we ran anything.&rdquo;
            </p>
            <footer className="mt-2 text-[13px] text-white/70">
              Emma Clarke · Director, Engineering Recruitment
            </footer>
          </blockquote>
          <p className="mt-7 inline-flex items-center rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white ring-1 ring-white/25">
            {fmtCredits(SIGNUP_GRANT)} free credits on sign-up
          </p>
        </div>
      </aside>
    </div>
  );
}
