import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { BrowseHeader } from "@/components/listings/browse-header";
import { ListingForm } from "@/components/provider/listing-form";
import { StatusBadge } from "@/components/provider/status-badge";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { countriesQuery, myListingQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/provider/$id")({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const [listing] = await Promise.all([
      context.queryClient.fetchQuery(myListingQuery(params.id)),
      context.queryClient.ensureQueryData(countriesQuery),
    ]);
    if (!listing) throw notFound();
  },
  head: () => ({
    meta: [...pageMeta("Edit listing — Homeward", "Update one of your Homeward listings."), { name: "robots", content: "noindex" }],
  }),
  component: EditListingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function EditListingPage() {
  const { id } = Route.useParams();
  const profile = useProfile();
  const { data: countries } = useSuspenseQuery(countriesQuery);
  const { data: listing } = useSuspenseQuery(myListingQuery(id));
  const navigate = useNavigate();
  if (!listing) return <RouteNotFound />;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <BrowseHeader title={`Edit ${listing.service_name}`} subtitle="Keep your details up to date." />
        <StatusBadge status={listing.verification_status} active={listing.is_active} />
        {listing.rejection_reason && listing.verification_status !== "approved" && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Reason from our team: {listing.rejection_reason}
          </p>
        )}
      </div>
      <ListingForm
        key={listing.id}
        countries={countries}
        defaultCountryId={profile.destination_country_id}
        defaults={{ ownerName: "", email: "", mobileNumber: "", city: "" }}
        initial={listing}
        onSaved={() => {
          void navigate({ to: "/provider" });
        }}
      />
    </div>
  );
}
