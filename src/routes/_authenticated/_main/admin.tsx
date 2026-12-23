import { useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BrowseHeader } from "@/components/listings/browse-header";
import { listingPhoto, SERVICE_LABEL } from "@/components/listings/listing-meta";
import { verifiedLabel } from "@/components/country-tabs";
import { RouteError, RouteNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteCountryEntryFn,
  reviewListingFn,
  saveBenefitFn,
  saveRuleFn,
  setReportStatusFn,
} from "@/lib/admin.functions";
import { benefitSchema, ruleSchema, type BenefitInput, type RuleInput } from "@/lib/admin-schema";
import type { Benefit, Rule } from "@/lib/country.server";
import {
  allCountryInfoQuery,
  countriesQuery,
  isAdminQuery,
  reportsQuery,
  reviewListingsQuery,
} from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import type { Country, ManagedListing, VerificationStatus } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/_main/admin")({
  // Hides the page from non-administrators; every admin action is checked again on the server.
  beforeLoad: async ({ context }) => {
    const admin = await context.queryClient.fetchQuery(isAdminQuery);
    if (!admin) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(countriesQuery),
  head: () => ({
    meta: [...pageMeta("Admin — Homeward", "Review listings, reports and country information."), { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const STATUSES: { value: VerificationStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
];

function AdminPage() {
  const { data: countries } = useSuspenseQuery(countriesQuery);
  return (
    <>
      <BrowseHeader title="Admin" subtitle="Review listings and reports, and keep country information current." />
      <Tabs defaultValue="listings" className="flex flex-col gap-6">
        <TabsList className="w-fit">
          <TabsTrigger value="listings">Listings</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="benefits">Benefits</TabsTrigger>
          <TabsTrigger value="rules">Rules</TabsTrigger>
        </TabsList>
        <TabsContent value="listings">
          <ListingsReview />
        </TabsContent>
        <TabsContent value="reports">
          <Reports />
        </TabsContent>
        <TabsContent value="benefits">
          <CountryEntries kind="benefits" countries={countries} />
        </TabsContent>
        <TabsContent value="rules">
          <CountryEntries kind="rules" countries={countries} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function Failed() {
  return (
    <p role="alert" className="text-destructive">
      This could not be loaded. Please try again.
    </p>
  );
}

function ListingsReview() {
  const [status, setStatus] = useState<VerificationStatus>("pending");
  const { data, isPending, isError } = useQuery(reviewListingsQuery(status));
  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Status" className="flex w-fit flex-wrap rounded-xl bg-muted p-1 text-sm">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={status === s.value}
            onClick={() => setStatus(s.value)}
            className={`rounded-lg px-3 py-1.5 font-medium ${status === s.value ? "bg-card shadow-sm" : "text-muted-foreground"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {isPending ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : isError ? (
        <Failed />
      ) : data.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">Nothing here.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((l) => (
            <ReviewCard key={l.id} listing={l} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewCard({ listing: l }: { listing: ManagedListing }) {
  const queryClient = useQueryClient();
  const [remarks, setRemarks] = useState("");
  const review = useServerFn(reviewListingFn);
  const mutation = useMutation({
    mutationFn: (decision: VerificationStatus) =>
      review({ data: { listingId: l.id, decision, remarks } }),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      toast.success("Decision saved");
    },
    onError: () => toast.error("That decision could not be saved."),
  });
  const decide = (decision: VerificationStatus) => {
    if (decision !== "approved" && !remarks.trim()) {
      toast.error("Give a reason so the owner knows what to fix.");
      return;
    }
    mutation.mutate(decision);
  };
  const detail = l.room
    ? `Rent ${l.room.monthly_rent} ${l.room.currency_code} · ${l.room.room_type}`
    : l.club
      ? `Entry ${l.club.entry_fee ?? "free"} · ${l.club.days_open.join(", ")}`
      : l.restaurant
        ? `${l.restaurant.cuisine_country ?? ""} ${l.restaurant.food_categories.join(", ")}`
        : (l.exchange?.currencies_supported.join(", ") ?? "");

  return (
    <li className="flex flex-col gap-4 rounded-2xl border bg-card p-4">
      <div className="flex gap-4">
        <img src={listingPhoto(l)} alt="" loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-medium uppercase tracking-wide text-primary">
            {SERVICE_LABEL[l.service_type]}
            {!l.is_active && " · deactivated by owner"}
          </span>
          <span className="font-display text-lg font-semibold">{l.service_name}</span>
          <span className="text-sm text-muted-foreground">
            {l.address}, {l.city}
          </span>
          <span className="text-sm">{detail}</span>
          <span className="text-sm text-muted-foreground">
            {[l.owner_name, l.email, l.mobile_number].filter(Boolean).join(" · ")}
          </span>
          <a
            href={`https://www.openstreetmap.org/?mlat=${l.latitude}&mlon=${l.longitude}#map=17/${l.latitude}/${l.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit text-sm text-primary underline-offset-4 hover:underline"
          >
            Check position on the map
          </a>
          {l.possible_duplicate && (
            <span className="w-fit rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
              Possible duplicate: same name at the same spot
            </span>
          )}
          {l.rejection_reason && <span className="text-sm text-destructive">Last reason: {l.rejection_reason}</span>}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`remarks-${l.id}`}>Note to the owner (needed unless approving)</Label>
        <Textarea id={`remarks-${l.id}`} rows={2} maxLength={1000} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        {l.verification_status !== "approved" && (
          <Button className="h-10" disabled={mutation.isPending} onClick={() => decide("approved")}>
            {mutation.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Approve
          </Button>
        )}
        {l.verification_status === "pending" && (
          <>
            <Button variant="outline" className="h-10" disabled={mutation.isPending} onClick={() => decide("pending")}>
              Request corrections
            </Button>
            <Button variant="outline" className="h-10" disabled={mutation.isPending} onClick={() => decide("rejected")}>
              Reject
            </Button>
          </>
        )}
        {l.verification_status === "approved" && (
          <Button variant="outline" className="h-10" disabled={mutation.isPending} onClick={() => decide("suspended")}>
            Suspend
          </Button>
        )}
      </div>
    </li>
  );
}

const REASON: Record<string, string> = {
  incorrect_info: "Information is incorrect",
  closed: "Permanently closed",
  suspicious: "Looks like a scam",
  other: "Something else",
};

function Reports() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery(reportsQuery);
  const setStatus = useServerFn(setReportStatusFn);
  const mutation = useMutation({
    mutationFn: (input: { id: string; status: "open" | "resolved" }) => setStatus({ data: input }),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
    },
    onError: () => toast.error("The report could not be updated."),
  });
  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (isError) return <Failed />;
  if (data.length === 0)
    return <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">No reports yet.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {data.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-medium">
              {r.listing_name} {r.listing_city && <span className="text-muted-foreground">· {r.listing_city}</span>}
            </span>
            <span className="text-sm">{REASON[r.reason] ?? r.reason}</span>
            {r.details && <span className="text-sm text-muted-foreground">{r.details}</span>}
            <span className="text-xs text-muted-foreground">
              {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · listing is {r.listing_status || "gone"} · report is {r.status}
            </span>
          </div>
          <Button
            variant="outline"
            className="h-10 shrink-0"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ id: r.id, status: r.status === "open" ? "resolved" : "open" })}
          >
            {r.status === "open" ? "Mark resolved" : "Reopen"}
          </Button>
        </li>
      ))}
    </ul>
  );
}

