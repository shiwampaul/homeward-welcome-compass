import { useSuspenseQuery } from "@tanstack/react-query";
import { profileQuery } from "@/lib/queries";
import type { Profile } from "@/lib/types";

/** The signed-in person's profile. Only for pages behind the profile check. */
export function useProfile(): Profile {
  const { data } = useSuspenseQuery(profileQuery);
  if (!data) throw new Error("Profile not found");
  return data;
}
