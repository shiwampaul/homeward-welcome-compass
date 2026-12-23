import { z } from "zod";
import { APP_LANGUAGES } from "./languages";

// The rules a profile must meet before it is saved (shared by the form and the server).
export const profileSchema = z
  .object({
    fullName: z.string().trim().min(1, "Enter your name").max(120),
    mobileNumber: z
      .string()
      .trim()
      .regex(/^\+[1-9][0-9]{6,14}$/, "Use international format, e.g. +491701234567"),
    homeCountryId: z.string().uuid("Choose your home country"),
    destinationCountryId: z.string().uuid("Choose the country you live in"),
    currentCity: z.string().trim().min(1, "Enter your city").max(120),
    userType: z.enum(["student", "worker"]),
    organization: z.string().trim().min(1, "Enter your university or company").max(200),
    languages: z
      .array(z.string().trim().min(1).max(60))
      .min(1, "Add at least one language")
      .max(10),
    preferredLanguage: z.enum(APP_LANGUAGES),
    orgLat: z.number().min(-90).max(90).nullable(),
    orgLng: z.number().min(-180).max(180).nullable(),
  })
  .refine((v) => v.homeCountryId !== v.destinationCountryId, {
    message: "Home and destination country should be different",
    path: ["destinationCountryId"],
  });

// What the form sends: right shapes, not yet checked against the rules above.
export const profileInputSchema = z.object({
  fullName: z.string(),
  mobileNumber: z.string(),
  homeCountryId: z.string(),
  destinationCountryId: z.string(),
  currentCity: z.string(),
  userType: z.string(),
  organization: z.string(),
  languages: z.array(z.string()),
  preferredLanguage: z.string(),
  orgLat: z.number().nullable(),
  orgLng: z.number().nullable(),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;

export type ProfileField =
  | "fullName"
  | "mobileNumber"
  | "homeCountryId"
  | "destinationCountryId"
  | "currentCity"
  | "userType"
  | "organization"
  | "languages"
  | "preferredLanguage"
  | "orgLat"
  | "orgLng";

export type FieldErrors = Partial<Record<ProfileField, string>>;

export type ProfileResult =
  | { ok: true; created: boolean }
  | { ok: false; error: string; fieldErrors: FieldErrors };

export function validateProfile(input: unknown) {
  const parsed = profileSchema.safeParse(input);
  if (parsed.success) return { success: true as const, data: parsed.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0]) as ProfileField;
    fieldErrors[key] ??= issue.message;
  }
  return { success: false as const, fieldErrors };
}
