import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/logo";
import { pageMeta } from "@/lib/seo";

const SERVICES = [
  "Clubs",
  "Restaurants",
  "Rooms & PGs",
  "Translator",
  "Currency",
  "Language learning",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "Homeward — Find your people abroad",
      "Homeward helps international students and workers find clubs, restaurants, rooms and everyday help from their home community in a new country.",
    ),
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const navigate = useNavigate();
  // People who are already signed in go straight to their dashboard.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/dashboard", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="flex min-h-svh flex-col lg:flex-row">
      <section className="flex flex-1 flex-col justify-between gap-10 bg-primary p-6 text-primary-foreground md:p-10 lg:p-14">
        <Logo inverted />
        <div className="flex max-w-xl flex-col gap-6">
          <p className="font-mono text-sm uppercase tracking-widest text-accent">
            For students & workers abroad
          </p>
          <h1 className="text-4xl font-semibold leading-tight text-balance md:text-6xl">
            A new country. Your own people, nearby.
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-primary-foreground/80 text-pretty">
            Homeward finds clubs, restaurants and rooms where your home community already is — plus
            translation, currency and the rules of your new home.
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="Homeward services">
            {SERVICES.map((s) => (
              <li
                key={s}
                className="rounded-full border border-primary-foreground/25 px-3 py-1 text-sm text-primary-foreground/90"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-primary-foreground/60">
          Verified listings only. Your data stays yours.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold">Get started</h2>
            <p className="leading-relaxed text-muted-foreground">
              New here or coming back — one step gets you in. Use Google or your email
              address and a password.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              to="/auth"
              className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-5 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="inline-flex h-12 items-center justify-center rounded-lg border border-input bg-card px-5 text-base font-medium transition-colors hover:bg-muted"
            >
              Create account
            </Link>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Already used Homeward before? Create your account with the same email address and your
            profile and saved places will be waiting.
          </p>
        </div>
      </section>
    </main>
  );
}
