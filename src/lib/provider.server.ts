import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { ManagedListing } from "./types";
import {
  LISTING_COLUMNS,
  fetchProfileId,
  listingPhotos,
  toListing,
  withViewablePhotos,
  type ListingRow,
} from "./homeward.server";
import { validateListing, type ListingInput, type ListingSaveResult } from "./listing-schema";

type Db = SupabaseClient<Database>;

const MANAGED_SELECT = `${LISTING_COLUMNS}, country_id, verification_status, is_active, rejection_reason, possible_duplicate, created_at`;

type ManagedRow = ListingRow &
  Pick<
    ManagedListing,
    | "country_id"
    | "verification_status"
    | "is_active"
    | "rejection_reason"
    | "possible_duplicate"
    | "created_at"
  >;

export async function toManaged(db: Db, rows: unknown): Promise<ManagedListing[]> {
  const listings = ((rows ?? []) as ManagedRow[]).map((row) => {
    const listing = toListing(row);
    return { ...listing, photo_paths: listingPhotos(listing) };
  });
  return withViewablePhotos(db, listings);
}

export const MANAGED_COLUMNS = MANAGED_SELECT;

export async function fetchMyListings(db: Db, authUserId: string): Promise<ManagedListing[]> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return [];
  const { data, error } = await db
    .from("provider_listings")
    .select(MANAGED_SELECT)
    .eq("owner_id", profileId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Could not load your listings", error);
    throw new Error("Could not load your listings");
  }
  return toManaged(db, data);
}

export async function fetchMyListing(
  db: Db,
  authUserId: string,
  id: string,
): Promise<ManagedListing | null> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return null;
  const { data } = await db
    .from("provider_listings")
    .select(MANAGED_SELECT)
    .eq("id", id)
    .eq("owner_id", profileId)
    .maybeSingle();
  if (!data) return null;
  const [listing] = await toManaged(db, [data]);
  return listing ?? null;
}

function detailFor(v: ListingInput) {
  const shared = {
    description: v.description || null,
    photos: v.photos,
    opening_time: v.openingTime,
    closing_time: v.closingTime,
  };
  switch (v.serviceType) {
    case "club":
      return {
        table: "clubs" as const,
        values: {
          ...shared,
          entry_fee: v.entryFee,
          days_open: v.daysOpen,
          country_communities_served: v.communities,
        },
      };
    case "restaurant":
      return {
        table: "restaurants" as const,
        values: {
          ...shared,
          cuisine_country: v.cuisineCountry || null,
          food_categories: v.foodCategories,
          menu: v.menu.length > 0 ? v.menu : null,
          price_range_min: v.priceMin,
          price_range_max: v.priceMax,
          vegetarian_available: v.vegetarian,
          halal_available: v.halal,
          communities_served: v.communities,
        },
      };
    case "room":
      return {
        table: "rooms" as const,
        values: {
          description: shared.description,
          photos: shared.photos,
          room_type: v.roomType,
          monthly_rent: v.monthlyRent ?? 0,
          security_deposit: v.securityDeposit,
          currency_code: v.currencyCode,
          available_rooms: v.availableRooms,
          total_residents: v.totalResidents,
          country_communities_accepted: v.communities,
          facilities: v.facilities,
          available_from: v.availableFrom,
        },
      };
    case "currency_exchange":
      return {
        table: "currency_exchanges" as const,
        values: {
          ...shared,
          currencies_supported: v.currencies,
          exchange_rates: v.rates.length > 0 ? v.rates : null,
          service_fee: v.serviceFee,
        },
      };
  }
}

/** Creates a place (it starts as pending review) or updates one the caller owns. */
export async function saveListing(
  db: Db,
  authUserId: string,
  input: unknown,
  id: string | null,
): Promise<ListingSaveResult> {
  const parsed = validateListing(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  const v = parsed.data;
  const fail = (error: string): ListingSaveResult => ({ ok: false, error, fieldErrors: {} });
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return fail("Please finish your profile first.");

  // Photos must be ones this person uploaded, or ones already on this listing.
  const existing = id ? await fetchMyListing(db, authUserId, id) : null;
  if (id && !existing) return fail("That listing was not found.");
  const allowed = new Set(existing?.photo_paths ?? []);
  if (v.photos.some((p) => !allowed.has(p) && !p.startsWith(`${authUserId}/`))) {
    return fail("One of the photos could not be used. Please upload it again.");
  }
  if (existing && existing.service_type !== v.serviceType) {
    return fail("The type of a listing cannot be changed. Create a new listing instead.");
  }

  const common = {
    country_id: v.countryId,
    service_name: v.serviceName,
    owner_name: v.ownerName || null,
    email: v.email || null,
    mobile_number: v.mobileNumber || null,
    address: v.address,
    city: v.city,
    house_number: v.houseNumber || null,
    latitude: v.latitude,
    longitude: v.longitude,
  };
  const detail = detailFor(v);

  if (existing) {
    const { error } = await db.from("provider_listings").update(common).eq("id", existing.id);
    if (error) {
      console.error("Could not update listing", error);
      return fail("We could not save your listing. Please try again.");
    }
    const { error: detailError } = await db
      .from(detail.table)
      .update(detail.values as never)
      .eq("listing_id", existing.id);
    if (detailError) {
      console.error("Could not update listing details", detailError);
      return fail("We could not save the details of your listing. Please try again.");
    }
    return { ok: true, id: existing.id };
  }

  const { data: created, error } = await db
    .from("provider_listings")
    .insert({ ...common, owner_id: profileId, service_type: v.serviceType })
    .select("id")
    .single();
  if (error || !created) {
    console.error("Could not create listing", error);
    return fail("We could not save your listing. Please try again.");
  }
  const { error: detailError } = await db
    .from(detail.table)
    .insert({ ...detail.values, listing_id: created.id } as never);
  if (detailError) {
    console.error("Could not create listing details", detailError);
    // Never leave a half-saved place behind: a retry would create a duplicate.
    await db.from("provider_listings").delete().eq("id", created.id);
    return fail("We could not save your listing. Please try again.");
  }
  return { ok: true, id: created.id };
}

export async function setListingActive(
  db: Db,
  authUserId: string,
  id: string,
  active: boolean,
): Promise<{ error?: string }> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return { error: "Please finish your profile first." };
  const { data, error } = await db
    .from("provider_listings")
    .update({ is_active: active })
    .eq("id", id)
    .eq("owner_id", profileId)
    .select("id");
  if (error || !data || data.length === 0) {
    if (error) console.error("Could not change listing", error);
    return { error: "We could not change that listing." };
  }
  return {};
}
