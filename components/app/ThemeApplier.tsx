"use client";
import { useEffect } from "react";

// Applies the account's saved theme preference at the app root: the `dark`
// class goes on <html> so the shell, settings and every app page follow the
// same theme (Tailwind's dark variant keys off an ancestor .dark class).
// "system" follows the OS preference live. The body background is set inline
// because globals.css pins html/body to the cream brand background, which
// would otherwise frame dark pages with cream edges.
export default function ThemeApplier({ theme }: { theme: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    function apply() {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      root.classList.toggle("dark", dark);
      if (dark) {
        root.style.backgroundColor = "#141413";
        document.body.style.backgroundColor = "#141413";
        document.body.style.color = "#f2f1ec";
      } else {
        root.style.backgroundColor = "";
        document.body.style.backgroundColor = "";
        document.body.style.color = "";
      }
    }
    apply();
    if (theme === "system") {
      mq.addEventListener("change", apply);
      return () => {
        mq.removeEventListener("change", apply);
        root.classList.remove("dark");
        root.style.backgroundColor = "";
        document.body.style.backgroundColor = "";
        document.body.style.color = "";
      };
    }
    return () => {
      root.classList.remove("dark");
      root.style.backgroundColor = "";
      document.body.style.backgroundColor = "";
      document.body.style.color = "";
    };
  }, [theme]);
  return null;
}
