import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BrowseHeader } from "@/components/listings/browse-header";
import { RoomsBrowser } from "@/components/listings/rooms-browser";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { orgName, orgPoint } from "@/lib/geo";
import { listingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/rooms")({
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery("room")),
  head: () => ({ meta: pageMeta("Rooms & PGs — Homeward", "Verified rooms, flatshares and PGs near your university or workplace.") }),
  component: BrowsePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BrowsePage() {
  const profile = useProfile();
  const { data: listings } = useSuspenseQuery(listingsQuery("room"));
  return (
    <>
      <BrowseHeader
        title={`Rooms near ${orgName(profile)}`}
        subtitle={`Verified rooms, flatshares and PGs in ${profile.destination.name}, sorted by distance.`}
      />
      <RoomsBrowser
        listings={listings}
        orgPoint={orgPoint(profile)}
        orgLabel={orgName(profile)}
        homeCode={profile.home.code}
        homeDemonym={profile.home.demonym}
      />
    </>
  );
}
