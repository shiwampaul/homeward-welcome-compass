import type { Listing, RoomDetails, ServiceType } from '@/lib/types'

export const SERVICE_LABEL: Record<ServiceType, string> = {
  club: 'Club',
  restaurant: 'Restaurant',
  room: 'Room',
  currency_exchange: 'Currency exchange',
}

export const ROOM_TYPE_LABEL: Record<RoomDetails['room_type'], string> = {
  private: 'Private room',
  shared: 'Shared room',
  pg: 'PG / Paying guest',
  studio: 'Studio',
}

const FALLBACK: Record<ServiceType, string> = {
  club: '/images/club-desi.jpg',
  restaurant: '/images/food-chaat.jpg',
  room: '/images/room-flatshare.jpg',
  currency_exchange: '/images/exchange.svg',
}

export function listingPhoto(listing: Listing) {
  const photos = listing.club?.photos ?? listing.restaurant?.photos ?? listing.room?.photos ?? listing.exchange?.photos ?? []
  return photos[0] ?? FALLBACK[listing.service_type]
}
