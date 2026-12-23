import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { ManagedListing, VerificationStatus } from "./types";
import type { BenefitInput, RuleInput } from "./admin-schema";
import { MANAGED_COLUMNS, toManaged } from "./provider.server";

type Db = SupabaseClient<Database>;

/** Checked with the caller's own access, never with elevated access. */
export async function isAdmin(db: Db, authUserId: string): Promise<boolean> {
  const { data, error } = await db.rpc("has_role", { _user_id: authUserId, _role: "admin" });
  if (error) {
    console.error("Could not check role", error);
    return false;
  }
  return data === true;
}

async function requireAdmin(db: Db, authUserId: string) {
  if (!(await isAdmin(db, authUserId))) throw new Error("Forbidden");
}

export async function fetchListingsForReview(
  db: Db,
  authUserId: string,
  status: VerificationStatus,
): Promise<ManagedListing[]> {
  await requireAdmin(db, authUserId);
  const { data, error } = await db
    .from("provider_listings")
    .select(MANAGED_COLUMNS)
    .eq("verification_status", status)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("Could not load listings for review", error);
    throw new Error("Could not load listings");
  }
  return toManaged(db, data);
}

export async function reviewListing(
  db: Db,
  authUserId: string,
  input: { listingId: string; decision: VerificationStatus; remarks: string },
): Promise<{ error?: string }> {
  await requireAdmin(db, authUserId);
  // The review status is not writable with ordinary access, so owners cannot approve themselves.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("provider_listings")
    .update({
      verification_status: input.decision,
      rejection_reason: input.decision === "approved" ? null : input.remarks || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: authUserId,
    })
    .eq("id", input.listingId)
    .select("id");
  if (error || !data || data.length === 0) {
    if (error) console.error("Could not review listing", error);
    return { error: "That decision could not be saved." };
  }
  const { error: logError } = await supabaseAdmin.from("verification_logs").insert({
    listing_id: input.listingId,
    verification_method: "manual_admin_review",
    verification_result: input.decision,
    reviewer_id: authUserId,
    remarks: input.remarks || null,
  });
  if (logError) console.error("Could not record review", logError);
  return {};
}

export async function fetchReports(db: Db, authUserId: string) {
  await requireAdmin(db, authUserId);
  const { data, error } = await db
    .from("reports")
    .select("id, reason, details, status, created_at, listing_id, provider_listings(service_name, city, verification_status)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("Could not load reports", error);
    throw new Error("Could not load reports");
  }
  return (data ?? []).map((r) => {
    const listing = Array.isArray(r.provider_listings) ? r.provider_listings[0] : r.provider_listings;
    return {
      id: r.id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      created_at: r.created_at,
      listing_id: r.listing_id,
      listing_name: listing?.service_name ?? "Removed listing",
      listing_city: listing?.city ?? "",
      listing_status: listing?.verification_status ?? "",
    };
  });
}

export async function setReportStatus(
  db: Db,
  authUserId: string,
  id: string,
  status: "open" | "resolved",
): Promise<{ error?: string }> {
  await requireAdmin(db, authUserId);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("reports").update({ status }).eq("id", id);
  if (error) {
    console.error("Could not update report", error);
    return { error: "The report could not be updated." };
  }
  return {};
}

export async function fetchAllCountryInfo(db: Db, authUserId: string) {
  await requireAdmin(db, authUserId);
  const [benefits, rules] = await Promise.all([
    db.from("country_benefits").select("*").order("created_at"),
    db.from("country_rules").select("*").order("created_at"),
  ]);
  return { benefits: benefits.data ?? [], rules: rules.data ?? [] };
}

// Writes below use the caller's own access; the database lets only administrators through.
export async function saveBenefit(db: Db, v: BenefitInput): Promise<{ error?: string }> {
  const values = {
    country_id: v.countryId,
    title: v.title,
    description: v.description,
    eligibility: v.eligibility || null,
    application_process: v.applicationProcess || null,
    official_source_url: v.officialSourceUrl || null,
    applicable_user_type: v.applicableUserType,
    last_verified_at: v.lastVerifiedAt || null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = v.id
    ? await db.from("country_benefits").update(values).eq("id", v.id).select("id")
    : await db.from("country_benefits").insert(values).select("id");
  if (error || !data || data.length === 0) {
    if (error) console.error("Could not save benefit", error);
    return { error: "The benefit could not be saved." };
  }
  return {};
}

export async function saveRule(db: Db, v: RuleInput): Promise<{ error?: string }> {
  const values = {
    country_id: v.countryId,
    title: v.title,
    category: v.category,
    description: v.description,
    mandatory_or_prohibited: v.kind,
    possible_consequences: v.possibleConsequences || null,
    official_source_url: v.officialSourceUrl || null,
    is_official: v.isOfficial,
    applicable_user_type: v.applicableUserType,
    last_verified_at: v.lastVerifiedAt || null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = v.id
    ? await db.from("country_rules").update(values).eq("id", v.id).select("id")
    : await db.from("country_rules").insert(values).select("id");
  if (error || !data || data.length === 0) {
    if (error) console.error("Could not save rule", error);
    return { error: "The rule could not be saved." };
  }
  return {};
}

export async function deleteCountryEntry(
  db: Db,
  table: "country_benefits" | "country_rules",
  id: string,
): Promise<{ error?: string }> {
  const { data, error } = await db.from(table).delete().eq("id", id).select("id");
  if (error || !data || data.length === 0) {
    if (error) console.error("Could not delete entry", error);
    return { error: "That entry could not be deleted." };
  }
  return {};
}
