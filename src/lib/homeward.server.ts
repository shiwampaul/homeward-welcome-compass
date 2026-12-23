import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Country, Listing, Profile, ServiceType } from "./types";
import { validateProfile, type ProfileResult } from "./profile-schema";

type Db = SupabaseClient<Database>;

const PROFILE_SELECT =
  "*, home:countries!users_home_country_id_fkey(*), destination:countries!users_destination_country_id_fkey(*), user_languages(language)";

const LISTING_SELECT =
  "id, service_type, service_name, owner_name, email, mobile_number, address, city, house_number, latitude, longitude, clubs(*), restaurants(*), rooms(*), currency_exchanges(*)";

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export const LISTING_COLUMNS = LISTING_SELECT;
export const PHOTO_BUCKET = "listing-photos";

export type ListingRow = Omit<Listing, "club" | "restaurant" | "room" | "exchange"> & {
  clubs: Listing["club"] | Listing["club"][];
  restaurants: Listing["restaurant"] | Listing["restaurant"][];
  rooms: Listing["room"] | Listing["room"][];
  currency_exchanges: Listing["exchange"] | Listing["exchange"][];
};

export function toListing<R extends ListingRow>(row: R) {
  const { clubs, restaurants, rooms, currency_exchanges, ...rest } = row;
  return {
    ...rest,
    club: one(clubs),
    restaurant: one(restaurants),
    room: one(rooms),
    exchange: one(currency_exchanges),
  };
}

export function listingPhotos(l: Listing): string[] {
  return l.club?.photos ?? l.restaurant?.photos ?? l.room?.photos ?? l.exchange?.photos ?? [];
}

function setListingPhotos(l: Listing, photos: string[]) {
  const detail = l.club ?? l.restaurant ?? l.room ?? l.exchange;
  if (detail) detail.photos = photos;
}

const isStoredPhoto = (p: string) => !p.startsWith("http") && !p.startsWith("/");

/**
 * Uploaded photos are private: swap their stored locations for short-lived viewing addresses.
 * Pass only listings already read with the caller's own access: people may open files directly
 * only in their own folder, so the links for other people's listings are made with the admin client.
 */
export async function withViewablePhotos<L extends Listing>(_db: Db, listings: L[]): Promise<L[]> {
  const paths = [...new Set(listings.flatMap(listingPhotos).filter(isStoredPhoto))];
  if (paths.length === 0) return listings;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60);
  const urls = new Map<string, string>();
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }
  for (const l of listings) {
    setListingPhotos(
      l,
      listingPhotos(l)
        .map((p) => (isStoredPhoto(p) ? urls.get(p) : p))
        .filter((p): p is string => !!p),
    );
  }
  return listings;
}

type ProfileRow = Omit<Profile, "languages"> & {
  user_languages: { language: string }[] | null;
};

export async function fetchProfile(db: Db, authUserId: string): Promise<Profile | null> {
  const { data, error } = await db
    .from("users")
    .select(PROFILE_SELECT)
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (error) {
    console.error("Could not load profile", error);
    throw new Error("Could not load your profile");
  }
  if (!data) return null;
  const row = data as unknown as ProfileRow;
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    mobile_number: row.mobile_number,
    mobile_verified: row.mobile_verified,
    home_country_id: row.home_country_id,
    destination_country_id: row.destination_country_id,
    current_city: row.current_city,
    user_type: row.user_type,
    university_name: row.university_name,
    company_name: row.company_name,
    university_workplace_lat: row.university_workplace_lat,
    university_workplace_lng: row.university_workplace_lng,
    preferred_language: row.preferred_language,
    profile_picture: row.profile_picture,
    home: row.home,
    destination: row.destination,
    languages: (row.user_languages ?? []).map((l) => l.language),
  };
}

export async function fetchProfileId(db: Db, authUserId: string): Promise<string | null> {
  const { data } = await db
    .from("users")
    .select("id")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  return data?.id ?? null;
}

