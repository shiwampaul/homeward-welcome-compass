import { useState } from "react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeftRight } from "lucide-react";
import { BrowseHeader } from "@/components/listings/browse-header";
import { ListingCard } from "@/components/listings/listing-card";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProfile } from "@/hooks/use-profile";
import { convertAmount } from "@/lib/currency";
import { formatMoney, formatTime, listingDistance, orgPoint } from "@/lib/geo";
import { countriesQuery, listingsQuery, ratesQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/currency")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(countriesQuery),
      context.queryClient.ensureQueryData(listingsQuery("currency_exchange")),
    ]),
  head: () => ({
    meta: pageMeta("Currency — Homeward", "Convert your home currency and find exchange points nearby."),
  }),
  component: CurrencyPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function CurrencyPage() {
  const profile = useProfile();
  const { data: countries } = useSuspenseQuery(countriesQuery);
  const { data: exchanges } = useSuspenseQuery(listingsQuery("currency_exchange"));
  const [from, setFrom] = useState(profile.home.currency_code);
  const [to, setTo] = useState(profile.destination.currency_code);
  const [amount, setAmount] = useState("10000");
  const [sort, setSort] = useState<"distance" | "rate">("distance");
  const { data: rates, isPending } = useQuery(ratesQuery(from));

  const currencies = [...new Set(countries.map((c) => c.currency_code))].sort();
  const rate = rates?.ok ? rates.rates[to] : undefined;
  const value = Number(amount);
  const pair = `${from}/${to}`;
  const origin = orgPoint(profile);

  const points = exchanges
    .map((l) => ({
      l,
      km: listingDistance(l, origin),
      rate: l.exchange?.exchange_rates?.find((r) => r.pair === pair)?.rate ?? null,
    }))
    .sort((a, b) =>
      sort === "rate" ? (b.rate ?? -1) - (a.rate ?? -1) : (a.km ?? 1e9) - (b.km ?? 1e9),
    );

  return (
    <>
      <BrowseHeader title="Currency exchange" subtitle={`${from} to ${to}, at the latest available rate.`} />

      <section className="flex flex-col gap-5 rounded-3xl border bg-card p-5 md:p-8" aria-label="Converter">
        <div className="grid items-end gap-4 md:grid-cols-[1fr_auto_1fr]">
          <div className="flex flex-col gap-2">
            <Label htmlFor="amount">You change</Label>
            <div className="flex gap-2">
              <Input
                id="amount"
                inputMode="decimal"
                className="h-12 text-lg"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              />
              <Select value={from} onValueChange={setFrom}>
                <SelectTrigger className="h-12 w-28" aria-label="From currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <button
            type="button"
            aria-label="Swap currencies"
            className="mx-auto flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-muted"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
          >
            <ArrowLeftRight className="size-5" aria-hidden="true" />
          </button>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">You get</span>
            <div className="flex gap-2">
              <output
                aria-live="polite"
                className="flex h-12 flex-1 items-center rounded-lg bg-secondary px-3 font-display text-2xl font-semibold text-primary"
              >
                {rate !== undefined && Number.isFinite(value)
                  ? formatMoney(convertAmount(value, rate), to)
                  : "—"}
              </output>
              <Select value={to} onValueChange={setTo}>
                <SelectTrigger className="h-12 w-28" aria-label="To currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground" role="status">
          {isPending
            ? "Loading the latest rate…"
            : !rates?.ok
              ? (rates?.error ?? "Live exchange rates cannot be retrieved right now.")
              : rate === undefined
                ? `No rate is available for ${to}.`
                : `1 ${from} = ${rate} ${to} · Last updated ${new Date(rates.updatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`}
        </p>
        <p className="text-sm text-muted-foreground">
          Rates shown here are a guide. The final rate and fees charged by an exchange provider may
          differ.
        </p>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="points-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="points-heading" className="text-xl font-semibold">
            Exchange points near you
          </h2>
          <div role="radiogroup" aria-label="Sort by" className="flex rounded-xl bg-muted p-1 text-sm">
            {(["distance", "rate"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={sort === s}
                onClick={() => setSort(s)}
                className={`rounded-lg px-3 py-1.5 font-medium ${sort === s ? "bg-card shadow-sm" : "text-muted-foreground"}`}
              >
                {s === "distance" ? "Nearest" : "Best rate"}
              </button>
            ))}
          </div>
        </div>
        {points.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">
            No verified exchange points in {profile.destination.name} yet.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {points.map(({ l, km, rate: r }) => (
              <li key={l.id} className="flex">
                <ListingCard
                  listing={l}
                  km={km}
                  eyebrow={r !== null ? `${pair} ${r}` : undefined}
                  meta={`Open ${formatTime(l.exchange?.opening_time ?? null)}–${formatTime(l.exchange?.closing_time ?? null)}`}
                  badges={l.exchange?.currencies_supported.slice(0, 4) ?? []}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
