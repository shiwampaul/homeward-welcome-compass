import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Coins, Languages } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Profile } from "@/lib/types";

type PhotoTile = {
  title: string;
  detail: string;
  to: "/clubs" | "/restaurants" | "/rooms";
  image: string;
};
type ToolTile = {
  title: string;
  detail: string;
  to: "/translator" | "/currency" | "/learn";
  Icon: LucideIcon;
};

export function ServiceGrid({
  profile,
  org,
  learnDetail,
}: {
  profile: Profile;
  org: string;
  learnDetail: string;
}) {
  const { home, destination } = profile;
  const photos: PhotoTile[] = [
    { title: `Find ${home.demonym} clubs`, detail: `Nights where ${home.name} gathers`, to: "/clubs", image: "/images/club-desi.jpg" },
    { title: `Find ${home.demonym} restaurants`, detail: "Food that tastes like home", to: "/restaurants", image: "/images/food-chaat.jpg" },
    { title: "Rooms & PGs", detail: `Near ${org}`, to: "/rooms", image: "/images/room-flatshare.jpg" },
  ];
  const tools: ToolTile[] = [
    { title: "Translator", detail: `${home.language_name} ↔ ${destination.language_name}`, to: "/translator", Icon: Languages },
    { title: "Currency", detail: `${home.currency_code} to ${destination.currency_code}`, to: "/currency", Icon: Coins },
    { title: `Learn ${destination.language_name}`, detail: learnDetail, to: "/learn", Icon: BookOpen },
  ];

  return (
    <section aria-labelledby="services-heading" className="flex flex-col gap-4">
      <h2 id="services-heading" className="text-xl font-semibold">
        What do you need today?
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {photos.map((tile) => (
          <li key={tile.to}>
            <Link
              to={tile.to}
              className="group relative flex h-40 flex-col justify-end overflow-hidden rounded-2xl bg-foreground p-4 text-background md:h-48"
            >
              <img
                src={tile.image}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover opacity-60 transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-linear-to-t from-foreground/90 via-foreground/30 to-transparent" />
              <ArrowUpRight className="absolute top-4 right-4 size-5 text-accent" aria-hidden="true" />
              <span className="relative flex flex-col gap-0.5">
                <span className="font-display text-lg font-semibold leading-tight text-balance">
                  {tile.title}
                </span>
                <span className="text-sm text-background/80">{tile.detail}</span>
              </span>
            </Link>
          </li>
        ))}
        {tools.map(({ Icon, ...tile }) => (
          <li key={tile.to}>
            <Link
              to={tile.to}
              className="flex h-40 flex-col justify-between rounded-2xl border bg-card p-4 transition-colors hover:bg-muted md:h-48"
            >
              <span className="flex items-start justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <ArrowUpRight className="size-5 text-primary" aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-display text-lg font-semibold leading-tight">{tile.title}</span>
                <span className="text-sm text-muted-foreground">{tile.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
