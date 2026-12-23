import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useProfile } from "@/hooks/use-profile";
import { profileQuery } from "@/lib/queries";

// Pages that need a completed profile; people without one go to onboarding first.
export const Route = createFileRoute("/_authenticated/_main")({
  beforeLoad: async ({ context }) => {
    const profile = await context.queryClient.fetchQuery(profileQuery);
    if (!profile) throw redirect({ to: "/onboarding" });
  },
  component: AppLayout,
  errorComponent: (props) => (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <RouteError {...props} />
    </main>
  ),
  notFoundComponent: () => (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <RouteNotFound />
    </main>
  ),
});

function AppLayout() {
  const profile = useProfile();
  return (
    <>
      <AppHeader profile={profile} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pt-6 pb-28 md:py-10">
        <Outlet />
      </main>
      <BottomNav />
    </>
  );
}
