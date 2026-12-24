import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight, Copy, Loader2, Mic, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useProfile } from "@/hooks/use-profile";
import { QUICK_PHRASES, TRANSLATE_LANGUAGES, speechCode } from "@/lib/languages";
import { pageMeta } from "@/lib/seo";
import { canListen, listenOnce, speak } from "@/lib/speech";
import { translate } from "@/lib/tools.functions";

export const Route = createFileRoute("/_authenticated/_main/translator")({
  head: () => ({
    meta: pageMeta("Translator — Homeward", "Type or speak, and get it in the local language."),
  }),
  component: TranslatorPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function LanguageSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  label: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-11 flex-1" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TranslatorPage() {
  const profile = useProfile();
  const options = [
    ...new Set([
      ...TRANSLATE_LANGUAGES.map((l) => l.name),
      profile.home.language_name,
      profile.destination.language_name,
    ]),
  ];
  const [from, setFrom] = useState(
    profile.home.language_name === profile.destination.language_name
      ? "English"
      : profile.home.language_name,
  );
  const [to, setTo] = useState(profile.destination.language_name);
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stopListening, setStopListening] = useState<(() => void) | null>(null);

  const run = useServerFn(translate);
  const mutation = useMutation({
    mutationFn: (input: { text: string; from: string; to: string }) => run({ data: input }),
    onSuccess: (res) => {
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setError(null);
      setOutput(res.translation);
    },
    onError: () => setError("The translator is unavailable right now. Please try again shortly."),
  });

  function go(value = text) {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (from === to) {
      setError("Choose two different languages.");
      return;
    }
    mutation.mutate({ text: trimmed, from, to });
  }

  function onMic() {
    if (stopListening) {
      stopListening();
      return;
    }
    if (!canListen()) {
      setError("Voice input is not supported in this browser. Please type instead.");
      return;
    }
    const session = listenOnce(speechCode(from));
    setStopListening(() => session.stop);
    session.result
      .then((heard) => {
        setText(heard);
        go(heard);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setStopListening(null));
  }

  return (
    <>
      <BrowseHeader title="Translator" subtitle="Talk to anyone, in both directions." />
      <div className="flex items-center gap-2">
        <LanguageSelect value={from} onChange={setFrom} options={options} label="Translate from" />
        <button
          type="button"
          aria-label="Swap languages"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-muted"
          onClick={() => {
            setFrom(to);
            setTo(from);
            setText(output);
            setOutput(text);
          }}
        >
          <ArrowLeftRight className="size-5" aria-hidden="true" />
        </button>
        <LanguageSelect value={to} onChange={setTo} options={options} label="Translate to" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <form
          className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
        >
          <Textarea
            aria-label={`Text in ${from}`}
            placeholder="Type what you want to say…"
            maxLength={1000}
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="resize-none border-0 p-0 text-lg shadow-none focus-visible:ring-0"
          />
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onMic}>
              {stopListening ? (
                <Square className="size-4" aria-hidden="true" />
              ) : (
                <Mic className="size-4" aria-hidden="true" />
              )}
              {stopListening ? "Stop" : "Speak"}
            </Button>
            <Button type="submit" className="h-11 px-6" disabled={mutation.isPending || !text.trim()}>
              {mutation.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Translate
            </Button>
          </div>
        </form>

        <div className="flex flex-col gap-3 panel-primary rounded-2xl bg-primary p-4 text-primary-foreground">
          <p className="min-h-36 flex-1 text-lg leading-relaxed whitespace-pre-wrap" aria-live="polite">
            {output || <span className="text-primary-foreground/60">The translation appears here.</span>}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              className="h-11"
              disabled={!output}
              onClick={() => {
                if (!speak(output, speechCode(to))) toast.error("Audio is not supported in this browser.");
              }}
            >
              <Volume2 className="size-4" aria-hidden="true" />
              Listen
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="h-11"
              disabled={!output}
              onClick={() => {
                navigator.clipboard
                  .writeText(output)
                  .then(() => toast.success("Copied"))
                  .catch(() => toast.error("Could not copy."));
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="phrases-heading">
        <h2 id="phrases-heading" className="text-lg font-semibold">
          Quick phrases
        </h2>
        <ul className="flex flex-wrap gap-2">
          {QUICK_PHRASES.map((p) => (
            <li key={p}>
              <button
                type="button"
                className="rounded-full border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted"
                onClick={() => {
                  setFrom("English");
                  setText(p);
                  if (to === "English") {
                    setError("Choose two different languages.");
                    return;
                  }
                  mutation.mutate({ text: p, from: "English", to });
                }}
              >
                {p}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
