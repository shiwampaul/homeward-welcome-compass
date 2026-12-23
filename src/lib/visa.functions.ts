import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { visaSchema } from "./visa";
import { fetchVisa, removeVisa, saveVisa } from "./visa.server";

export const getVisa = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchVisa(context.supabase, context.userId));

export const saveVisaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => visaSchema.parse(d))
  .handler(async ({ data, context }) => saveVisa(context.supabase, context.userId, data));

export const removeVisaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => removeVisa(context.supabase, context.userId));
