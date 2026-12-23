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
    { title: `Find ${home.demonym} clubs`, detail: `Nights where ${home.name} gathers`, to: "/clubs", image: "/images/club-desi.jpg" },
    { title: `Find ${home.demonym} restaurants`, detail: "Food that tastes like home", to: "/restaurants", image: "/images/food-chaat.jpg" },
    { title: "Rooms & PGs", detail: `Near ${org}`, to: "/rooms", image: "/images/room-flatshare.jpg" },
    { title: "Translator", detail: `${home.language_name} ↔ ${destination.language_name}`, to: "/translator", image: "/images/service-translator.jpg" },
    { title: "Currency", detail: `${home.currency_code} to ${destination.currency_code}`, to: "/currency", image: "/images/service-currency.jpg" },
    { title: `Learn ${destination.language_name}`, detail: learnDetail, to: "/learn", image: "/images/service-learn.jpg" },
    { title: "Visa tracker", detail: "Time left and when to renew", to: "/visa", image: "/images/service-visa.jpg" },
  ];

  return (
    <section aria-labelledby="services-heading" className="flex flex-col gap-4">
      <h2 id="services-heading" className="text-xl font-semibold">
        What do you need today?
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {tiles.map((tile, i) => (
          <li key={tile.to}>
            <Link
              to={tile.to}
              className="group relative flex h-40 flex-col justify-end overflow-hidden rounded-2xl bg-foreground p-4 text-primary-foreground md:h-48"
            >
              <img
                src={tile.image}
                alt=""
                loading={i < 4 ? "eager" : "lazy"}
                className="absolute inset-0 size-full object-cover opacity-60 transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-linear-to-t from-foreground/90 via-foreground/30 to-transparent" />
              <ArrowUpRight className="absolute top-4 right-4 size-5 text-accent" aria-hidden="true" />
              <span className="relative flex flex-col gap-0.5">
                <span className="font-display text-lg font-semibold leading-tight text-balance">
                  {tile.title}
                </span>
                <span className="text-sm text-primary-foreground/80">{tile.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
