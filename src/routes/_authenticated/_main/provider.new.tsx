import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BrowseHeader } from "@/components/listings/browse-header";
import { ListingForm } from "@/components/provider/listing-form";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { countriesQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/provider/new")({
  loader: ({ context }) => context.queryClient.ensureQueryData(countriesQuery),
  head: () => ({
    meta: pageMeta("Add a listing — Homeward", "List a room, restaurant, club or exchange point on Homeward."),
  }),
  component: NewListingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function NewListingPage() {
  const profile = useProfile();
  const { data: countries } = useSuspenseQuery(countriesQuery);
  const navigate = useNavigate();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <BrowseHeader title="Add a listing" subtitle="Tell newcomers what you offer. Your listing goes live as soon as you post it." />
      <ListingForm
        countries={countries}
        defaultCountryId={profile.destination_country_id}
        defaults={{
          ownerName: profile.full_name,
          email: profile.email,
          mobileNumber: profile.mobile_number,
          city: profile.current_city,
        }}
        onSaved={() => {
          void navigate({ to: "/provider" });
        }}
      />
    </div>
  );
}
