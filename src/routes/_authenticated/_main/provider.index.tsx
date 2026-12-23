import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { BrowseHeader } from "@/components/listings/browse-header";
import { listingPhoto, SERVICE_LABEL } from "@/components/listings/listing-meta";
import { StatusBadge } from "@/components/provider/status-badge";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { setMyListingActive } from "@/lib/provider.functions";
import { myListingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/provider/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myListingsQuery),
  head: () => ({
    meta: pageMeta("Your listings — Homeward", "Add and manage the rooms, restaurants, clubs and exchange points you offer."),
  }),
  component: ProviderPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProviderPage() {
  const queryClient = useQueryClient();
  const { data: listings } = useSuspenseQuery(myListingsQuery);
  const setActive = useServerFn(setMyListingActive);
  const toggle = useMutation({
    mutationFn: (input: { id: string; active: boolean }) => setActive({ data: input }),
    onSuccess: async (res, input) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      toast.success(input.active ? "Listing reactivated" : "Listing deactivated");
    },
    onError: () => toast.error("We could not change that listing."),
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <BrowseHeader title="Your listings" subtitle="Offer a room, restaurant, club or exchange point to newcomers." />
        <Button asChild className="h-11 px-5">
          <Link to="/provider/new">
            <Plus className="size-4" aria-hidden="true" />
            Add a listing
          </Link>
        </Button>
      </div>
      {listings.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
          You haven&apos;t listed anything yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {listings.map((l) => (
            <li key={l.id} className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
              <img src={listingPhoto(l)} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs font-medium uppercase tracking-wide text-primary">
                  {SERVICE_LABEL[l.service_type]}
                </span>
                <span className="truncate font-display text-lg font-semibold">{l.service_name}</span>
                <span className="truncate text-sm text-muted-foreground">
                  {l.address}, {l.city}
                </span>
                <StatusBadge status={l.verification_status} active={l.is_active} />
                {l.rejection_reason && l.verification_status !== "approved" && (
                  <p className="text-sm text-destructive">Reason: {l.rejection_reason}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button asChild variant="outline" className="h-10">
                  <Link to="/provider/$id" params={{ id: l.id }}>
                    Edit
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="h-10"
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ id: l.id, active: !l.is_active })}
                >
                  {l.is_active ? "Deactivate" : "Reactivate"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
