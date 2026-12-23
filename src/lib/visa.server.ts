import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { fetchProfileId } from "./homeward.server";
import type { VisaInput, VisaRecord } from "./visa";

type Db = SupabaseClient<Database>;

export async function fetchVisa(db: Db, authUserId: string): Promise<VisaRecord | null> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return null;
  const { data, error } = await db
    .from("visa_records")
    .select("visa_type, expiry_date, renew_by")
    .eq("user_id", profileId)
    .maybeSingle();
  if (error) {
    console.error("Could not load visa", error);
    throw new Error("Could not load your visa details");
  }
  if (!data) return null;
  return {
    visa_type: data.visa_type === "work" ? "work" : "student",
    expiry_date: data.expiry_date,
    renew_by: data.renew_by,
  };
}

export async function saveVisa(db: Db, authUserId: string, input: VisaInput): Promise<{ error?: string }> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return { error: "Please complete your profile first." };
  const { error } = await db.from("visa_records").upsert(
    {
      user_id: profileId,
      visa_type: input.visaType,
      expiry_date: input.expiryDate,
      renew_by: input.renewBy,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) {
    console.error("Could not save visa", error);
    return { error: "We could not save your visa details. Please try again." };
  }
  return {};
}

export async function removeVisa(db: Db, authUserId: string): Promise<{ error?: string }> {
  const profileId = await fetchProfileId(db, authUserId);
  if (!profileId) return {};
  const { error } = await db.from("visa_records").delete().eq("user_id", profileId);
  if (error) {
    console.error("Could not remove visa", error);
    return { error: "We could not remove your visa details. Please try again." };
  }
  return {};
}
