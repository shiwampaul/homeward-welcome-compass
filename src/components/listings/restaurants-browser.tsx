
import { useMemo, useState } from 'react'
import type { GeoPoint, Listing } from '@/lib/types'
import { formatMoney, isOpenAt, listingDistance } from '@/lib/geo'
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

export function RestaurantsBrowser({ listings, orgPoint, orgLabel, homeCode, homeDemonym, currency }: Props) {
  const ref = useReferencePoint(orgPoint)
  const [homeCuisine, setHomeCuisine] = useState(true)
  const [veg, setVeg] = useState(false)
  const [halal, setHalal] = useState(false)
  const [openNow, setOpenNow] = useState(false)

  const results = useMemo(() => {
    const now = new Date()
    return listings
      .filter((l) => l.restaurant)
      .filter(
        (l) =>
          !homeCuisine ||
          l.restaurant!.cuisine_country === homeCode ||
          l.restaurant!.communities_served.includes(homeCode),
      )
      .filter((l) => !veg || l.restaurant!.vegetarian_available)
      .filter((l) => !halal || l.restaurant!.halal_available)
      .filter((l) => !openNow || isOpenAt(l.restaurant!.opening_time, l.restaurant!.closing_time, now))
      .map((l) => ({ l, km: listingDistance(l, ref.point) }))
      .sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
  }, [listings, homeCuisine, veg, halal, openNow, homeCode, ref.point])

  function reset() {
    setHomeCuisine(false)
    setVeg(false)
    setHalal(false)
    setOpenNow(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Filters">
          <FilterChip active={homeCuisine} onClick={() => setHomeCuisine((v) => !v)}>
            {homeDemonym} food
          </FilterChip>
          <FilterChip active={veg} onClick={() => setVeg((v) => !v)}>
            Vegetarian
          </FilterChip>
          <FilterChip active={halal} onClick={() => setHalal((v) => !v)}>
            Halal
          </FilterChip>
          <FilterChip active={openNow} onClick={() => setOpenNow((v) => !v)}>
            Open now
          </FilterChip>
        </div>
        <ReferenceToggle {...ref} orgLabel={orgLabel} />
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length} {results.length === 1 ? 'restaurant' : 'restaurants'}
      </p>

      {results.length === 0 ? (
        <EmptyResults onReset={reset} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ l, km }) => {
            const r = l.restaurant!
            const badges = [...r.food_categories.slice(0, 2)]
            if (r.vegetarian_available) badges.push('Veg')
            if (r.halal_available) badges.push('Halal')
            return (
              <li key={l.id} className="flex">
                <ListingCard
                  listing={l}
                  km={km}
                  eyebrow={r.cuisine_country ? `${r.cuisine_country} cuisine` : undefined}
                  meta={`${formatMoney(r.price_range_min, currency)}–${formatMoney(r.price_range_max, currency)} per person`}
                  badges={[...new Set(badges)]}
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