type Draft = {
  id: string | null;
  countryId: string;
  title: string;
  description: string;
  eligibility: string;
  applicationProcess: string;
  category: string;
  kind: RuleInput["kind"];
  possibleConsequences: string;
  isOfficial: boolean;
  officialSourceUrl: string;
  applicableUserType: BenefitInput["applicableUserType"];
  lastVerifiedAt: string;
};

const emptyDraft = (countryId: string): Draft => ({
  id: null,
  countryId,
  title: "",
  description: "",
  eligibility: "",
  applicationProcess: "",
  category: "",
  kind: "mandatory",
  possibleConsequences: "",
  isOfficial: true,
  officialSourceUrl: "",
  applicableUserType: "all",
  lastVerifiedAt: "",
});

function CountryEntries({ kind, countries }: { kind: "benefits" | "rules"; countries: Country[] }) {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery(allCountryInfoQuery);
  const [countryId, setCountryId] = useState(countries.find((c) => c.code === "DE")?.id ?? countries[0]?.id ?? "");
  const [draft, setDraft] = useState<Draft | null>(null);
  const saveBenefit = useServerFn(saveBenefitFn);
  const saveRule = useServerFn(saveRuleFn);
  const remove = useServerFn(deleteCountryEntryFn);
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "country-info"] });
    await queryClient.invalidateQueries({ queryKey: ["country-info"] });
  };
  const save = useMutation({
    mutationFn: async (d: Draft) => {
      if (kind === "benefits") {
        const parsed = benefitSchema.safeParse(d);
        if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
        return saveBenefit({ data: parsed.data });
      }
      const parsed = ruleSchema.safeParse(d);
      if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
      return saveRule({ data: parsed.data });
    },
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await refresh();
      setDraft(null);
      toast.success("Saved");
    },
    onError: () => toast.error("That could not be saved."),
  });
  const del = useMutation({
    mutationFn: (id: string) =>
      remove({ data: { table: kind === "benefits" ? "country_benefits" : "country_rules", id } }),
    onSuccess: async (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      await refresh();
      toast.success("Deleted");
    },
    onError: () => toast.error("That entry could not be deleted."),
  });

  if (isPending) return <p className="text-muted-foreground">Loading…</p>;
  if (isError) return <Failed />;
  const entries: (Benefit | Rule)[] = (kind === "benefits" ? data.benefits : data.rules).filter(
    (e) => e.country_id === countryId,
  );
  const edit = (e: Benefit | Rule) =>
    setDraft({
      ...emptyDraft(e.country_id),
      id: e.id,
      title: e.title,
      description: e.description,
      officialSourceUrl: e.official_source_url ?? "",
      applicableUserType: e.applicable_user_type as Draft["applicableUserType"],
      lastVerifiedAt: e.last_verified_at ?? "",
      ...("category" in e
        ? {
            category: e.category,
            kind: e.mandatory_or_prohibited as Draft["kind"],
            possibleConsequences: e.possible_consequences ?? "",
            isOfficial: e.is_official,
          }
        : { eligibility: e.eligibility ?? "", applicationProcess: e.application_process ?? "" }),
    });
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${kind}-country`}>Country</Label>
          <Select value={countryId} onValueChange={setCountryId}>
            <SelectTrigger id={`${kind}-country`} className="h-11 w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button className="h-11" onClick={() => setDraft(emptyDraft(countryId))}>
          Add {kind === "benefits" ? "a benefit" : "a rule"}
        </Button>
      </div>

      {draft && (
        <form
          className="flex flex-col gap-4 rounded-2xl border bg-card p-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(draft);
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="entry-title">Title</Label>
              <Input id="entry-title" className="h-11" value={draft.title} onChange={(e) => set("title", e.target.value)} />
            </div>
            {kind === "rules" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="entry-category">Category</Label>
                <Input id="entry-category" className="h-11" placeholder="e.g. Transport" value={draft.category} onChange={(e) => set("category", e.target.value)} />
              </div>
            )}
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="entry-description">Description</Label>
              <Textarea id="entry-description" rows={3} value={draft.description} onChange={(e) => set("description", e.target.value)} />
            </div>
            {kind === "benefits" ? (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="entry-eligibility">Who can get it</Label>
                  <Textarea id="entry-eligibility" rows={2} value={draft.eligibility} onChange={(e) => set("eligibility", e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="entry-process">How to apply</Label>
                  <Textarea id="entry-process" rows={2} value={draft.applicationProcess} onChange={(e) => set("applicationProcess", e.target.value)} />
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="entry-kind">Type</Label>
                  <Select value={draft.kind} onValueChange={(k) => set("kind", k as Draft["kind"])}>
                    <SelectTrigger id="entry-kind" className="h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mandatory">You must</SelectItem>
                      <SelectItem value="prohibited">Not allowed</SelectItem>
                      <SelectItem value="guidance">Good to know</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="entry-consequences">What happens otherwise</Label>
                  <Input id="entry-consequences" className="h-11" value={draft.possibleConsequences} onChange={(e) => set("possibleConsequences", e.target.value)} />
                </div>
                <label className="flex items-center gap-3 font-medium">
                  <Switch checked={draft.isOfficial} onCheckedChange={(c) => set("isOfficial", c)} />
                  Official legal rule (off = cultural guidance)
                </label>
              </>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="entry-url">Official source link</Label>
              <Input id="entry-url" className="h-11" placeholder="https://…" value={draft.officialSourceUrl} onChange={(e) => set("officialSourceUrl", e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="entry-for">Applies to</Label>
              <Select value={draft.applicableUserType} onValueChange={(t) => set("applicableUserType", t as Draft["applicableUserType"])}>
                <SelectTrigger id="entry-for" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Everyone</SelectItem>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="worker">Workers</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="entry-verified">Last verified on</Label>
              <Input id="entry-verified" type="date" className="h-11" value={draft.lastVerifiedAt} onChange={(e) => set("lastVerifiedAt", e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="h-11" disabled={save.isPending}>
              {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Save
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">Nothing added for this country yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 rounded-2xl border bg-card p-4">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-medium">{e.title}</span>
                <span className="text-sm text-muted-foreground">{e.description}</span>
                <span className="text-xs text-muted-foreground">
                  {verifiedLabel(e.last_verified_at)} · for {e.applicable_user_type === "all" ? "everyone" : `${e.applicable_user_type}s`}
                </span>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" aria-label={`Edit ${e.title}`} onClick={() => edit(e)}>
                  <Pencil className="size-4" aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Delete ${e.title}`} disabled={del.isPending} onClick={() => del.mutate(e.id)}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        People see these under <Link to="/benefits" className="text-primary underline-offset-4 hover:underline">My country</Link>.
      </p>
    </div>
  );
}
