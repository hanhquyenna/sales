"use client";
import { useEffect, useRef } from "react";

// Shared popover behaviour for the app shell and table menus:
// - Escape closes the open popover.
// - A click anywhere outside the open popover's subtree closes it.
// Dismissal runs on `click`, not `pointerdown`: closing on pointerdown
// unmounts the open bar before the click lands, so a click on a control
// below the bar (e.g. a column's ▶ Run button while the search bar is
// open) shifts up under the cursor and misses its target (AUD-154: the
// search-scoped run never opened). On `click` the target's own handler
// runs first and the bar closes behind it.
// Toggle buttons and their menus live inside [data-popover] containers, so
// interacting with them never dismisses the popover they belong to.
// Pair this with a single piece of "which popover is open" state per
// surface, so opening one popover closes the others by construction.
// When `group` is given, only the subtree marked data-popover="<group>"
// counts as "inside" - for surfaces with several independent popover
// groups (the table chrome), so one group's toggle still dismisses
// another group's open menu.
export function usePopoverDismiss(open: boolean, close: () => void, group?: string | null) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      const inside = group ? t.closest(`[data-popover="${group}"]`) : t.closest("[data-popover]");
      if (!inside) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick, true);
    };
  }, [open, group]);
}
