import type { ReactNode } from "react";

/* FIX WAVE F — the ONE app page header: title + subcopy + actions row,
   one type scale and spacing for every /app and /admin page. */

export default function AppPageHeader({
  title, sub, actions, subClassName = "",
}: {
  title: string; sub?: ReactNode; actions?: ReactNode; subClassName?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {sub && <p className={`mt-1 text-sm text-ink-soft dark:text-[#a3a29b] ${subClassName}`}>{sub}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
