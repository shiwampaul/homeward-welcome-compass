import type { VerificationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const LABEL: Record<VerificationStatus, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};

export function StatusBadge({ status, active }: { status: VerificationStatus; active: boolean }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <span
        className={cn(
          "rounded-full px-2.5 py-0.5 text-xs font-medium",
          status === "approved" && "bg-primary text-primary-foreground",
          status === "pending" && "bg-accent/50 text-accent-foreground",
          (status === "rejected" || status === "suspended") && "bg-destructive/10 text-destructive",
        )}
      >
        {LABEL[status]}
      </span>
      {!active && (
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          Deactivated
        </span>
      )}
    </span>
  );
}
