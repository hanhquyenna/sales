import Image from "next/image";
import Link from "next/link";

/* One layout for /login and /signup: form on the left, brand picture on the right (desktop only). */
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
          <Image src="/brand/beeblast-logo.svg" alt="BeeBlast" width={199} height={52} className="block h-8 w-auto" />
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
          <p className="text-[32px] font-bold leading-[1.1]">We call. You meet.</p>
        </div>
      </aside>
    </div>
  );
}
