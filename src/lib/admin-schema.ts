import { z } from "zod";

const userType = z.enum(["all", "student", "worker"]);
const optionalUrl = z.union([z.literal(""), z.string().trim().url("Enter a full web address")]);
const optionalDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);

export const benefitSchema = z.object({
  id: z.string().uuid().nullable(),
  countryId: z.string().uuid("Choose a country"),
  title: z.string().trim().min(1, "Enter a title").max(160),
  description: z.string().trim().min(1, "Enter a description").max(2000),
  eligibility: z.string().trim().max(2000),
  applicationProcess: z.string().trim().max(2000),
  officialSourceUrl: optionalUrl,
  applicableUserType: userType,
  lastVerifiedAt: optionalDate,
});

export const ruleSchema = z.object({
  id: z.string().uuid().nullable(),
  countryId: z.string().uuid("Choose a country"),
  title: z.string().trim().min(1, "Enter a title").max(160),
  category: z.string().trim().min(1, "Enter a category").max(80),
  description: z.string().trim().min(1, "Enter a description").max(2000),
  kind: z.enum(["mandatory", "prohibited", "guidance"]),
  possibleConsequences: z.string().trim().max(1000),
  officialSourceUrl: optionalUrl,
  isOfficial: z.boolean(),
  applicableUserType: userType,
  lastVerifiedAt: optionalDate,
});

export type BenefitInput = z.infer<typeof benefitSchema>;
export type RuleInput = z.infer<typeof ruleSchema>;

export const reviewSchema = z
  .object({
    listingId: z.string().uuid(),
    decision: z.enum(["approved", "rejected", "suspended", "pending"]),
    remarks: z.string().trim().max(1000),
  })
  .refine((v) => v.decision === "approved" || v.remarks.length > 0, {
    message: "Give a reason so the owner knows what to fix",
    path: ["remarks"],
  });
