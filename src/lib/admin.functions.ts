import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { benefitSchema, reviewSchema, ruleSchema } from "./admin-schema";
import {
  deleteCountryEntry,
  fetchAllCountryInfo,
  fetchListingsForReview,
  fetchReports,
  isAdmin,
  reviewListing,
  saveBenefit,
  saveRule,
  setReportStatus,
} from "./admin.server";

export const getIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => isAdmin(context.supabase, context.userId));

export const getListingsForReview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ status: z.enum(["pending", "approved", "rejected", "suspended"]) }).parse(d),
  )
  .handler(async ({ data, context }) =>
    fetchListingsForReview(context.supabase, context.userId, data.status),
  );

export const reviewListingFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => reviewSchema.parse(d))
  .handler(async ({ data, context }) => reviewListing(context.supabase, context.userId, data));

export const getReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchReports(context.supabase, context.userId));

export const setReportStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), status: z.enum(["open", "resolved"]) }).parse(d),
  )
  .handler(async ({ data, context }) =>
    setReportStatus(context.supabase, context.userId, data.id, data.status),
  );

export const getAllCountryInfo = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchAllCountryInfo(context.supabase, context.userId));

export const saveBenefitFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => benefitSchema.parse(d))
  .handler(async ({ data, context }) => saveBenefit(context.supabase, data));

export const saveRuleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => ruleSchema.parse(d))
  .handler(async ({ data, context }) => saveRule(context.supabase, data));

export const deleteCountryEntryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ table: z.enum(["country_benefits", "country_rules"]), id: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => deleteCountryEntry(context.supabase, data.table, data.id));
