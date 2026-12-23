import { HouseHeart } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-display text-xl font-semibold", className)}>
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-xl",
          inverted ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground",
        )}
      >
        <HouseHeart className="size-5" aria-hidden="true" />
      </span>
      Homeward
    </span>
  );
}
