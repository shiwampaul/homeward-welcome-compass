import type { GeoPoint, Listing } from "./types";

export function distanceKm(a: GeoPoint, b: GeoPoint) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function listingDistance(listing: Listing, from: GeoPoint | null) {
  if (!from) return null;
  return distanceKm(from, { lat: listing.latitude, lng: listing.longitude });
}

export function formatDistance(km: number | null) {
  if (km === null) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dayName(index: number) {
  return DAYS[((index % 7) + 7) % 7] ?? "";
}

function toMinutes(time: string) {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Handles venues that close after midnight; `days` lists the day the evening starts. */
export function isOpenAt(
  opening: string | null,
  closing: string | null,
  now: Date,
  days?: string[],
) {
  if (!opening || !closing) return false;
  const open = toMinutes(opening);
  const close = toMinutes(closing);
  const current = now.getHours() * 60 + now.getMinutes();
  const today = dayName(now.getDay());
  const yesterday = dayName(now.getDay() + 6);
  const runsOn = (day: string) => !days || days.length === 0 || days.includes(day);

  if (close > open) return runsOn(today) && current >= open && current < close;
  return (runsOn(today) && current >= open) || (runsOn(yesterday) && current < close);
}

/** "Open tonight": the venue runs this evening, regardless of the current time. */
export function opensTonight(days: string[], now: Date) {
  return days.includes(dayName(now.getDay()));
}

export function formatTime(time: string | null) {
  return time ? time.slice(0, 5) : "—";
}

export function formatMoney(amount: number | null, currency: string) {
  if (amount === null || amount === undefined) return "—";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function directionsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function orgPoint(profile: {
  university_workplace_lat: number | null;
  university_workplace_lng: number | null;
}): GeoPoint | null {
  if (profile.university_workplace_lat === null || profile.university_workplace_lng === null)
    return null;
  return { lat: profile.university_workplace_lat, lng: profile.university_workplace_lng };
}

export function orgName(profile: {
  user_type: "student" | "worker";
  university_name: string | null;
  company_name: string | null;
}) {
  return (
    (profile.user_type === "student" ? profile.university_name : profile.company_name) ??
    "your workplace"
  );
}
