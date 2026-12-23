import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ImagePlus, Loader2, LocateFixed, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuthUser } from "@/hooks/use-auth-user";
import { supabase } from "@/integrations/supabase/client";
import {
  EMPTY_LISTING,
  validateListing,
  type ListingErrors,
  type ListingInput,
} from "@/lib/listing-schema";
import { saveMyListing } from "@/lib/provider.functions";
import type { Country, ManagedListing, ServiceType } from "@/lib/types";
import { cn } from "@/lib/utils";

const TYPES: { value: ServiceType; label: string }[] = [
  { value: "room", label: "Room or PG" },
  { value: "restaurant", label: "Restaurant" },
  { value: "club", label: "Club" },
  { value: "currency_exchange", label: "Currency exchange" },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

type Photo = { path: string; url: string };

const list = (text: string) =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const num = (text: string) => (text.trim() === "" || Number.isNaN(Number(text)) ? null : Number(text));
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);

function fromListing(l: ManagedListing): ListingInput {
  const { club, restaurant, room, exchange } = l;
  return {
    ...EMPTY_LISTING,
    serviceType: l.service_type,
    serviceName: l.service_name,
    ownerName: l.owner_name ?? "",
    email: l.email ?? "",
    mobileNumber: l.mobile_number ?? "",
    address: l.address,
    city: l.city,
    houseNumber: l.house_number ?? "",
    countryId: l.country_id,
    latitude: l.latitude,
    longitude: l.longitude,
    communities:
      club?.country_communities_served ??
      restaurant?.communities_served ??
      room?.country_communities_accepted ??
      [],
    photos: l.photo_paths,
    description:
      club?.description ?? restaurant?.description ?? room?.description ?? exchange?.description ?? "",
    openingTime: hhmm(club?.opening_time ?? restaurant?.opening_time ?? exchange?.opening_time ?? null),
    closingTime: hhmm(club?.closing_time ?? restaurant?.closing_time ?? exchange?.closing_time ?? null),
    entryFee: club?.entry_fee ?? null,
    daysOpen: (club?.days_open ?? []).filter((d): d is (typeof DAYS)[number] =>
      (DAYS as readonly string[]).includes(d),
    ),
    cuisineCountry: restaurant?.cuisine_country ?? "",
    foodCategories: restaurant?.food_categories ?? [],
    menu: restaurant?.menu ?? [],
    priceMin: restaurant?.price_range_min ?? null,
    priceMax: restaurant?.price_range_max ?? null,
    vegetarian: restaurant?.vegetarian_available ?? false,
    halal: restaurant?.halal_available ?? false,
    roomType: room?.room_type ?? "private",
    monthlyRent: room ? Number(room.monthly_rent) : null,
    securityDeposit: room?.security_deposit ?? null,
    currencyCode: room?.currency_code ?? EMPTY_LISTING.currencyCode,
    availableRooms: room?.available_rooms ?? 1,
    totalResidents: room?.total_residents ?? null,
    facilities: room?.facilities ?? [],
    availableFrom: room?.available_from ?? null,
    currencies: exchange?.currencies_supported ?? [],
    rates: exchange?.exchange_rates ?? [],
    serviceFee: exchange?.service_fee ?? null,
  };
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function ListingForm({
  countries,
  defaultCountryId,
  defaults,
  initial,
  onSaved,
}: {
  countries: Country[];
  defaultCountryId: string;
  defaults: { ownerName: string; email: string; mobileNumber: string; city: string };
  initial?: ManagedListing | undefined;
  onSaved: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const authUser = useAuthUser();
  const [v, setV] = useState<ListingInput>(() =>
    initial
      ? fromListing(initial)
      : {
          ...EMPTY_LISTING,
          ...defaults,
          countryId: defaultCountryId,
          currencyCode:
            countries.find((c) => c.id === defaultCountryId)?.currency_code ?? EMPTY_LISTING.currencyCode,
        },
  );
  const [photos, setPhotos] = useState<Photo[]>(() =>
    initial ? initial.photo_paths.map((path, i) => ({ path, url: listingPhotoUrl(initial, i) })) : [],
  );
  const [errors, setErrors] = useState<ListingErrors>({});
  const [locating, setLocating] = useState(false);
  const [uploading, setUploading] = useState(false);
  // Free-text boxes that are turned into lists when saving.
  const [communities, setCommunities] = useState(v.communities.join(", "));
  const [foodCategories, setFoodCategories] = useState(v.foodCategories.join(", "));
  const [facilities, setFacilities] = useState(v.facilities.join(", "));
  const [currencies, setCurrencies] = useState(v.currencies.join(", "));
  const [menu, setMenu] = useState(v.menu.map((m) => `${m.name} - ${m.price}`).join("\n"));
  const [rates, setRates] = useState(v.rates.map((r) => `${r.pair} ${r.rate}`).join("\n"));

  const set = <K extends keyof ListingInput>(key: K, value: ListingInput[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const save = useServerFn(saveMyListing);
  const mutation = useMutation({
    mutationFn: (listing: ListingInput) => save({ data: { id: initial?.id ?? null, listing } }),
    onSuccess: async (res) => {
      if (!res.ok) {
        setErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      toast.success(initial ? "Listing saved" : "Listing sent for review");
      onSaved(res.id);
    },
    onError: () => toast.error("We could not save your listing. Please try again."),
  });

  function useGps() {
    if (!navigator.geolocation) {
      toast.error("Location is not available in this browser. Enter the position by hand.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setV((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        setLocating(false);
        toast.success("Location captured. Check it on the map below.");
      },
      () => {
        setLocating(false);
        toast.error("We couldn't read your location. Enter the position by hand.");
      },
    );
  }

  async function addPhotos(files: FileList | null) {
    if (!files || files.length === 0) return;
    const userId = authUser?.id;
    if (!userId) {
      toast.error("Please sign in again to upload photos.");
      return;
    }
    setUploading(true);
    const added: Photo[] = [];
    for (const file of Array.from(files)) {
      if (photos.length + added.length >= 8) {
        toast.error("Up to 8 photos per listing.");
        break;
      }
      if (!PHOTO_TYPES.includes(file.type)) {
        toast.error(`${file.name}: use a JPG, PNG or WebP photo.`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        toast.error(`${file.name} is larger than 5 MB.`);
        continue;
      }
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("listing-photos").upload(path, file, {
        contentType: file.type,
      });
      if (error) {
        console.error(error);
        toast.error(`${file.name} could not be uploaded.`);
        continue;
      }
      added.push({ path, url: URL.createObjectURL(file) });
    }
    setPhotos((prev) => [...prev, ...added]);
    setUploading(false);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const listing: ListingInput = {
      ...v,
      photos: photos.map((p) => p.path),
      communities: list(communities).map((c) => c.toUpperCase()),
      foodCategories: list(foodCategories),
      facilities: list(facilities),
      currencies: list(currencies).map((c) => c.toUpperCase()),
      menu: menu
        .split("\n")
        .map((line) => {
          const i = line.lastIndexOf("-");
          return i > 0
            ? { name: line.slice(0, i).trim(), price: Number(line.slice(i + 1).trim()) }
            : null;
        })
        .filter((m): m is { name: string; price: number } => !!m && !!m.name && !Number.isNaN(m.price)),
      rates: rates
        .split("\n")
        .map((line) => {
          const [pair = "", rate = ""] = line.trim().split(/\s+/);
          return { pair: pair.toUpperCase(), rate: Number(rate) };
        })
        .filter((r) => r.pair && r.rate > 0),
    };
    const checked = validateListing(listing);
    if (!checked.success) {
      setErrors(checked.fieldErrors);
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setErrors({});
    mutation.mutate(listing);
  }

  const type = v.serviceType;
  const hasPosition = Number.isFinite(v.latitude) && Number.isFinite(v.longitude);
  const hasHours = type !== "room";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8" noValidate>
      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">What are you listing?</legend>
        <div role="radiogroup" aria-label="Type of place" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={type === t.value}
              disabled={!!initial}
              onClick={() => set("serviceType", t.value)}
              className={cn(
                "rounded-xl border p-4 text-left font-medium transition-colors disabled:opacity-60",
                type === t.value ? "border-primary bg-primary/5 text-primary" : "bg-card hover:bg-muted",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Field id="serviceName" label="Name of the place" error={errors.serviceName}>
          <Input id="serviceName" className="h-11" value={v.serviceName} onChange={(e) => set("serviceName", e.target.value)} />
        </Field>
        <Field id="description" label="Description" error={errors.description}>
          <Textarea id="description" rows={3} maxLength={2000} value={v.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">Where is it?</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="address" label="Full address" error={errors.address}>
            <Input id="address" className="h-11" value={v.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" />
          </Field>
          <Field id="houseNumber" label="House or building number" error={errors.houseNumber}>
            <Input id="houseNumber" className="h-11" value={v.houseNumber} onChange={(e) => set("houseNumber", e.target.value)} />
          </Field>
          <Field id="city" label="City" error={errors.city}>
            <Input id="city" className="h-11" value={v.city} onChange={(e) => set("city", e.target.value)} />
          </Field>
          <Field id="countryId" label="Country" error={errors.countryId}>
            <Select value={v.countryId} onValueChange={(c) => set("countryId", c)}>
              <SelectTrigger id="countryId" className="h-11 w-full">
                <SelectValue placeholder="Choose a country" />
              </SelectTrigger>
              <SelectContent>
                {countries.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            We use the exact position to show distances. Stand at the place and capture it, or type
            the coordinates.
          </p>
          <div className="grid gap-3 md:grid-cols-[auto_1fr_1fr] md:items-end">
            <Button type="button" variant="outline" className="h-11" onClick={useGps} disabled={locating}>
              {locating ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LocateFixed className="size-4" aria-hidden="true" />}
              Use my current location
            </Button>
            <Field id="latitude" label="Latitude" error={errors.latitude}>
              <Input id="latitude" inputMode="decimal" className="h-11" value={Number.isFinite(v.latitude) ? String(v.latitude) : ""} onChange={(e) => set("latitude", num(e.target.value) ?? Number.NaN)} />
            </Field>
            <Field id="longitude" label="Longitude" error={errors.longitude}>
              <Input id="longitude" inputMode="decimal" className="h-11" value={Number.isFinite(v.longitude) ? String(v.longitude) : ""} onChange={(e) => set("longitude", num(e.target.value) ?? Number.NaN)} />
            </Field>
          </div>
          {hasPosition && (
            <iframe
              title="Map of the position you entered"
              loading="lazy"
              className="h-56 w-full rounded-xl border"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
                `${v.longitude - 0.006},${v.latitude - 0.004},${v.longitude + 0.006},${v.latitude + 0.004}`,
              )}&layer=mapnik&marker=${v.latitude},${v.longitude}`}
            />
          )}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">Details</legend>
        {type === "room" && (
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="roomType" label="Room type">
              <Select value={v.roomType} onValueChange={(t) => set("roomType", t as ListingInput["roomType"])}>
                <SelectTrigger id="roomType" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private room</SelectItem>
                  <SelectItem value="shared">Shared room</SelectItem>
                  <SelectItem value="pg">PG / Paying guest</SelectItem>
                  <SelectItem value="studio">Studio</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="monthlyRent" label={`Monthly rent (${v.currencyCode})`} error={errors.monthlyRent}>
              <Input id="monthlyRent" inputMode="decimal" className="h-11" value={v.monthlyRent ?? ""} onChange={(e) => set("monthlyRent", num(e.target.value))} />
            </Field>
            <Field id="securityDeposit" label="Security deposit" error={errors.securityDeposit}>
              <Input id="securityDeposit" inputMode="decimal" className="h-11" value={v.securityDeposit ?? ""} onChange={(e) => set("securityDeposit", num(e.target.value))} />
            </Field>
            <Field id="currencyCode" label="Currency" error={errors.currencyCode}>
              <Input id="currencyCode" className="h-11 uppercase" maxLength={3} value={v.currencyCode} onChange={(e) => set("currencyCode", e.target.value.toUpperCase())} />
            </Field>
            <Field id="availableRooms" label="Rooms available now" error={errors.availableRooms}>
              <Input id="availableRooms" inputMode="numeric" className="h-11" value={v.availableRooms} onChange={(e) => set("availableRooms", Math.trunc(num(e.target.value) ?? 0))} />
            </Field>
            <Field id="totalResidents" label="Total residents (optional)" error={errors.totalResidents}>
              <Input id="totalResidents" inputMode="numeric" className="h-11" value={v.totalResidents ?? ""} onChange={(e) => { const n = num(e.target.value); set("totalResidents", n === null ? null : Math.trunc(n)); }} />
            </Field>
            <Field id="availableFrom" label="Available from (optional)">
              <Input id="availableFrom" type="date" className="h-11" value={v.availableFrom ?? ""} onChange={(e) => set("availableFrom", e.target.value || null)} />
            </Field>
            <Field id="facilities" label="Facilities" hint="Separate with commas, e.g. Wi-Fi, Kitchen, Laundry">
              <Input id="facilities" className="h-11" value={facilities} onChange={(e) => setFacilities(e.target.value)} />
            </Field>
          </div>
        )}
        {type === "club" && (
          <>
            <Field id="entryFee" label="Entry fee (leave empty if free)" error={errors.entryFee}>
              <Input id="entryFee" inputMode="decimal" className="h-11" value={v.entryFee ?? ""} onChange={(e) => set("entryFee", num(e.target.value))} />
            </Field>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium" id="days-label">
                Days open
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="days-label">
                {DAYS.map((d) => {
                  const on = v.daysOpen.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set("daysOpen", on ? v.daysOpen.filter((x) => x !== d) : [...v.daysOpen, d])}
                      className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
        {type === "restaurant" && (
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="cuisineCountry" label="Cuisine from">
              <Select
                {...(v.cuisineCountry ? { value: v.cuisineCountry } : {})}
                onValueChange={(c) => set("cuisineCountry", c)}
              >
                <SelectTrigger id="cuisineCountry" className="h-11 w-full">
                  <SelectValue placeholder="Choose a country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((c) => (
                    <SelectItem key={c.id} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="foodCategories" label="Types of dishes" hint="Separate with commas, e.g. Thali, Street food">
              <Input id="foodCategories" className="h-11" value={foodCategories} onChange={(e) => setFoodCategories(e.target.value)} />
            </Field>
            <Field id="priceMin" label="Lowest price per person" error={errors.priceMin}>
              <Input id="priceMin" inputMode="decimal" className="h-11" value={v.priceMin ?? ""} onChange={(e) => set("priceMin", num(e.target.value))} />
            </Field>
            <Field id="priceMax" label="Highest price per person" error={errors.priceMax}>
              <Input id="priceMax" inputMode="decimal" className="h-11" value={v.priceMax ?? ""} onChange={(e) => set("priceMax", num(e.target.value))} />
            </Field>
            <label className="flex items-center gap-3 font-medium">
              <Switch checked={v.vegetarian} onCheckedChange={(c) => set("vegetarian", c)} />
              Vegetarian options
            </label>
            <label className="flex items-center gap-3 font-medium">
              <Switch checked={v.halal} onCheckedChange={(c) => set("halal", c)} />
              Halal options
            </label>
            <div className="md:col-span-2">
              <Field id="menu" label="Menu highlights" hint="One per line: dish - price, e.g. Masala dosa - 7.5">
                <Textarea id="menu" rows={4} value={menu} onChange={(e) => setMenu(e.target.value)} />
              </Field>
            </div>
          </div>
        )}
        {type === "currency_exchange" && (
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="currencies" label="Currencies you exchange" error={errors.currencies} hint="3-letter codes separated by commas, e.g. EUR, INR, USD">
              <Input id="currencies" className="h-11 uppercase" value={currencies} onChange={(e) => setCurrencies(e.target.value)} />
            </Field>
            <Field id="serviceFee" label="Service fee (optional)" error={errors.serviceFee}>
              <Input id="serviceFee" inputMode="decimal" className="h-11" value={v.serviceFee ?? ""} onChange={(e) => set("serviceFee", num(e.target.value))} />
            </Field>
            <div className="md:col-span-2">
              <Field id="rates" label="Your rates (optional)" error={errors.rates} hint="One per line: pair then rate, e.g. EUR/INR 101.2">
                <Textarea id="rates" rows={3} value={rates} onChange={(e) => setRates(e.target.value)} />
              </Field>
            </div>
          </div>
        )}
        {hasHours && (
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="openingTime" label="Opens at" error={errors.openingTime}>
              <Input id="openingTime" type="time" className="h-11" value={v.openingTime ?? ""} onChange={(e) => set("openingTime", e.target.value || null)} />
            </Field>
            <Field id="closingTime" label="Closes at" error={errors.closingTime}>
              <Input id="closingTime" type="time" className="h-11" value={v.closingTime ?? ""} onChange={(e) => set("closingTime", e.target.value || null)} />
            </Field>
          </div>
        )}
        {type !== "currency_exchange" && (
          <Field
            id="communities"
            label={type === "room" ? "Communities you welcome" : "Communities you cater to"}
            hint="Two-letter country codes separated by commas, e.g. IN, PK, NG. Leave empty for everyone."
          >
            <Input id="communities" className="h-11 uppercase" value={communities} onChange={(e) => setCommunities(e.target.value)} />
          </Field>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 font-display text-lg font-semibold">Photos</legend>
        {photos.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((p) => (
              <li key={p.path} className="relative">
                <img src={p.url} alt="" className="aspect-square w-full rounded-xl object-cover" />
                <button
                  type="button"
                  aria-label="Remove photo"
                  className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-card/95 shadow"
                  onClick={() => setPhotos((prev) => prev.filter((x) => x.path !== p.path))}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" className="h-11">
            <label>
              {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
              Upload photos
              <input type="file" accept={PHOTO_TYPES.join(",")} multiple className="sr-only" disabled={uploading} onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          </Button>
          <Button asChild variant="outline" className="h-11">
            <label>
              <Camera className="size-4" aria-hidden="true" />
              Take a photo
              <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={uploading} onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">JPG, PNG or WebP, up to 5 MB each, at most 8.</p>
        {errors.photos && <p className="text-sm text-destructive">{errors.photos}</p>}
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-display text-lg font-semibold">How people reach you</legend>
        <div className="grid gap-5 md:grid-cols-3">
          <Field id="ownerName" label="Contact person" error={errors.ownerName}>
            <Input id="ownerName" className="h-11" value={v.ownerName} onChange={(e) => set("ownerName", e.target.value)} />
          </Field>
          <Field id="email" label="Email" error={errors.email}>
            <Input id="email" type="email" className="h-11" value={v.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field id="mobileNumber" label="Phone" error={errors.mobileNumber} hint="With country code, e.g. +491701234567">
            <Input id="mobileNumber" type="tel" className="h-11" value={v.mobileNumber} onChange={(e) => set("mobileNumber", e.target.value.replace(/[\s-]/g, ""))} />
          </Field>
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" className="h-12 text-base" disabled={mutation.isPending || uploading}>
          {mutation.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {initial ? "Save changes" : "Submit for review"}
        </Button>
        <p className="text-sm text-muted-foreground">
          {initial
            ? "Changing the name, address or position sends the listing back for review."
            : "Your listing appears in search only after an administrator approves it."}
        </p>
      </div>
    </form>
  );
}

function listingPhotoUrl(l: ManagedListing, index: number): string {
  const urls = l.club?.photos ?? l.restaurant?.photos ?? l.room?.photos ?? l.exchange?.photos ?? [];
  return urls[index] ?? "";
}
