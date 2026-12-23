import { Link } from "@tanstack/react-router";
import { Globe, House, UserRound } from "lucide-react";

const ITEMS = [
  { to: "/dashboard", label: "Home", Icon: House },
  { to: "/benefits", label: "My country", Icon: Globe },
  { to: "/profile", label: "Profile", Icon: UserRound },
] as const;

/** Phone navigation, as in the prototype: Home, My country, Profile. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {ITEMS.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex flex-col items-center gap-1 py-3 text-xs font-medium text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
