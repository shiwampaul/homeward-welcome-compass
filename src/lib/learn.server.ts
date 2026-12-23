import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { generateJson } from "./ai.server";
import { LESSON_PLAN, type Lesson, type LessonPhrase } from "./curriculum";
import { fetchProfile } from "./homeward.server";

type Db = SupabaseClient<Database>;

const PHRASE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["phrases"],
  properties: {
    phrases: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["phrase", "pronunciation", "meaning"],
        properties: {
          phrase: { type: "string" },
          pronunciation: { type: "string" },
          meaning: { type: "string" },
        },
      },
    },
  },
};

function parsePhrases(value: unknown): LessonPhrase[] {
  const list = (value as { phrases?: unknown })?.phrases ?? value;
  if (!Array.isArray(list)) return [];
  return list
    .map((p) => p as Partial<LessonPhrase>)
    .filter((p): p is LessonPhrase => !!p.phrase && !!p.meaning)
    .map((p) => ({ phrase: p.phrase, pronunciation: p.pronunciation ?? "", meaning: p.meaning }));
}

export async function fetchLearnOverview(db: Db, authUserId: string) {
  const profile = await fetchProfile(db, authUserId);
  if (!profile) return null;
  const destinationLanguage = profile.destination.language_name;
  const sourceLanguage = profile.preferred_language;
  const { data } = await db
    .from("user_progress")
    .select("lesson_id, learning_lessons!inner(lesson_day, destination_language, phrases)")
    .eq("user_id", profile.id)
    .eq("completion_status", "completed")
    .eq("learning_lessons.destination_language", destinationLanguage);
  const rows = (data ?? []) as unknown as {
    learning_lessons: { lesson_day: number; phrases: unknown };
  }[];
  return {
    destinationLanguage,
    sourceLanguage,
    completedDays: [...new Set(rows.map((r) => r.learning_lessons.lesson_day))].sort(
      (a, b) => a - b,
    ),
    phrasesLearned: rows.reduce((n, r) => n + parsePhrases(r.learning_lessons.phrases).length, 0),
  };
}

/** Returns the day's lesson, writing it the first time anyone opens that day for this language pair. */
export async function fetchLesson(
  db: Db,
  authUserId: string,
  day: number,
): Promise<{ lesson: Lesson } | { error: string }> {
  const profile = await fetchProfile(db, authUserId);
  if (!profile) return { error: "Please finish your profile first." };
  const plan = LESSON_PLAN.find((p) => p.day === day);
  if (!plan) return { error: "That lesson does not exist." };
  const destinationLanguage = profile.destination.language_name;
  const sourceLanguage = profile.preferred_language;

  const find = () =>
    db
      .from("learning_lessons")
      .select("*")
      .eq("destination_language", destinationLanguage)
      .eq("source_language", sourceLanguage)
      .eq("lesson_day", day)
      .maybeSingle();

  let { data: row } = await find();
  if (!row) {
    let phrases: LessonPhrase[] = [];
    try {
      phrases = parsePhrases(
        await generateJson(
          `You write beginner (A1) language lessons for newcomers to a country. Write exactly 6 short, practical ${destinationLanguage} phrases for the topic given. For each: "phrase" in ${destinationLanguage}; "pronunciation" as a simple phonetic guide a ${sourceLanguage} speaker can read aloud, stressed syllables in capitals; "meaning" translated into ${sourceLanguage}. Everyday wording only.`,
          `Topic: ${plan.title} (${plan.category}). Day ${day} of a 30-day plan.`,
          "lesson",
          PHRASE_SCHEMA,
        ),
      );
    } catch (error) {
      console.error("Could not write lesson", error);
    }
    if (phrases.length === 0) {
      return { error: "This lesson could not be prepared right now. Please try again shortly." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("learning_lessons").upsert(
      {
        destination_language: destinationLanguage,
        source_language: sourceLanguage,
        lesson_day: day,
        lesson_title: plan.title,
        lesson_category: plan.category,
        phrases,
      },
      { onConflict: "destination_language,source_language,lesson_day", ignoreDuplicates: true },
    );
    ({ data: row } = await find());
  }
  if (!row) return { error: "This lesson could not be saved. Please try again." };
  return {
    lesson: {
      id: row.id,
      day: row.lesson_day,
      title: row.lesson_title,
      category: row.lesson_category,
      destinationLanguage,
      sourceLanguage,
      phrases: parsePhrases(row.phrases),
    },
  };
}

export async function completeLesson(
  db: Db,
  authUserId: string,
  lessonId: string,
): Promise<{ error?: string }> {
  const profile = await fetchProfile(db, authUserId);
  if (!profile) return { error: "Please finish your profile first." };
  const { error } = await db.from("user_progress").upsert(
    {
      user_id: profile.id,
      lesson_id: lessonId,
      completion_status: "completed",
      completed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) {
    console.error("Could not save progress", error);
    return { error: "Your progress could not be saved. Please try again." };
  }
  return {};
}
