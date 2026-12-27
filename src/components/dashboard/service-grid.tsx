import { asset } from "@/lib/hosting";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { Profile } from "@/lib/types";

type Tile = {
  title: string;
  detail: string;
  to: "/clubs" | "/restaurants" | "/rooms" | "/translator" | "/currency" | "/learn" | "/visa";
  image: string;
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
  const tiles: Tile[] = [
    { title: `Find ${home.demonym} clubs`, detail: `Nights where ${home.name} gathers`, to: "/clubs", image: asset("/images/club-desi.jpg") },
    { title: `Find ${home.demonym} restaurants`, detail: "Food that tastes like home", to: "/restaurants", image: asset("/images/food-chaat.jpg") },
    { title: "Rooms & PGs", detail: `Near ${org}`, to: "/rooms", image: asset("/images/room-flatshare.jpg") },
    { title: "Translator", detail: `${home.language_name} ↔ ${destination.language_name}`, to: "/translator", image: asset("/images/service-translator.jpg") },
    { title: "Currency", detail: `${home.currency_code} to ${destination.currency_code}`, to: "/currency", image: asset("/images/service-currency.jpg") },
    { title: `Learn ${destination.language_name}`, detail: learnDetail, to: "/learn", image: asset("/images/service-learn.jpg") },
    { title: "Visa tracker", detail: "Time left and when to renew", to: "/visa", image: asset("/images/service-visa.jpg") },
  ];

  return (
    <section aria-labelledby="services-heading" className="flex flex-col gap-4">
      <h2 id="services-heading" className="text-xl font-semibold">
        What do you need today?
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((tile) => (
          <li key={tile.to}>
            <Link
              to={tile.to}
              className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring active:translate-y-0"
            >
              <img
                src={tile.image}
                alt=""
                width={56}
                height={56}
                loading="lazy"
                className="size-14 shrink-0 rounded-xl object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-display text-base font-semibold leading-tight">
                  {tile.title}
                </span>
                <span className="truncate text-sm text-muted-foreground">{tile.detail}</span>
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
