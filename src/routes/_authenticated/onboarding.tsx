import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { ProfileForm } from "@/components/profile/profile-form";
import { Logo } from "@/components/logo";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { useAuthUser } from "@/hooks/use-auth-user";
import { countriesQuery, profileQuery } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/onboarding")({
  beforeLoad: async ({ context }) => {
    const profile = await context.queryClient.fetchQuery(profileQuery);
    if (profile) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(countriesQuery),
  head: () => ({
    meta: [
      ...pageMeta(
        "Set up your profile — Homeward",
        "Tell Homeward where you're from and where you live now.",
      ),
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OnboardingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function OnboardingPage() {
  const { data: countries } = useSuspenseQuery(countriesQuery);
  const user = useAuthUser();
  const navigate = useNavigate();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-8 md:py-12">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold text-balance">
          Tell us where you&apos;re from and where you are
        </h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          This personalises everything — the clubs, food and rooms we show you, and the currency and
          language tools.
        </p>
      </div>
      <ProfileForm
        countries={countries}
        email={user?.email ?? ""}
        defaultName={user?.name ?? ""}
        submitLabel="Create my profile"
        onSaved={() => {
          void navigate({ to: "/dashboard" });
        }}
      />
    </main>
  );
}
