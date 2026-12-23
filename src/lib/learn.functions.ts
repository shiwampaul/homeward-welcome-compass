import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { completeLesson, fetchLearnOverview, fetchLesson } from "./learn.server";

export const getLearnOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchLearnOverview(context.supabase, context.userId));

export const getLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ day: z.number().int().min(1).max(30) }).parse(d))
  .handler(async ({ data, context }) => fetchLesson(context.supabase, context.userId, data.day));

export const markLessonComplete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ lessonId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) =>
    completeLesson(context.supabase, context.userId, data.lessonId),
  );
