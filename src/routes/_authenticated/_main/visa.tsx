import { useState, type FormEvent } from "react";
import { asset } from "@/lib/hosting";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Briefcase, CalendarClock, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { visaQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { timeBetween, todayIso, visaSchema, type TimeLeft, type VisaType } from "@/lib/visa";
import { removeVisaFn, saveVisaFn } from "@/lib/visa.functions";

export const Route = createFileRoute("/_authenticated/_main/visa")({
  loader: ({ context }) => context.queryClient.ensureQueryData(visaQuery),
  head: () => ({
    meta: pageMeta("Visa tracker — Homeward", "See how long your visa has left and when to renew it."),
  }),
  component: VisaPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const TYPES = [
  { value: "student", label: "Student visa", Icon: GraduationCap },
  { value: "work", label: "Working visa", Icon: Briefcase },
] as const;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Countdown({ title, date, left, tone }: { title: string; date: string; left: TimeLeft; tone: "primary" | "accent" }) {
  const parts = [
    { n: left.years, unit: left.years === 1 ? "year" : "years" },
    { n: left.months, unit: left.months === 1 ? "month" : "months" },
    { n: left.days, unit: left.days === 1 ? "day" : "days" },
  ];
  const today = !left.past && left.years + left.months + left.days === 0;
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl p-5",
        left.past
          ? "bg-destructive text-destructive-foreground"
          : tone === "primary"
            ? "bg-primary text-primary-foreground"
            : "bg-accent text-accent-foreground",
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm opacity-80">{formatDate(date)}</p>
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {parts.map((p) => (
          <div key={p.unit} className="flex flex-col rounded-xl bg-background/15 p-3 text-center">
            <dd className="font-display text-4xl font-semibold tabular-nums">{p.n}</dd>
            <dt className="text-sm opacity-80">{p.unit}</dt>
          </div>
        ))}
      </dl>
      <p className="text-sm font-medium">{today ? "That is today." : left.past ? "This date has passed." : "left from today"}</p>
    </div>
  );
}

function VisaPage() {
  const { data: visa } = useSuspenseQuery(visaQuery);
  const queryClient = useQueryClient();
  const [visaType, setVisaType] = useState<VisaType>(visa?.visa_type ?? "student");
  const [expiryDate, setExpiryDate] = useState(visa?.expiry_date ?? "");
  const [renewBy, setRenewBy] = useState(visa?.renew_by ?? "");
  const [error, setError] = useState<string | null>(null);
  const today = todayIso();

  const save = useServerFn(saveVisaFn);
  const remove = useServerFn(removeVisaFn);
  const saving = useMutation({
    mutationFn: (input: { visaType: VisaType; expiryDate: string; renewBy: string | null }) => save({ data: input }),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: visaQuery.queryKey });
      toast.success("Visa details saved");
    },
    onError: () => toast.error("We could not save your visa details. Please try again."),
  });
  const removing = useMutation({
    mutationFn: () => remove(),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setExpiryDate("");
      setRenewBy("");
      await queryClient.invalidateQueries({ queryKey: visaQuery.queryKey });
      toast.success("Visa details removed");
    },
    onError: () => toast.error("We could not remove your visa details. Please try again."),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = visaSchema.safeParse({ visaType, expiryDate, renewBy: renewBy || null });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the dates.");
      return;
    }
    setError(null);
    saving.mutate(parsed.data);
  }

  return (
    <>
      <div className="relative flex min-h-44 flex-col justify-end overflow-hidden rounded-2xl bg-scene p-6 text-scene-foreground md:min-h-56">
        <img
          src={asset("/images/service-visa.jpg")}
          alt="An open passport with visa stamps"
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover opacity-60"
        />
        <span className="absolute inset-0 bg-linear-to-t from-scene/90 via-scene/30 to-transparent" />
        <div className="relative">
          <BrowseHeader title="Visa tracker" subtitle="" />
          <p className="max-w-xl leading-relaxed text-primary-foreground/85">
            Keep your student or working visa dates in one place and see exactly how long is left.
          </p>
        </div>
      </div>

      {visa ? (
        <section className="grid gap-4 md:grid-cols-2" aria-label="Time left on your visa">
          <Countdown
            title={`Your ${visa.visa_type === "student" ? "student" : "working"} visa expires`}
            date={visa.expiry_date}
            left={timeBetween(today, visa.expiry_date)}
            tone="primary"
          />
          {visa.renew_by ? (
            <Countdown
              title="Renew it by"
              date={visa.renew_by}
              left={timeBetween(today, visa.renew_by)}
              tone="accent"
            />
          ) : (
            <div className="flex flex-col justify-center gap-2 rounded-2xl border border-dashed bg-card p-5">
              <CalendarClock className="size-6 text-primary" aria-hidden="true" />
              <p className="leading-relaxed text-muted-foreground">
                Add the date you need to renew by below and we&apos;ll count down to that too.
              </p>
            </div>
          )}
        </section>
      ) : (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-muted-foreground">
          You haven&apos;t added your visa yet. Enter the dates below to start the countdown.
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-2xl border bg-card p-5">
        <h2 className="text-xl font-semibold">{visa ? "Update your visa details" : "Add your visa details"}</h2>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium" id="visaType-label">
            Type of visa
          </span>
          <div role="radiogroup" aria-labelledby="visaType-label" className="grid grid-cols-2 gap-3">
            {TYPES.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={visaType === value}
                onClick={() => setVisaType(value)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4 text-left font-medium transition-colors",
                  visaType === value ? "border-primary bg-primary/5 text-primary" : "bg-card hover:bg-muted",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="expiryDate">Visa expires on</Label>
            <Input id="expiryDate" type="date" required className="h-11" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="renewBy">Renew by (optional)</Label>
            <Input id="renewBy" type="date" className="h-11" value={renewBy} max={expiryDate || undefined} onChange={(e) => setRenewBy(e.target.value)} />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" className="h-11 px-6" disabled={saving.isPending}>
            Save visa details
          </Button>
          {visa && (
            <Button type="button" variant="outline" className="h-11" disabled={removing.isPending} onClick={() => removing.mutate()}>
              Remove
            </Button>
          )}
        </div>
      </form>
      <p className="text-sm text-muted-foreground">
        Homeward only counts the days from the dates you enter. Always check the exact dates and renewal
        rules with the immigration office.
      </p>
    </>
  );
}
