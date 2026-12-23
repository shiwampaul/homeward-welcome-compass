import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RestaurantsBrowser } from "@/components/listings/restaurants-browser";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { orgName, orgPoint } from "@/lib/geo";
import { listingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/restaurants")({
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery("restaurant")),
  head: () => ({ meta: pageMeta("Restaurants — Homeward", "Restaurants cooking the dishes you grew up with.") }),
  component: BrowsePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BrowsePage() {
  const profile = useProfile();
  const { data: listings } = useSuspenseQuery(listingsQuery("restaurant"));
  return (
    <>
      <BrowseHeader
        title={`${profile.home.demonym} food in ${profile.destination.name}`}
        subtitle={"Restaurants cooking the dishes you grew up with."}
      />
      <RestaurantsBrowser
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
