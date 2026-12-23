import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Contacts, CountryTabs, SourceLine } from "@/components/country-tabs";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import type { Rule } from "@/lib/country.server";
import { countryInfoQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_main/rules")({
  loader: ({ context }) => context.queryClient.ensureQueryData(countryInfoQuery),
  head: () => ({
    meta: pageMeta("Rules and limits — Homeward", "Local rules to know before you get a fine or visa trouble."),
  }),
  component: RulesPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const GROUPS = [
  { kind: "mandatory", title: "You must" },
  { kind: "prohibited", title: "Not allowed" },
  { kind: "guidance", title: "Good to know" },
] as const;

function RuleCard({ rule }: { rule: Rule }) {
  return (
    <li className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold">{rule.title}</h3>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            rule.is_official ? "bg-primary text-primary-foreground" : "bg-accent/40 text-accent-foreground",
          )}
        >
          {rule.is_official ? "Official rule" : "Cultural guidance"}
        </span>
      </div>
      <p className="leading-relaxed">{rule.description}</p>
      {rule.possible_consequences && (
        <p className="text-sm">
          <span className="font-medium">If you don&apos;t: </span>
          {rule.possible_consequences}
        </p>
      )}
      <SourceLine url={rule.official_source_url} verified={rule.last_verified_at} />
    </li>
  );
}

function RulesPage() {
  const profile = useProfile();
  const { data } = useSuspenseQuery(countryInfoQuery);
  const rules = data?.rules ?? [];
  const categories = [...new Set(rules.map((r) => r.category))].sort();
  const [category, setCategory] = useState("All");
  const shown = rules.filter((r) => category === "All" || r.category === category);

  return (
    <>
      <BrowseHeader title="Rules and limits" subtitle={`Know these in ${profile.destination.name} before you get a fine`} />
      <CountryTabs />
      {rules.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">
          Rules for {profile.destination.name} have not been added yet.
        </p>
      ) : (
        <>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Category">
            {["All", ...categories].map((c) => (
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
          {GROUPS.map(({ kind, title }) => {
            const group = shown.filter((r) => r.mandatory_or_prohibited === kind);
            if (group.length === 0) return null;
            return (
              <section key={kind} className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold">{title}</h2>
                <ul className="grid gap-3 md:grid-cols-2">
                  {group.map((r) => (
                    <RuleCard key={r.id} rule={r} />
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}
      <Contacts contacts={data?.contacts ?? []} />
      <p className="text-sm text-muted-foreground">
        This is a summary, not legal advice. Confirm details with the immigration office or the
        relevant authority.
      </p>
    </>
  );
}