export async function fetchCountries(db: Db): Promise<Country[]> {
  const { data, error } = await db.from("countries").select("*").order("name");
  if (error) {
    console.error("Could not load countries", error);
    throw new Error("Could not load countries");
  }
  return data ?? [];
}

/** Listings in the signed-in person's destination country. */
export async function fetchListings(
  db: Db,
  authUserId: string,
  type?: ServiceType,
): Promise<Listing[]> {
  const { data: me } = await db
    .from("users")
    .select("destination_country_id")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (!me) return [];
  let query = db
    .from("provider_listings")
    .select(LISTING_SELECT)
    .eq("country_id", me.destination_country_id)
    .eq("verification_status", "approved")
    .eq("is_active", true);
  if (type) query = query.eq("service_type", type);
  const { data, error } = await query.order("id");
  if (error) {
    console.error("Could not load listings", error);
    throw new Error("Could not load listings");
  }
  return withViewablePhotos(db, ((data ?? []) as unknown as ListingRow[]).map(toListing));
}

export async function fetchListing(db: Db, id: string): Promise<Listing | null> {
  const { data, error } = await db
    .from("provider_listings")
    .select(LISTING_SELECT)
    .eq("id", id)
    .eq("verification_status", "approved")
    .eq("is_active", true)
    .maybeSingle();
  if (error) {
    console.error("Could not load listing", error);
    throw new Error("Could not load this listing");
  }
  if (!data) return null;
  const [listing] = await withViewablePhotos(db, [toListing(data as unknown as ListingRow)]);
  return listing ?? null;
}

export async function fetchSavedListingIds(db: Db, authUserId: string): Promise<string[]> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return [];
  const { data } = await db.from("saved_listings").select("listing_id").eq("user_id", profileId);
  return (data ?? []).map((r) => r.listing_id);
}

export async function fetchSavedListings(db: Db, authUserId: string): Promise<Listing[]> {
  const ids = await fetchSavedListingIds(db, authUserId);
  if (ids.length === 0) return [];
  const { data } = await db
    .from("provider_listings")
    .select(LISTING_SELECT)
    .in("id", ids)
    .eq("verification_status", "approved")
    .eq("is_active", true);
  return withViewablePhotos(db, ((data ?? []) as unknown as ListingRow[]).map(toListing));
}

export async function setSaved(
  db: Db,
  authUserId: string,
  listingId: string,
  save: boolean,
): Promise<{ error?: string }> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return { error: "Please finish your profile first." };
  const { error } = save
    ? await db
        .from("saved_listings")
        .upsert({ user_id: profileId, listing_id: listingId }, { ignoreDuplicates: true })
    : await db
        .from("saved_listings")
        .delete()
        .eq("user_id", profileId)
        .eq("listing_id", listingId);
  if (error) {
    console.error("Could not update saved listing", error);
    return { error: "Could not update your saved places." };
  }
  return {};
}

export async function fileReport(
  db: Db,
  authUserId: string,
  input: { listingId: string; reason: string; details?: string | undefined },
): Promise<{ error?: string }> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return { error: "Please finish your profile first." };
  const { error } = await db.from("reports").insert({
    reporter_id: profileId,
    listing_id: input.listingId,
    reason: input.reason,
    details: input.details || null,
  });
  if (error) {
    console.error("Could not file report", error);
    return { error: "Could not send your report. Please try again." };
  }
  return {};
}

async function geocode(query: string) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
      {
        headers: { "User-Agent": "Homeward/1.0 (profile geocoding)" },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return null;
    const [hit] = (await res.json()) as { lat: string; lon: string }[];
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
  } catch {
    return null;
  }
}

