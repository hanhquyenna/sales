import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

/* FIX WAVE F — the ONE button family (owner rule, 30 Nov 2026).
   Specs live as token classes in app/globals.css (.btn-site-* marketing
   pills, .btn-app* app buttons, .btn-icon); these components are the
   only way new buttons should be made, and existing call sites were
   folded onto the same classes. Hover is colour-only, 0.3s
   cubic-bezier(0.075,0.82,0.165,1) — encoded in the token classes. */

type SiteVariant = "primary" | "accent" | "secondary" | "lime";

export function SiteButtonLink({
  href, variant = "primary", small = false, className = "", children,
}: {
  href: string; variant?: SiteVariant; small?: boolean; className?: string; children: ReactNode;
}) {
  return (
    <Link href={href} className={`btn-site btn-site-${variant}${small ? " btn-site-sm" : ""} ${className}`}>
      {children}
    </Link>
  );
}

export function AppButton({
  primary = false, className = "", ...props
}: { primary?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={props.type ?? "button"} {...props} className={`btn-app${primary ? " btn-app-primary" : ""} ${className}`} />;
}

export function IconButton({
  className = "", ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={props.type ?? "button"} {...props} className={`btn-icon ${className}`} />;
}
