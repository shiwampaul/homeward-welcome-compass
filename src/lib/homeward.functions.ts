import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { profileInputSchema } from "./profile-schema";
import {
  claimLegacyProfile,
  deleteProfile,
  fetchCountries,
  fetchListing,
  fetchListings,
  fetchProfile,
  fetchSavedListingIds,
  fetchSavedListings,
  fileReport,
  saveProfile,
  setSaved,
} from "./homeward.server";

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profile = await fetchProfile(context.supabase, context.userId);
    if (profile) return profile;
    // Someone whose profile came over from the previous Homeward gets it back here.
    const claimed = await claimLegacyProfile(context.userId);
    return claimed ? fetchProfile(context.supabase, context.userId) : null;
  });

export const getCountries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchCountries(context.supabase));

export const getListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ type: z.enum(["club", "restaurant", "room", "currency_exchange"]).optional() }).parse(d),
  )
  .handler(async ({ data, context }) =>
    fetchListings(context.supabase, context.userId, data.type),
  );

export const getListing = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => fetchListing(context.supabase, data.id));

export const getSavedListingIds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchSavedListingIds(context.supabase, context.userId));

export const getSavedListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchSavedListings(context.supabase, context.userId));

export const saveProfileFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => profileInputSchema.parse(d))
  .handler(async ({ data, context }) => {
    const claimEmail = context.claims["email"];
    const meta = context.claims["user_metadata"] as Record<string, unknown> | undefined;
    const picture = meta?.["avatar_url"];
    return saveProfile(
      context.supabase,
      context.userId,
      {
        email: typeof claimEmail === "string" ? claimEmail : "",
        image: typeof picture === "string" ? picture : null,
      },
      data,
    );
  });

export const toggleSaved = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ listingId: z.string().uuid(), save: z.boolean() }).parse(d))
  .handler(async ({ data, context }) =>
    setSaved(context.supabase, context.userId, data.listingId, data.save),
  );

export const reportListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        listingId: z.string().uuid(),
        reason: z.enum(["incorrect_info", "suspicious", "closed", "other"]),
        details: z.string().trim().max(1000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => fileReport(context.supabase, context.userId, data));

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => deleteProfile(context.supabase, context.userId));
