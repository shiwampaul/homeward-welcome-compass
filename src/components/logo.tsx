import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";

/** `inverted` sits on a picture: the name turns white there, in both light and dark mode. */
export function Logo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-2.5 font-display text-xl font-semibold",
        inverted && "text-scene-foreground",
        className,
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-sm ring-1 ring-primary-foreground/25">
        <Compass className="size-5" aria-hidden="true" />
      </span>
      Homeward
    </span>
  );
}
