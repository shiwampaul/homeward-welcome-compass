import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BrowseHeader } from "@/components/listings/browse-header";
import { ClubsBrowser } from "@/components/listings/clubs-browser";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { orgName, orgPoint } from "@/lib/geo";
import { listingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/clubs")({
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery("club")),
  head: () => ({ meta: pageMeta("Clubs — Homeward", "Verified clubs where your home community goes.") }),
  component: BrowsePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BrowsePage() {
  const profile = useProfile();
  const { data: listings } = useSuspenseQuery(listingsQuery("club"));
  return (
    <>
      <BrowseHeader
        title={`${profile.home.demonym} clubs in ${profile.destination.name}`}
        subtitle={"Verified venues where your community actually goes."}
      />
      <ClubsBrowser
        listings={listings}
        orgPoint={orgPoint(profile)}
        orgLabel={orgName(profile)}
        homeCode={profile.home.code}
        homeDemonym={profile.home.demonym}
        currency={profile.destination.currency_code}
      />
    </>
  );
}
