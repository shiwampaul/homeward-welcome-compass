import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/google-button";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { pageMeta } from "@/lib/seo";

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
    lead: "Used Homeward before? Use the same email address and your profile and saved places will be waiting.",
    submit: "Create account",
  },
  forgot: {
    title: "Set a new password",
    lead: "Enter your email address and we'll send you a link to choose a new password.",
    submit: "Send the link",
  },
};

function AuthPage() {
  const search = Route.useSearch();
  const mode: Mode = search.mode ?? "signin";
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (data.session) await navigate({ to: "/dashboard" });
        else setNotice("Check your inbox: we sent you a link to confirm your email address.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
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
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link to="/" aria-label="Homeward home">
          <Logo />
        </Link>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">{copy.title}</h1>
          <p className="leading-relaxed text-muted-foreground">{copy.lead}</p>
        </div>

        {mode !== "forgot" && (
          <>
            <GoogleButton
              onSignedIn={() => {
                void navigate({ to: "/dashboard" });
              }}
            />
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="h-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {mode !== "forgot" && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password">Password</Label>
                {mode === "signin" && (
                  <Link to="/auth" search={{ mode: "forgot" }} className="text-sm text-primary underline-offset-4 hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={8}
                className="h-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          <Button type="submit" disabled={busy} className="h-12 text-base">
            {copy.submit}
          </Button>
          {notice !== null && (
            <p role="status" className="rounded-lg bg-muted p-3 text-sm leading-relaxed">
              {notice}
            </p>
          )}
        </form>

        <p className="text-sm text-muted-foreground">
          {mode === "signin" ? (
            <>
              New to Homeward?{" "}
              <Link to="/auth" search={{ mode: "signup" }} className="font-medium text-primary underline-offset-4 hover:underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link to="/auth" className="font-medium text-primary underline-offset-4 hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
