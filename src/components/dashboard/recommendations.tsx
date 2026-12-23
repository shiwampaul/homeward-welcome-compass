import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import type { Listing } from "@/lib/types";
import { formatDistance } from "@/lib/geo";
import { listingPhoto, SERVICE_LABEL } from "@/components/listings/listing-meta";

type Item = { listing: Listing; km: number | null; match: boolean };

export function Recommendations({ items, homeDemonym }: { items: Item[]; homeDemonym: string }) {
  return (
    <section aria-labelledby="recs-heading" className="flex flex-col gap-4">
      <h2 id="recs-heading" className="text-xl font-semibold">
        Near you, picked for you
      </h2>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">
          No verified listings in your country yet. We&apos;re onboarding providers — check back
          soon.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map(({ listing, km, match }) => (
            <li key={listing.id}>
              <Link
                to="/listings/$id"
                params={{ id: listing.id }}
                className="flex items-center gap-4 rounded-2xl border bg-card p-3 transition-colors hover:bg-muted"
              >
                <img
                  src={listingPhoto(listing)}
                  alt=""
                  loading="lazy"
                  className="size-16 shrink-0 rounded-xl object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-xs font-medium uppercase tracking-wide text-primary">
                    {SERVICE_LABEL[listing.service_type]}
                    {match && ` · Popular with ${homeDemonym}s`}
                  </span>
                  <span className="truncate font-medium">{listing.service_name}</span>
                  <span className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    {listing.city}
                    {km !== null && ` · ${formatDistance(km)}`}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
