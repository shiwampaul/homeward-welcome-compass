import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RouteCard } from "@/components/dashboard/route-card";
import { ServiceGrid } from "@/components/dashboard/service-grid";
import { Recommendations } from "@/components/dashboard/recommendations";
import { LivingIn } from "@/components/dashboard/living-in";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { listingDistance, orgName, orgPoint } from "@/lib/geo";
import { useQuery } from "@tanstack/react-query";
import { nextLessonDay } from "@/lib/curriculum";
import { learnOverviewQuery, listingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import type { Listing } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/_main/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery()),
  head: () => ({
    meta: pageMeta("Dashboard — Homeward", "Your journey, your services and places picked for you."),
  }),
  component: DashboardPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function DashboardPage() {
  const profile = useProfile();
  const { data: listings } = useSuspenseQuery(listingsQuery());
  const { data: learn } = useQuery(learnOverviewQuery);
  const learnDetail = learn ? `Day ${nextLessonDay(learn.completedDays)} of 30` : "30-day plan";
  const origin = orgPoint(profile);
  const home = profile.home.code;

  const servesHome = (l: Listing) =>
    l.club?.country_communities_served.includes(home) ||
    l.restaurant?.communities_served.includes(home) ||
    l.restaurant?.cuisine_country === home ||
    l.room?.country_communities_accepted.includes(home);

  const recommended = listings
    .map((l) => ({ listing: l, km: listingDistance(l, origin), match: !!servesHome(l) }))
    .sort((a, b) => Number(b.match) - Number(a.match) || (a.km ?? 1e9) - (b.km ?? 1e9))
    .slice(0, 3);

  return (
    <>
      <RouteCard profile={profile} org={orgName(profile)} />
      <ServiceGrid profile={profile} org={orgName(profile)} learnDetail={learnDetail} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Recommendations items={recommended} homeDemonym={profile.home.demonym} />
        </div>
        <LivingIn country={profile.destination} />
      </div>
    </>
  );
}
