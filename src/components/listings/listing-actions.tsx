import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Flag, Heart, Loader2, Navigation, Phone } from "lucide-react";
import { toast } from "sonner";
import { reportListing, toggleSaved } from "@/lib/homeward.functions";
import { savedIdsQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const REASONS = [
  { value: "incorrect_info", label: "Information is incorrect" },
  { value: "closed", label: "Permanently closed" },
  { value: "suspicious", label: "Looks like a scam" },
  { value: "other", label: "Something else" },
] as const;

type Reason = (typeof REASONS)[number]["value"];

export function ListingActions({
  listingId,
  saved,
  directionsHref,
  phone,
}: {
  listingId: string;
  saved: boolean;
  directionsHref: string;
  phone: string | null;
}) {
  const queryClient = useQueryClient();
  const toggle = useServerFn(toggleSaved);
  const mutation = useMutation({
    mutationFn: (save: boolean) => toggle({ data: { listingId, save } }),
    onMutate: async (save) => {
      await queryClient.cancelQueries({ queryKey: savedIdsQuery.queryKey });
      const previous = queryClient.getQueryData(savedIdsQuery.queryKey);
      queryClient.setQueryData(savedIdsQuery.queryKey, (ids) => {
        const rest = (ids ?? []).filter((id) => id !== listingId);
        return save ? [...rest, listingId] : rest;
      });
      return { previous };
    },
    onSuccess: (res, save, context) => {
      if (res.error) {
        queryClient.setQueryData(savedIdsQuery.queryKey, context.previous);
        toast.error(res.error);
      } else toast.success(save ? "Saved" : "Removed from saved");
    },
    onError: (_error, _save, context) => {
      queryClient.setQueryData(savedIdsQuery.queryKey, context?.previous);
      toast.error("Could not update your saved places.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["saved"] }),
  });

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="lg" className="h-11 px-5">
        <a href={directionsHref} target="_blank" rel="noopener noreferrer">
          <Navigation className="size-4" aria-hidden="true" />
          Directions
        </a>
      </Button>
      {phone && (
        <Button asChild variant="outline" size="lg" className="h-11 px-5">
          <a href={`tel:${phone}`}>
            <Phone className="size-4" aria-hidden="true" />
            Call
          </a>
        </Button>
      )}
      <Button
        variant="outline"
        size="lg"
        className="h-11 px-5"
        onClick={() => mutation.mutate(!saved)}
        disabled={mutation.isPending}
        aria-pressed={saved}
      >
        <Heart className={cn("size-4", saved && "fill-primary text-primary")} aria-hidden="true" />
        {saved ? "Saved" : "Save"}
      </Button>
      <ReportDialog listingId={listingId} />
    </div>
  );
}

function ReportDialog({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | "">("");
  const [details, setDetails] = useState("");
  const report = useServerFn(reportListing);
  const mutation = useMutation({
    mutationFn: (input: { reason: Reason; details: string }) =>
      report({ data: { listingId, ...input } }),
    onSuccess: (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Thanks — our team will review this listing.");
      setOpen(false);
      setReason("");
      setDetails("");
    },
    onError: () => toast.error("Could not send your report. Please try again."),
  });

  function submit() {
    if (!reason) {
      toast.error("Please choose a reason.");
      return;
    }
    mutation.mutate({ reason, details });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="lg" className="h-11 px-5 text-muted-foreground">
          <Flag className="size-4" aria-hidden="true" />
          Report
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>Reports are private and help keep Homeward safe.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={reason} onValueChange={(v) => setReason(v as Reason)} className="gap-3">
          {REASONS.map((r) => (
            <div key={r.value} className="flex items-center gap-3">
              <RadioGroupItem value={r.value} id={`reason-${r.value}`} />
              <Label htmlFor={`reason-${r.value}`} className="font-normal">
                {r.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
        <div className="flex flex-col gap-2">
          <Label htmlFor="report-details">Details (optional)</Label>
          <Textarea
            id="report-details"
            maxLength={1000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
