import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Must match the inline script in __root.tsx, which applies the saved choice before first paint. */
export const THEME_KEY = "homeward-theme";

/** Switches the whole app between light and dark and remembers the choice on this device. */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  return (
    <button
      type="button"
      aria-label={dark === false ? "Switch to dark mode" : "Switch to light mode"}
      onClick={() => {
        const next = !document.documentElement.classList.contains("dark");
        document.documentElement.classList.toggle("dark", next);
        try {
          localStorage.setItem(THEME_KEY, next ? "dark" : "light");
        } catch {
          // Private browsing: the choice still holds until the page is closed.
        }
        setDark(next);
      }}
      className={cn(
        "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
        className,
      )}
    >
      {dark === false ? <Moon className="size-4" aria-hidden="true" /> : <Sun className="size-4" aria-hidden="true" />}
    </button>
  );
}
