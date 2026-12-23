import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowLeft, BadgeCheck, MapPin } from 'lucide-react'
import { directionsUrl, formatDistance, formatMoney, formatTime, listingDistance, orgName, orgPoint } from '@/lib/geo'
import { listingPhoto, ROOM_TYPE_LABEL, SERVICE_LABEL } from '@/components/listings/listing-meta'
import { ListingActions } from '@/components/listings/listing-actions'
import { RouteError, RouteNotFound } from '@/components/route-error'
import { useProfile } from '@/hooks/use-profile'
import { listingQuery, savedIdsQuery } from '@/lib/queries'
import { pageMeta } from '@/lib/seo'

export const Route = createFileRoute('/_authenticated/_main/listings/$id')({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound()
    const [listing] = await Promise.all([
      context.queryClient.ensureQueryData(listingQuery(params.id)),
      context.queryClient.ensureQueryData(savedIdsQuery),
    ])
    if (!listing) throw notFound()
    return { name: listing.service_name, city: listing.city }
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(`${loaderData.name} — Homeward`, `${loaderData.name} in ${loaderData.city}, verified on Homeward.`)
      : [...pageMeta('Listing — Homeward', 'A verified place on Homeward.'), { name: 'robots', content: 'noindex' }],
  }),
  component: ListingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
})

const BACK = { club: '/clubs', restaurant: '/restaurants', room: '/rooms', currency_exchange: '/currency' } as const

function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5 bg-card p-4">
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Tags({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((i) => (
          <li key={i} className="rounded-lg bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
            {i}
          </li>
        ))}
      </ul>
    </section>
  )
}

function ListingPage() {
  const { id } = Route.useParams()
  const profile = useProfile()
  const { data: listing } = useSuspenseQuery(listingQuery(id))
  const { data: savedIds } = useSuspenseQuery(savedIdsQuery)
  if (!listing) return <RouteNotFound />

  const currency = profile.destination.currency_code
  const km = listingDistance(listing, orgPoint(profile))
  const { club, restaurant, room, exchange } = listing
  const description = club?.description ?? restaurant?.description ?? room?.description ?? exchange?.description

  const facts: [string, string][] = []
  if (club) {
    facts.push(['Entry', club.entry_fee ? formatMoney(club.entry_fee, currency) : 'Free'])
    facts.push(['Hours', `${formatTime(club.opening_time)}–${formatTime(club.closing_time)}`])
    facts.push(['Open', club.days_open.join(', ') || '—'])
  }
  if (restaurant) {
    facts.push(['Price', `${formatMoney(restaurant.price_range_min, currency)}–${formatMoney(restaurant.price_range_max, currency)}`])
    facts.push(['Hours', `${formatTime(restaurant.opening_time)}–${formatTime(restaurant.closing_time)}`])
    facts.push(['Dietary', [restaurant.vegetarian_available && 'Vegetarian', restaurant.halal_available && 'Halal'].filter(Boolean).join(', ') || '—'])
  }
  if (room) {
    facts.push(['Rent', `${formatMoney(Number(room.monthly_rent), room.currency_code)}/mo`])
    facts.push(['Deposit', room.security_deposit ? formatMoney(Number(room.security_deposit), room.currency_code) : '—'])
    facts.push(['Type', ROOM_TYPE_LABEL[room.room_type]])
    facts.push(['Available', `${room.available_rooms} of ${room.total_residents ?? '—'}`])
    facts.push(['From', room.available_from ? new Date(room.available_from).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Now'])
  }
  if (exchange) {
    facts.push(['Hours', `${formatTime(exchange.opening_time)}–${formatTime(exchange.closing_time)}`])
    facts.push(['Fee', exchange.service_fee !== null ? formatMoney(exchange.service_fee, currency) : '—'])
    for (const r of exchange.exchange_rates ?? []) facts.push([r.pair, String(r.rate)])
  }
  if (km !== null) facts.push([`From ${orgName(profile)}`, formatDistance(km) ?? '—'])

  const demographics = club?.visitor_demographics
    ? Object.entries(club.visitor_demographics).sort((a, b) => b[1] - a[1])
    : []

  return (
    <article className="flex flex-col gap-8">
      <Link
        to={BACK[listing.service_type]}
        className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All {SERVICE_LABEL[listing.service_type].toLowerCase()}s
      </Link>

      <div className="grid gap-6 lg:grid-cols-5">
        <img
          src={listingPhoto(listing)}
          alt={listing.service_name}
          className="aspect-[4/3] w-full rounded-3xl object-cover lg:col-span-3"
        />
        <div className="flex flex-col gap-5 lg:col-span-2">
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
              <BadgeCheck className="size-4" aria-hidden="true" />
              Verified {SERVICE_LABEL[listing.service_type].toLowerCase()}
            </span>
            <h1 className="text-3xl font-semibold text-balance md:text-4xl">{listing.service_name}</h1>
            <p className="flex items-start gap-1.5 text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {listing.address}, {listing.city}
            </p>
          </div>
          {description && <p className="leading-relaxed text-pretty">{description}</p>}
          <ListingActions
            listingId={listing.id}
            saved={savedIds.includes(listing.id)}
            directionsHref={directionsUrl(listing.latitude, listing.longitude)}
            phone={listing.mobile_number}
          />
        </div>
      </div>

      <Facts items={facts} />

      {restaurant?.menu && restaurant.menu.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Menu highlights</h2>
          <ul className="flex flex-col divide-y rounded-2xl border bg-card">
            {restaurant.menu.map((m) => (
              <li key={m.name} className="flex items-center justify-between p-4">
                <span>{m.name}</span>
                <span className="font-mono font-medium">{formatMoney(m.price, currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {demographics.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Who goes here</h2>
          <ul className="flex flex-col gap-2">
            {demographics.map(([code, pct]) => (
              <li key={code} className="flex items-center gap-3 text-sm">
                <span className="w-8 font-mono font-medium">{code}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </span>
                <span className="w-10 text-right font-mono text-muted-foreground">{pct}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Tags title="Currencies" items={exchange?.currencies_supported ?? []} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">On the map</h2>
        <iframe
          title={`Map showing ${listing.service_name}`}
          loading="lazy"
          className="h-72 w-full rounded-2xl border"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
            `${listing.longitude - 0.008},${listing.latitude - 0.005},${listing.longitude + 0.008},${listing.latitude + 0.005}`,
          )}&layer=mapnik&marker=${listing.latitude},${listing.longitude}`}
        />
      </section>
      <Tags title="Facilities" items={room?.facilities ?? []} />
      <Tags title="Food" items={restaurant?.food_categories ?? []} />
      <Tags
        title="Communities"
        items={club?.country_communities_served ?? restaurant?.communities_served ?? room?.country_communities_accepted ?? []}
      />
    </article>
  )
}
