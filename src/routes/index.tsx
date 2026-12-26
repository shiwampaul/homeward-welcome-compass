import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { asset } from "@/lib/hosting";
import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { InstallButton } from "@/components/install-button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { supabase } from "@/integrations/supabase/client";
import { pageMeta } from "@/lib/seo";

const SERVICES = [
  { title: "Clubs", detail: "Nights and meet-ups where people from home gather.", image: asset("/images/club-desi.jpg") },
  { title: "Restaurants", detail: "Food that tastes like home, with vegetarian and halal filters.", image: asset("/images/food-chaat.jpg") },
  { title: "Rooms & PGs", detail: "Places to live near your university or workplace.", image: asset("/images/room-flatshare.jpg") },
  { title: "Translator", detail: "Type or speak and get it in the local language.", image: asset("/images/service-translator.jpg") },
  { title: "Currency", detail: "Convert money and find exchange points nearby.", image: asset("/images/service-currency.jpg") },
  { title: "Language learning", detail: "A 30-day plan to basic conversation.", image: asset("/images/service-learn.jpg") },
  { title: "Visa tracker", detail: "See how long your visa has left and when to renew.", image: asset("/images/service-visa.jpg") },
];

const CHALLENGES = [
  { title: "Feeling alone in a new country", text: "Homeward shows clubs, restaurants and communities where people from your home country already meet." },
  { title: "Finding a safe place to live", text: "Rooms, flatshares and PGs are sorted by distance from your university or workplace, and anyone can report a listing that looks wrong." },
  { title: "The language barrier", text: "Translate by typing or speaking, hear the answer aloud, and follow a 30-day plan to learn the basics." },
  { title: "Confusing money", text: "Convert between your home and local currency in a moment and find exchange points near you." },
  { title: "Not knowing the local rules", text: "Read what you must do, what is not allowed and which benefits you can use in the country you live in." },
  { title: "Forgetting visa dates", text: "Enter your student or working visa dates once and always see the years, months and days left." },
];

const STEPS = [
  { title: "Create your account", text: "Sign in with Google or your email address." },
  { title: "Tell us about your move", text: "Choose your home country, the country you live in now, and your university or workplace." },
  { title: "Get your personal dashboard", text: "See places, tools and country information picked for you." },
  { title: "Use it every day", text: "Save places, translate, convert money, learn the language and keep an eye on your visa." },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "Homeward — Find your people abroad",
      "Homeward helps international students and workers find clubs, restaurants, rooms and everyday help from their home community in a new country. Install it like any app.",
    ),
  }),
  component: WelcomePage,
});

const primaryLink = "btn-brand inline-flex h-12 items-center justify-center gap-2 px-7 text-base";
const outlineLink =
  "inline-flex h-12 items-center justify-center rounded-full border border-primary-foreground/40 px-7 text-base font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/10";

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
    <>
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5">
          <Logo />
          <div className="flex items-center gap-2">
            <InstallButton className="h-10" />
            <ThemeToggle />
            <Link
              to="/auth"
              className="inline-flex h-10 items-center rounded-full border border-primary/50 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-col">
        <section className="panel-primary bg-primary text-primary-foreground">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:py-20 lg:grid-cols-2 lg:items-center">
            <div className="flex flex-col gap-6">
              <p className="font-mono text-sm uppercase tracking-widest text-accent">
                For students & workers abroad
              </p>
              <h1 className="text-4xl font-semibold leading-tight text-balance md:text-6xl">
                A new country. Your own people, nearby.
              </h1>
              <p className="max-w-md text-lg leading-relaxed text-primary-foreground/80 text-pretty">
                Homeward finds clubs, restaurants and rooms where your home community already is —
                plus translation, currency, a visa tracker and the rules of your new home.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/auth" className={primaryLink}>
                  Sign in
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link to="/auth" search={{ mode: "signup" }} className={outlineLink}>
                  Sign up
                </Link>
              </div>
              <p className="text-sm text-primary-foreground/70">
                Used Homeward before? Sign up with the same email address and your profile and
                saved places will be waiting.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[asset("/images/club-desi.jpg"), asset("/images/food-chaat.jpg"), asset("/images/service-translator.jpg"), asset("/images/service-visa.jpg")].map(
                (src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    fetchPriority={i === 0 ? "high" : "auto"}
                    className={`aspect-4/3 w-full rounded-2xl object-cover ${i % 2 === 1 ? "translate-y-4" : ""}`}
                  />
                ),
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-14" aria-labelledby="about-heading">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 id="about-heading" className="text-3xl font-semibold text-balance">
              What Homeward is
            </h2>
            <p className="text-lg leading-relaxed text-pretty">
              Moving abroad to study or work is exciting, and hard. Homeward is one app that brings
              together the things you need in your first months: people from home, a place to live,
              help with the language and money, and clear information about the country you now
              live in.
            </p>
          </div>
        </section>

        <section className="bg-card" aria-labelledby="challenges-heading">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-14">
            <h2 id="challenges-heading" className="text-3xl font-semibold text-balance">
              The challenges it solves
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CHALLENGES.map((c) => (
                <li key={c.title} className="flex flex-col gap-2 rounded-2xl border bg-background/40 p-5">
                  <h3 className="text-lg font-semibold">{c.title}</h3>
                  <p className="leading-relaxed text-muted-foreground">{c.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-14" aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-3xl font-semibold text-balance">
            How it works
          </h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 rounded-2xl bg-card p-5">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 pb-14" aria-labelledby="services-heading">
          <h2 id="services-heading" className="text-3xl font-semibold text-balance">
            Everything in one place
          </h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <li
                key={s.title}
                className="relative flex h-44 flex-col justify-end overflow-hidden rounded-2xl bg-scene p-4 text-scene-foreground md:h-52"
              >
                <img src={s.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-60" />
                <span className="absolute inset-0 bg-linear-to-t from-scene/90 via-scene/30 to-transparent" />
                <span className="relative flex flex-col gap-0.5">
                  <span className="font-display text-lg font-semibold leading-tight">{s.title}</span>
                  <span className="text-sm text-scene-foreground/80">{s.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel-primary bg-primary text-primary-foreground">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-5 py-14">
            <h2 className="text-3xl font-semibold text-balance">Keep Homeward on your phone</h2>
            <p className="max-w-xl text-lg leading-relaxed text-primary-foreground/80">
              Install it and it opens from its own icon, full screen, like your other apps.
            </p>
            <div className="flex flex-wrap gap-3">
              <InstallButton className="h-12 px-6 text-base" />
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground">
        <Logo />
        <p>Listings from people on the ground. Your data stays yours.</p>
      </footer>
    </>
  );
}
