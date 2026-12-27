import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { IS_STATIC_HOST, asset, pageUrl } from "@/lib/hosting";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/google-button";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } => {
    const mode = s["mode"];
    return mode === "signup" || mode === "forgot" ? { mode } : {};
  },
  head: () => ({
    meta: pageMeta(
      "Sign in — Homeward",
      "Sign in to Homeward or create your account with Google or your email address.",
    ),
  }),
  component: AuthPage,
});

const COPY: Record<Mode, { title: string; lead: string; submit: string }> = {
  signin: { title: "Welcome back", lead: "Sign in to pick up where you left off.", submit: "Sign in" },
  signup: {
    title: "Create your account",
    lead: "It takes a minute. Then we'll tailor Homeward to you.",
    submit: "Create account",
  },
  forgot: {
    title: "Set a new password",
    lead: "Enter your email address and we'll send you a link to choose a new password.",
    submit: "Send the link",
  },
};

const tabClass = (active: boolean) =>
  cn(
    "flex h-11 items-center justify-center rounded-full text-sm transition-colors",
    active
      ? "bg-gradient-primary font-semibold text-primary-foreground shadow-sm"
      : "font-medium text-muted-foreground hover:text-foreground",
  );

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  aside,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  hint?: string;
  aside?: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      <div className="relative">
        <Input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={8}
          className="h-12 rounded-2xl bg-card px-4 pr-12"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={shown}
          onClick={() => setShown((s) => !s)}
          className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-r-2xl text-muted-foreground transition-colors hover:text-foreground"
        >
          {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
      {hint !== undefined && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function AuthPage() {
  const search = Route.useSearch();
  const mode: Mode = search.mode ?? "signin";
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const copy = COPY[mode];

  // Someone who is already signed in, or who just came back from Google or an email link.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/dashboard", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "signup") {
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        toast.error("Your password needs at least one letter and one number.");
        return;
      }
      if (password !== confirm) {
        toast.error("The two passwords don't match. Please type them again.");
        return;
      }
    }
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(
            error.message.toLowerCase().includes("confirm")
              ? "Please confirm your email address first. Check your inbox for our message."
              : "That email and password don't match. Please try again.",
          );
          return;
        }
        await navigate({ to: "/dashboard" });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: pageUrl("/auth"),
            data: { full_name: fullName.trim() },
          },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (data.session) await navigate({ to: "/dashboard" });
        else setNotice("Check your inbox: we sent you a link to confirm your email address.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: pageUrl("/reset-password"),
        });
        if (error) {
          toast.error("We could not send the link. Please try again.");
          return;
        }
        setNotice("If that address has an account, a link to choose a new password is on its way.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="relative isolate flex h-44 flex-col justify-between overflow-hidden bg-scene p-5 text-scene-foreground sm:h-56 lg:h-auto lg:p-10">
        <img
          src={asset("/images/auth-scene.jpg")}
          alt=""
          fetchPriority="high"
          width={900}
          height={1200}
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <span className="absolute inset-0 -z-10 bg-linear-to-t from-scene/90 via-scene/20 to-scene/30" />
        <Link to="/" aria-label="Homeward home" className="w-fit">
          <Logo inverted />
        </Link>
        <div className="flex max-w-md flex-col gap-3">
          <p className="font-display text-2xl font-semibold leading-tight text-balance lg:text-5xl">
            A new country, with people who've been there.
          </p>
          <p className="hidden text-lg leading-relaxed text-scene-foreground/80 text-pretty lg:block">
            Housing, community, careers and everyday essentials, tailored to where you're from and
            what you need.
          </p>
        </div>
      </section>

      <section className="relative flex items-center justify-center p-5 py-8 lg:p-10">
        <ThemeToggle className="absolute top-4 right-4 lg:top-6 lg:right-6" />
        <div className="flex w-full max-w-md flex-col gap-5 pt-10 lg:pt-0">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-3xl font-semibold">{copy.title}</h1>
            <p className="leading-relaxed text-muted-foreground">{copy.lead}</p>
          </div>

          {mode !== "forgot" && (
            <>
              <nav aria-label="Sign in or sign up" className="grid grid-cols-2 gap-1 rounded-full border bg-muted p-1">
                <Link to="/auth" replace aria-current={mode === "signin" ? "page" : undefined} className={tabClass(mode === "signin")}>
                  Sign in
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  replace
                  aria-current={mode === "signup" ? "page" : undefined}
                  className={tabClass(mode === "signup")}
                >
                  Sign up
                </Link>
              </nav>
              {/* Google sign-in runs through the Lovable-hosted site, so the static copy offers email only. */}
              {!IS_STATIC_HOST && (
                <>
                  <GoogleButton
                    onSignedIn={() => {
                      void navigate({ to: "/dashboard" });
                    }}
                  />
                  <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    or
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}
            </>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {mode === "signup" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="full-name">Full name</Label>
                <Input
                  id="full-name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  className="h-12 rounded-2xl bg-card px-4"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                className="h-12 rounded-2xl bg-card px-4"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {mode !== "forgot" && (
              <PasswordField
                id="password"
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                {...(mode === "signup" ? { hint: "At least 8 characters, with a letter and a number." } : {})}
                {...(mode === "signin"
                  ? {
                      aside: (
                        <Link to="/auth" search={{ mode: "forgot" }} className="text-sm text-primary underline-offset-4 hover:underline">
                          Forgot password?
                        </Link>
                      ),
                    }
                  : {})}
              />
            )}
            {mode === "signup" && (
              <PasswordField
                id="confirm-password"
                label="Confirm password"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
              />
            )}
            <Button type="submit" disabled={busy} className="btn-brand h-13 text-base">
              {copy.submit}
              <ArrowRight aria-hidden="true" />
            </Button>
            {notice !== null && (
              <p role="status" className="rounded-2xl border bg-card p-3 text-sm leading-relaxed">
                {notice}
              </p>
            )}
          </form>

          {mode === "forgot" && (
            <p className="text-sm text-muted-foreground">
              Remembered it?{" "}
              <Link to="/auth" className="font-medium text-primary underline-offset-4 hover:underline">
                Back to sign in
              </Link>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
