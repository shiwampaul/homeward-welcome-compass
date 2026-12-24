import { Link } from "@tanstack/react-router";
import type { Country } from "@/lib/types";

export function LivingIn({ country }: { country: Country }) {
  return (
    <section aria-labelledby="living-heading" className="flex flex-col gap-4">
      <h2 id="living-heading" className="text-xl font-semibold">
        Living in {country.name}
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        <Link
          to="/benefits"
          className="flex min-h-28 flex-col justify-end panel-primary rounded-2xl bg-primary p-4 text-primary-foreground transition-opacity hover:opacity-90"
        >
          <span className="font-display text-lg font-semibold">Your benefits</span>
          <span className="text-sm text-primary-foreground/80">Extra features for you</span>
        </Link>
        <Link
          to="/rules"
          className="flex min-h-28 flex-col justify-end rounded-2xl bg-accent p-4 text-accent-foreground transition-opacity hover:opacity-90"
        >
          <span className="font-display text-lg font-semibold">Rules and limits</span>
          <span className="text-sm text-accent-foreground/80">What is not allowed</span>
        </Link>
      </div>
    </section>
  );
}
