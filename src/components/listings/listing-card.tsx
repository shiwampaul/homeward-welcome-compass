import { Link } from '@tanstack/react-router'
import { MapPin } from 'lucide-react'
import type { Listing } from '@/lib/types'
import { formatDistance } from '@/lib/geo'
import { listingPhoto } from './listing-meta'

export function ListingCard({
  listing,
  km,
  eyebrow,
  meta,
  badges = [],
}: {
  listing: Listing
  km: number | null
  eyebrow?: string | undefined
  meta: string
  badges?: string[]
}) {
  return (
    <Link
      to="/listings/$id"
      params={{ id: listing.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={listingPhoto(listing)}
          alt={listing.service_name}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {km !== null && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 font-mono text-xs font-medium">
            <MapPin className="size-3" aria-hidden="true" />
            {formatDistance(km)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {eyebrow && <span className="text-xs font-medium uppercase tracking-wide text-primary">{eyebrow}</span>}
        <h3 className="font-display text-lg font-semibold leading-snug">{listing.service_name}</h3>
        <p className="text-sm text-muted-foreground">{meta}</p>
        {badges.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-1">
            {badges.map((b) => (
              <li key={b} className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                {b}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  )
}

export function EmptyResults({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
      <p className="font-medium">Nothing matches these filters</p>
      <button type="button" onClick={onReset} className="text-sm text-primary underline-offset-4 hover:underline">
        Clear filters
      </button>
    </div>
  )
}
