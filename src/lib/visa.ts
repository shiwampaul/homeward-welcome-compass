import { z } from "zod";

export type VisaType = "student" | "work";
export type VisaRecord = { visa_type: VisaType; expiry_date: string; renew_by: string | null };
export type TimeLeft = { years: number; months: number; days: number; past: boolean };

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");

export const visaSchema = z
  .object({
    visaType: z.enum(["student", "work"]),
    expiryDate: isoDate,
    renewBy: isoDate.nullable(),
  })
  .refine((v) => v.renewBy === null || v.renewBy <= v.expiryDate, {
    message: "The renewal date must be on or before the expiry date",
    path: ["renewBy"],
  });
export type VisaInput = z.infer<typeof visaSchema>;

function parse(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Moves a date forward by whole months, staying on the last day when the month is shorter. */
function addMonths(date: Date, months: number): Date {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(date.getUTCDate(), lastDay)));
}

/** Calendar time between two dates (YYYY-MM-DD) as whole years, months and days. */
export function timeBetween(fromIso: string, toIso: string): TimeLeft {
  const past = toIso < fromIso;
  const from = parse(past ? toIso : fromIso);
  const to = parse(past ? fromIso : toIso);
  let total =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  if (addMonths(from, total) > to) total -= 1;
  const days = Math.round((to.getTime() - addMonths(from, total).getTime()) / 86_400_000);
  return { years: Math.floor(total / 12), months: total % 12, days, past };
}

export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
