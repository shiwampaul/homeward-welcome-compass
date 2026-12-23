
import { useMemo, useState } from 'react'
import type { GeoPoint, Listing } from '@/lib/types'
import { formatMoney, formatTime, listingDistance, opensTonight } from '@/lib/geo'
import { FilterChip, ReferenceToggle, useReferencePoint } from './reference-toggle'
import { EmptyResults, ListingCard } from './listing-card'

type Props = {
  listings: Listing[]
  orgPoint: GeoPoint | null
  orgLabel: string
  homeCode: string
  homeDemonym: string
  currency: string
}

export function ClubsBrowser({ listings, orgPoint, orgLabel, homeCode, homeDemonym, currency }: Props) {
  const ref = useReferencePoint(orgPoint)
  const [myCommunity, setMyCommunity] = useState(true)
  const [tonight, setTonight] = useState(false)
  const [freeEntry, setFreeEntry] = useState(false)

  const results = useMemo(() => {
    const now = new Date()
    return listings
      .filter((l) => l.club)
      .filter((l) => !myCommunity || l.club!.country_communities_served.includes(homeCode))
      .filter((l) => !tonight || opensTonight(l.club!.days_open, now))
      .filter((l) => !freeEntry || !l.club!.entry_fee)
      .map((l) => ({ l, km: listingDistance(l, ref.point) }))
      .sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
  }, [listings, myCommunity, tonight, freeEntry, homeCode, ref.point])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Filters">
          <FilterChip active={myCommunity} onClick={() => setMyCommunity((v) => !v)}>
            {homeDemonym} community
          </FilterChip>
          <FilterChip active={tonight} onClick={() => setTonight((v) => !v)}>
            Open tonight
          </FilterChip>
          <FilterChip active={freeEntry} onClick={() => setFreeEntry((v) => !v)}>
            Free entry
          </FilterChip>
        </div>
        <ReferenceToggle {...ref} orgLabel={orgLabel} />
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length} {results.length === 1 ? 'club' : 'clubs'}
      </p>

      {results.length === 0 ? (
        <EmptyResults
          onReset={() => {
            setMyCommunity(false)
            setTonight(false)
            setFreeEntry(false)
          }}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ l, km }) => (
            <li key={l.id} className="flex">
              <ListingCard
                listing={l}
                km={km}
                eyebrow={l.club!.days_open.join(' · ')}
                meta={`${formatTime(l.club!.opening_time)}–${formatTime(l.club!.closing_time)} · ${
                  l.club!.entry_fee ? formatMoney(l.club!.entry_fee, currency) + ' entry' : 'Free entry'
                }`}
                badges={l.club!.country_communities_served}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
