export type Country = {
  id: string
  code: string
  name: string
  demonym: string
  currency_code: string
  language_name: string
  language_code: string
  lat: number | null
  lng: number | null
}

export type UserType = 'student' | 'worker'

export type Profile = {
  id: string
  full_name: string
  email: string
  mobile_number: string
  mobile_verified: boolean
  home_country_id: string
  destination_country_id: string
  current_city: string
  user_type: UserType
  university_name: string | null
  company_name: string | null
  university_workplace_lat: number | null
  university_workplace_lng: number | null
  preferred_language: string
  profile_picture: string | null
  home: Country
  destination: Country
  languages: string[]
}

export type ServiceType = 'club' | 'restaurant' | 'room' | 'currency_exchange'

export type ClubDetails = {
  entry_fee: number | null
  opening_time: string | null
  closing_time: string | null
  days_open: string[]
  description: string | null
  photos: string[]
  country_communities_served: string[]
  visitor_demographics: Record<string, number> | null
}

export type MenuItem = { name: string; price: number }

export type RestaurantDetails = {
  cuisine_country: string | null
  food_categories: string[]
  menu: MenuItem[] | null
  price_range_min: number | null
  price_range_max: number | null
  vegetarian_available: boolean
  halal_available: boolean
  other_dietary_options: string[]
  opening_time: string | null
  closing_time: string | null
  photos: string[]
  communities_served: string[]
  description: string | null
}

export type RoomDetails = {
  room_type: 'private' | 'shared' | 'pg' | 'studio'
  monthly_rent: number
  security_deposit: number | null
  currency_code: string
  available_rooms: number
  total_residents: number | null
  country_communities_accepted: string[]
  facilities: string[]
  description: string | null
  photos: string[]
  available_from: string | null
}

export type ExchangeRate = { pair: string; rate: number }

export type ExchangeDetails = {
  currencies_supported: string[]
  exchange_rates: ExchangeRate[] | null
  opening_time: string | null
  closing_time: string | null
  service_fee: number | null
  description: string | null
  photos: string[]
}

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended'

export type Listing = {
  id: string
  service_type: ServiceType
  service_name: string
  owner_name: string | null
  email: string | null
  mobile_number: string | null
  address: string
  city: string
  house_number: string | null
  latitude: number
  longitude: number
  club: ClubDetails | null
  restaurant: RestaurantDetails | null
  room: RoomDetails | null
  exchange: ExchangeDetails | null
}

/** A listing as its owner or an administrator sees it. */
export type ManagedListing = Listing & {
  country_id: string
  verification_status: VerificationStatus
  is_active: boolean
  rejection_reason: string | null
  possible_duplicate: boolean
  created_at: string
  /** Stored photo locations, in the same order as the photo addresses. */
  photo_paths: string[]
}

export type GeoPoint = { lat: number; lng: number }
