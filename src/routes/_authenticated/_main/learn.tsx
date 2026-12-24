import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Mic, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { LESSON_CATEGORIES, LESSON_PLAN, nextLessonDay, type Lesson } from "@/lib/curriculum";
import { speechCode } from "@/lib/languages";
import { getLesson, markLessonComplete } from "@/lib/learn.functions";
import { learnOverviewQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { canListen, listenOnce, soundsLike, speak } from "@/lib/speech";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_main/learn")({
  head: () => ({
    meta: pageMeta("Learn the language — Homeward", "A 30-day beginner plan for the language of your new country."),
  }),
  component: LearnPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function LearnPage() {
  const queryClient = useQueryClient();
  const { data: overview, isPending, isError } = useQuery(learnOverviewQuery);
  const [category, setCategory] = useState<string>("All");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [heard, setHeard] = useState<Record<number, boolean>>({});

  const load = useServerFn(getLesson);
  const open = useMutation({
    mutationFn: (day: number) => load({ data: { day } }),
    onSuccess: (res) => {
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setHeard({});
      setLesson(res.lesson);
    },
    onError: () => toast.error("This lesson could not be opened. Please try again."),
  });
  const complete = useServerFn(markLessonComplete);
  const finish = useMutation({
    mutationFn: (lessonId: string) => complete({ data: { lessonId } }),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["learn"] });
      toast.success("Lesson completed");
      setLesson(null);
    },
    onError: () => toast.error("Your progress could not be saved. Please try again."),
  });

  if (isPending) return <p className="text-muted-foreground">Loading your plan…</p>;
  if (isError || !overview)
    return <p role="alert" className="text-destructive">Your learning plan could not be loaded. Please try again.</p>;

  const lang = overview.destinationLanguage;
  const done = new Set(overview.completedDays);
  const today = nextLessonDay(overview.completedDays);
  const code = speechCode(lang);

  if (lesson) {
    return (
      <>
        <BrowseHeader title={`Day ${lesson.day}: ${lesson.title}`} subtitle={`${lesson.category} · taught in ${lesson.sourceLanguage}`} />
        <ul className="flex flex-col gap-3">
          {lesson.phrases.map((p, i) => (
            <li key={p.phrase} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-0.5">
                <span className="font-display text-xl font-semibold" lang={code}>
                  {p.phrase}
                </span>
                {p.pronunciation && <span className="font-mono text-sm text-primary">{p.pronunciation}</span>}
                <span className="text-muted-foreground">{p.meaning}</span>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    if (!speak(p.phrase, code)) toast.error("Audio is not supported in this browser.");
                  }}
                >
                  <Volume2 className="size-4" aria-hidden="true" />
                  Listen
                </Button>
                {canListen() && (
                  <Button
                    variant="outline"
                    className="h-11"
                    onClick={() => {
                      listenOnce(code)
                        .result.then((said) => {
                          const ok = soundsLike(said, p.phrase);
                          setHeard((h) => ({ ...h, [i]: ok }));
                          if (ok) toast.success("That sounded right!");
                          else toast.message(`We heard: “${said}”. Try once more.`);
                        })
                        .catch((e: Error) => toast.error(e.message));
                    }}
                  >
                    {heard[i] ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
                    Say it
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <Button className="h-12 px-6 text-base" disabled={finish.isPending} onClick={() => finish.mutate(lesson.id)}>
            {finish.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {done.has(lesson.day) ? "Done again" : "Mark lesson complete"}
          </Button>
          <Button variant="outline" className="h-12 px-6 text-base" onClick={() => setLesson(null)}>
            Back to plan
          </Button>
        </div>
      </>
    );
  }

  const plan = LESSON_PLAN.filter((d) => category === "All" || d.category === category);

  return (
    <>
      <BrowseHeader title={`Learn ${lang}`} subtitle={`Taught in ${overview.sourceLanguage}, for beginners`} />
      <section className="flex flex-col gap-4 panel-primary rounded-3xl bg-primary p-6 text-primary-foreground md:p-8" aria-label="Your plan">
        <p className="font-mono text-sm uppercase tracking-widest text-accent">Your plan</p>
        <h2 className="text-2xl font-semibold md:text-3xl">30 days to basic {lang}</h2>
        <p className="text-primary-foreground/80">
          Day {today} of 30 · {done.size} {done.size === 1 ? "lesson" : "lessons"} done · {overview.phrasesLearned} phrases learned
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-primary-foreground/20" role="progressbar" aria-valuemin={0} aria-valuemax={30} aria-valuenow={done.size} aria-label="Lessons completed">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(done.size / 30) * 100}%` }} />
        </div>
        <Button variant="secondary" className="h-12 w-fit px-6 text-base" disabled={open.isPending} onClick={() => open.mutate(today)}>
          {open.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {open.isPending ? "Preparing your lesson…" : "Start today's lesson"}
        </Button>
      </section>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Topics">
        {["All", ...LESSON_CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium",
              category === c ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {plan.map((d) => (
          <li key={d.day}>
            <button
              type="button"
              disabled={open.isPending}
              onClick={() => open.mutate(d.day)}
              className="flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-muted disabled:opacity-60"
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-medium",
                  done.has(d.day) ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                )}
              >
                {done.has(d.day) ? <Check className="size-5" aria-label="Completed" /> : d.day}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{d.title}</span>
                <span className="text-sm text-muted-foreground">
                  Day {d.day} · {d.category}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
