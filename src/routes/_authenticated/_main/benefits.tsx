import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Contacts, CountryTabs, SourceLine } from "@/components/country-tabs";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { LIVING_GUIDES } from "@/lib/living";
import { countryInfoQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/benefits")({
  loader: ({ context }) => context.queryClient.ensureQueryData(countryInfoQuery),
  head: () => ({
    meta: pageMeta("Your benefits — Homeward", "Benefits and schemes you may not know you have in your new country."),
  }),
  component: BenefitsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BenefitsPage() {
  const profile = useProfile();
  const { data } = useSuspenseQuery(countryInfoQuery);
  const benefits = data?.benefits ?? [];
  const guides = LIVING_GUIDES[profile.destination.code] ?? [];

  return (
    <>
      <BrowseHeader
        title="Your benefits"
        subtitle={`For ${profile.user_type === "student" ? "students" : "workers"} in ${profile.destination.name}`}
      />
      <CountryTabs />
      {benefits.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">
          Benefits for {profile.destination.name} have not been added yet.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {benefits.map((b) => (
            <li key={b.id} className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
              <h2 className="text-lg font-semibold">{b.title}</h2>
              <p className="leading-relaxed">{b.description}</p>
              {b.eligibility && (
                <p className="text-sm">
                  <span className="font-medium">Who can get it: </span>
                  {b.eligibility}
                </p>
              )}
              {b.application_process && (
                <p className="text-sm">
                  <span className="font-medium">How to apply: </span>
                  {b.application_process}
                </p>
              )}
              <SourceLine url={b.official_source_url} verified={b.last_verified_at} />
            </li>
          ))}
        </ul>
      )}
      <Contacts contacts={data?.contacts ?? []} />
      {guides.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="guides-heading">
          <h2 id="guides-heading" className="text-lg font-semibold">
            Official guides
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {guides.map((g) => (
              <li key={g.href}>
                <a
                  href={g.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 rounded-xl border bg-card p-3 text-sm font-medium hover:bg-muted"
                >
                  {g.label}
                  <ExternalLink className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-sm text-muted-foreground">
        This is a summary, not legal advice. Always confirm eligibility and current requirements
        with the official authorities.
      </p>
    </>
  );
}
