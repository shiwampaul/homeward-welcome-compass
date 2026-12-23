import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteMyAccount } from "@/lib/homeward.functions";
import { ProfileForm } from "@/components/profile/profile-form";
import { ListingCard } from "@/components/listings/listing-card";
import { SERVICE_LABEL } from "@/components/listings/listing-meta";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { AccountControls, useSignOut } from "@/components/account-controls";
import { useAuthUser } from "@/hooks/use-auth-user";
import { countriesQuery, isAdminQuery, savedListingsQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_main/profile")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(countriesQuery),
      context.queryClient.ensureQueryData(savedListingsQuery),
    ]),
  head: () => ({
    meta: pageMeta("Your profile — Homeward", "Your details and the places you saved."),
  }),
  component: ProfilePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProfilePage() {
  const profile = useProfile();
  const { data: countries } = useSuspenseQuery(countriesQuery);
  const { data: saved } = useSuspenseQuery(savedListingsQuery);
  const user = useAuthUser();
  const signOut = useSignOut();
  const { data: admin } = useQuery(isAdminQuery);
  const remove = useServerFn(deleteMyAccount);
  const deletion = useMutation({
    mutationFn: () => remove(),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await signOut();
    },
    onError: () => toast.error("We could not delete your account. Please try again."),
  });
  const linkClass =
    "flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 font-medium transition-colors hover:bg-muted";

  return (
    <div className="grid gap-10 lg:grid-cols-5">
      <section className="flex flex-col gap-6 lg:col-span-3" aria-labelledby="profile-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 id="profile-heading" className="text-3xl font-semibold">
            Your profile
          </h1>
          <AccountControls className="flex flex-wrap items-center gap-2 [&>button]:h-9" />
        </div>
        <ProfileForm
          countries={countries}
          email={user?.email || profile.email}
          initial={profile}
          submitLabel="Save changes"
        />
        <div className="flex flex-col gap-3 border-t pt-6">
          <h2 className="text-xl font-semibold">Delete your account</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            This removes your profile, saved places, lesson progress and any listings you added.
            It cannot be undone.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="h-11 w-fit text-destructive">
                Delete my account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your profile, saved places, lesson progress and listings will be removed for good.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my account</AlertDialogCancel>
                <AlertDialogAction disabled={deletion.isPending} onClick={() => deletion.mutate()}>
                  Yes, delete it
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>
      <section className="flex flex-col gap-4 lg:col-span-2" aria-labelledby="saved-heading">
        <nav aria-label="More" className="flex flex-col gap-2">
          <Link to="/provider" className={linkClass}>
            List your room, restaurant or club
            <ChevronRight className="size-4 text-primary" aria-hidden="true" />
          </Link>
          {admin && (
            <Link to="/admin" className={linkClass}>
              Admin: review listings and reports
              <ChevronRight className="size-4 text-primary" aria-hidden="true" />
            </Link>
          )}
        </nav>
        <h2 id="saved-heading" className="text-xl font-semibold">
          Saved places
        </h2>
        {saved.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            Tap Save on any club, restaurant or room to keep it here.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {saved.map((l) => (
              <li key={l.id} className="flex">
                <ListingCard
                  listing={l}
                  km={null}
                  eyebrow={SERVICE_LABEL[l.service_type]}
                  meta={l.city}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
