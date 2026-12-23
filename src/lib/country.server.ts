import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { fetchProfile } from "./homeward.server";

type Db = SupabaseClient<Database>;
type Tables = Database["public"]["Tables"];
export type Benefit = Tables["country_benefits"]["Row"];
export type Rule = Tables["country_rules"]["Row"];
export type Contact = Tables["country_contacts"]["Row"];

/** Benefits, rules and contacts for the person's destination country and kind of stay. */
export async function fetchCountryInfo(db: Db, authUserId: string) {
  const profile = await fetchProfile(db, authUserId);
  if (!profile) return null;
  const countryId = profile.destination_country_id;
  const forMe = ["all", profile.user_type];
  const [benefits, rules, contacts] = await Promise.all([
    db
      .from("country_benefits")
      .select("*")
      .eq("country_id", countryId)
      .in("applicable_user_type", forMe)
      .order("created_at"),
    db
      .from("country_rules")
      .select("*")
      .eq("country_id", countryId)
      .in("applicable_user_type", forMe)
      .order("created_at"),
    db
      .from("country_contacts")
      .select("*")
      .eq("country_id", countryId)
      .or(`home_country_id.is.null,home_country_id.eq.${profile.home_country_id}`)
      .order("created_at"),
  ]);
  if (benefits.error || rules.error || contacts.error) {
    console.error("Could not load country info", benefits.error ?? rules.error ?? contacts.error);
    throw new Error("Could not load country information");
  }
  return { benefits: benefits.data, rules: rules.data, contacts: contacts.data };
}
