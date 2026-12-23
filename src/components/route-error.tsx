import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center"
    >
      <p className="font-medium">We couldn&apos;t load this right now</p>
      <p className="text-sm text-muted-foreground">Please try again in a moment.</p>
      <button
        type="button"
        className="text-sm text-primary underline-offset-4 hover:underline"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-2 rounded-2xl border border-dashed p-10 text-center">
      <p className="font-medium">We couldn&apos;t find that page</p>
      <p className="text-sm text-muted-foreground">It may have been removed or the link is wrong.</p>
    </div>
  );
}
