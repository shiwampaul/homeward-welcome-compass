import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchRates, translateText } from "./tools.server";

export const translate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        text: z.string().trim().min(1).max(1000),
        from: z.string().min(2).max(40),
        to: z.string().min(2).max(40),
      })
      .parse(d),
  )
  .handler(async ({ data }) => translateText(data.text, data.from, data.to));

export const getRates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ base: z.string().regex(/^[A-Z]{3}$/) }).parse(d))
  .handler(async ({ data }) => fetchRates(data.base));
