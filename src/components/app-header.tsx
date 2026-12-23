import { Link } from "@tanstack/react-router";
import type { Profile } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { to: "/clubs", label: "Clubs" },
  { to: "/restaurants", label: "Restaurants" },
  { to: "/rooms", label: "Rooms" },
  { to: "/translator", label: "Translator" },
  { to: "/currency", label: "Currency" },
  { to: "/learn", label: "Learn" },
  { to: "/visa", label: "Visa" },
  { to: "/benefits", label: "My country" },
] as const;

export function AppHeader({ profile }: { profile: Profile }) {
  const initials = profile.full_name
    .split(" ")
    .map((p) => p[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5">
        <Link to="/dashboard" aria-label="Homeward dashboard">
          <Logo />
        </Link>
        <nav aria-label="Services" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:px-3"
              activeProps={{ className: "bg-muted text-foreground" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle className="size-9" />
          <Link to="/profile" aria-label="Your profile" className="rounded-full">
            <Avatar className="size-9">
              {profile.profile_picture && <AvatarImage src={profile.profile_picture} alt="" />}
              <AvatarFallback className="bg-secondary text-sm font-medium text-secondary-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </div>
    </header>
  );
}
