
import { useMemo, useState } from 'react'
import type { GeoPoint, Listing, RoomDetails } from '@/lib/types'
import { formatMoney, listingDistance } from '@/lib/geo'
import { FilterChip, ReferenceToggle, useReferencePoint } from './reference-toggle'
import { EmptyResults, ListingCard } from './listing-card'
import { ROOM_TYPE_LABEL } from './listing-meta'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'

type Props = {
  listings: Listing[]
  orgPoint: GeoPoint | null
  orgLabel: string
  homeCode: string
  homeDemonym: string
}

const TYPES = Object.keys(ROOM_TYPE_LABEL) as RoomDetails['room_type'][]

export function RoomsBrowser({ listings, orgPoint, orgLabel, homeCode, homeDemonym }: Props) {
  const ref = useReferencePoint(orgPoint)
  const rooms = listings.filter((l) => l.room)
  const maxRentAvailable = Math.max(100, ...rooms.map((l) => Number(l.room!.monthly_rent)))
  const [types, setTypes] = useState<RoomDetails['room_type'][]>([])
  const [maxRent, setMaxRent] = useState(maxRentAvailable)
  const [accepting, setAccepting] = useState(false)
  const [availableOnly, setAvailableOnly] = useState(true)

  const results = useMemo(() => {
    return rooms
      .filter((l) => types.length === 0 || types.includes(l.room!.room_type))
      .filter((l) => Number(l.room!.monthly_rent) <= maxRent)
      .filter(
        (l) =>
          !accepting ||
          l.room!.country_communities_accepted.length === 0 ||
          l.room!.country_communities_accepted.includes(homeCode),
      )
      .filter((l) => !availableOnly || l.room!.available_rooms > 0)
      .map((l) => ({ l, km: listingDistance(l, ref.point) }))
      .sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
  }, [rooms, types, maxRent, accepting, availableOnly, homeCode, ref.point])

  function toggleType(t: RoomDetails['room_type']) {
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
  }

  function reset() {
    setTypes([])
    setMaxRent(maxRentAvailable)
    setAccepting(false)
    setAvailableOnly(false)
  }

  const currency = rooms[0]?.room?.currency_code ?? 'EUR'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Room type">
            {TYPES.map((t) => (
              <FilterChip key={t} active={types.includes(t)} onClick={() => toggleType(t)}>
                {ROOM_TYPE_LABEL[t]}
              </FilterChip>
            ))}
          </div>
          <ReferenceToggle {...ref} orgLabel={orgLabel} />
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <Label htmlFor="max-rent">Max monthly rent</Label>
              <span className="font-mono font-medium">{formatMoney(maxRent, currency)}</span>
            </div>
            <Slider
              id="max-rent"
              min={100}
              max={maxRentAvailable}
              step={10}
              value={[maxRent]}
              onValueChange={(v) => setMaxRent(v[0] ?? maxRentAvailable)}
              aria-label="Maximum monthly rent"
            />
          </div>
          <div className="flex gap-2" role="group" aria-label="More filters">
            <FilterChip active={accepting} onClick={() => setAccepting((v) => !v)}>
              Welcomes {homeDemonym}s
            </FilterChip>
            <FilterChip active={availableOnly} onClick={() => setAvailableOnly((v) => !v)}>
              Available now
            </FilterChip>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length} {results.length === 1 ? 'room' : 'rooms'}, nearest first
      </p>

      {results.length === 0 ? (
        <EmptyResults onReset={reset} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ l, km }) => {
            const r = l.room!
            return (
              <li key={l.id} className="flex">
                <ListingCard
                  listing={l}
                  km={km}
                  eyebrow={ROOM_TYPE_LABEL[r.room_type]}
                  meta={`${formatMoney(Number(r.monthly_rent), r.currency_code)}/month · ${
                    r.available_rooms > 0 ? `${r.available_rooms} available` : 'Full'
                  }`}
                  badges={r.facilities.slice(0, 3)}
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
