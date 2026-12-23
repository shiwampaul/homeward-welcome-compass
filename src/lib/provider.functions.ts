import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchMyListing, fetchMyListings, saveListing, setListingActive } from "./provider.server";

export const getMyListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchMyListings(context.supabase, context.userId));

export const getMyListing = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => fetchMyListing(context.supabase, context.userId, data.id));

export const saveMyListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid().nullable(), listing: z.record(z.string(), z.unknown()) }).parse(d),
  )
  .handler(async ({ data, context }) =>
    saveListing(context.supabase, context.userId, data.listing, data.id),
  );

export const setMyListingActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) =>
    setListingActive(context.supabase, context.userId, data.id, data.active),
  );