export async function saveProfile(
  db: Db,
  authUserId: string,
  account: { email: string; image: string | null },
  input: unknown,
): Promise<ProfileResult> {
  const parsed = validateProfile(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  const v = parsed.data;
  const fail = (error: string): ProfileResult => ({ ok: false, error, fieldErrors: {} });

  const { data: existing } = await db
    .from("users")
    .select(
      "id, current_city, university_name, company_name, destination_country_id, university_workplace_lat, university_workplace_lng",
    )
    .eq("auth_user_id", authUserId)
    .maybeSingle();

  const { data: destination } = await db
    .from("countries")
    .select("name, lat, lng")
    .eq("id", v.destinationCountryId)
    .maybeSingle();
  if (!destination) return fail("Unknown destination country.");

  let point: { lat: number; lng: number } | null =
    v.orgLat !== null && v.orgLng !== null ? { lat: v.orgLat, lng: v.orgLng } : null;
  const prevOrg = existing ? (existing.university_name ?? existing.company_name) : null;
  if (
    !point &&
    existing &&
    existing.current_city === v.currentCity &&
    prevOrg === v.organization &&
    existing.destination_country_id === v.destinationCountryId &&
    existing.university_workplace_lat !== null &&
    existing.university_workplace_lng !== null
  ) {
    point = { lat: existing.university_workplace_lat, lng: existing.university_workplace_lng };
  }
  if (!point) {
    point =
      (await geocode(`${v.organization}, ${v.currentCity}, ${destination.name}`)) ??
      (await geocode(`${v.currentCity}, ${destination.name}`)) ??
      (destination.lat !== null && destination.lng !== null
        ? { lat: destination.lat, lng: destination.lng }
        : null);
  }

  const fields = {
    full_name: v.fullName,
    mobile_number: v.mobileNumber,
    home_country_id: v.homeCountryId,
    destination_country_id: v.destinationCountryId,
    current_city: v.currentCity,
    user_type: v.userType,
    university_name: v.userType === "student" ? v.organization : null,
    company_name: v.userType === "worker" ? v.organization : null,
    university_workplace_lat: point?.lat ?? null,
    university_workplace_lng: point?.lng ?? null,
    preferred_language: v.preferredLanguage,
  };

  let profileId = existing?.id ?? null;
  if (existing) {
    const { error } = await db
      .from("users")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("auth_user_id", authUserId);
    if (error) {
      console.error("Could not update profile", error);
      return fail("We could not save your profile. Please try again.");
    }
  } else {
    const { data: created, error } = await db
      .from("users")
      .insert({
        ...fields,
        auth_user_id: authUserId,
        email: account.email,
        profile_picture: account.image,
      })
      .select("id")
      .single();
    if (error || !created) {
      console.error("Could not create profile", error);
      return fail("We could not save your profile. Please try again.");
    }
    profileId = created.id;
  }
  if (!profileId) return fail("We could not save your profile. Please try again.");

  const languages = [...new Set(v.languages)];
  await db.from("user_languages").delete().eq("user_id", profileId);
  const { error: langError } = await db
    .from("user_languages")
    .insert(languages.map((language) => ({ user_id: profileId, language })));
  if (langError) {
    console.error("Could not save languages", langError);
    return fail("Profile saved, but your languages could not be updated.");
  }

  return { ok: true, created: !existing };
}

/** Removes the person's profile and everything attached to it (languages, saved places, reports, listings, progress). */
export async function deleteProfile(db: Db, authUserId: string): Promise<{ error?: string }> {
  const { error } = await db.from("users").delete().eq("auth_user_id", authUserId);
  if (error) {
    console.error("Could not delete profile", error);
    return { error: "We could not delete your account. Please try again." };
  }
  return {};
}

/**
 * Links a profile imported from the previous Homeward to this account. Only for an account
 * whose email address was confirmed, and only when exactly one unclaimed profile has it.
 */
export async function claimLegacyProfile(authUserId: string): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(authUserId);
    const user = data.user;
    if (error || !user?.email || !user.email_confirmed_at) return false;
    const { data: profileId, error: claimError } = await supabaseAdmin.rpc("claim_legacy_profile", {
      _auth_user_id: authUserId,
      _email: user.email,
    });
    if (claimError) {
      console.error("Could not link an imported profile", claimError);
      return false;
    }
    return Boolean(profileId);
  } catch (error) {
    console.error("Could not link an imported profile", error);
    return false;
  }
}
