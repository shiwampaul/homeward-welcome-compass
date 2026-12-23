import { z } from "zod";

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 18:30")
  .nullable();
const money = z.number().min(0, "Cannot be negative").max(1_000_000).nullable();
const tags = z.array(z.string().trim().min(1).max(60)).max(20);

/** Everything a provider can enter for a place; which parts apply depends on the type. */
export const listingSchema = z
  .object({
    serviceType: z.enum(["club", "restaurant", "room", "currency_exchange"]),
    serviceName: z.string().trim().min(1, "Enter the name of the place").max(160),
    ownerName: z.string().trim().max(120),
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address")]),
    mobileNumber: z.union([
      z.literal(""),
      z.string().trim().regex(/^\+[1-9][0-9]{6,14}$/, "Use international format, e.g. +491701234567"),
    ]),
    address: z.string().trim().min(1, "Enter the address").max(300),
    city: z.string().trim().min(1, "Enter the city").max(120),
    houseNumber: z.string().trim().max(40),
    countryId: z.string().uuid("Choose the country"),
    latitude: z.number({ message: "Set the location" }).min(-90).max(90),
    longitude: z.number({ message: "Set the location" }).min(-180).max(180),
    communities: tags,
    photos: z.array(z.string().min(1).max(300)).max(8, "Up to 8 photos"),
    description: z.string().trim().max(2000),
    openingTime: time,
    closingTime: time,
    // club
    entryFee: money,
    daysOpen: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])),
    // restaurant
    cuisineCountry: z.string().trim().max(3),
    foodCategories: tags,
    menu: z.array(z.object({ name: z.string().trim().min(1).max(80), price: z.number().min(0) })).max(30),
    priceMin: money,
    priceMax: money,
    vegetarian: z.boolean(),
    halal: z.boolean(),
    // room
    roomType: z.enum(["private", "shared", "pg", "studio"]),
    monthlyRent: money,
    securityDeposit: money,
    currencyCode: z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
    availableRooms: z.number().int().min(0).max(1000),
    totalResidents: z.number().int().min(0).max(10000).nullable(),
    facilities: tags,
    availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    // currency exchange
    currencies: z.array(z.string().regex(/^[A-Z]{3}$/)).max(40),
    rates: z
      .array(z.object({ pair: z.string().regex(/^[A-Z]{3}\/[A-Z]{3}$/), rate: z.number().positive() }))
      .max(40),
    serviceFee: money,
  })
  .superRefine((v, ctx) => {
    if (v.serviceType === "room" && (v.monthlyRent === null || v.monthlyRent <= 0)) {
      ctx.addIssue({ code: "custom", path: ["monthlyRent"], message: "Enter the monthly rent" });
    }
    if (v.priceMin !== null && v.priceMax !== null && v.priceMax < v.priceMin) {
      ctx.addIssue({ code: "custom", path: ["priceMax"], message: "Must be at least the lowest price" });
    }
    if (v.serviceType === "currency_exchange" && v.currencies.length === 0) {
      ctx.addIssue({ code: "custom", path: ["currencies"], message: "Add at least one currency" });
    }
  });

export type ListingInput = z.infer<typeof listingSchema>;
export type ListingErrors = Partial<Record<keyof ListingInput, string>>;

export function validateListing(input: unknown) {
  const parsed = listingSchema.safeParse(input);
  if (parsed.success) return { success: true as const, data: parsed.data };
  const fieldErrors: ListingErrors = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0]) as keyof ListingInput;
    fieldErrors[key] ??= issue.message;
  }
  return { success: false as const, fieldErrors };
}

export type ListingSaveResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors: ListingErrors };

export const EMPTY_LISTING: ListingInput = {
  serviceType: "room",
  serviceName: "",
  ownerName: "",
  email: "",
  mobileNumber: "",
  address: "",
  city: "",
  houseNumber: "",
  countryId: "",
  latitude: Number.NaN,
  longitude: Number.NaN,
  communities: [],
  photos: [],
  description: "",
  openingTime: null,
  closingTime: null,
  entryFee: null,
  daysOpen: [],
  cuisineCountry: "",
  foodCategories: [],
  menu: [],
  priceMin: null,
  priceMax: null,
  vegetarian: false,
  halal: false,
  roomType: "private",
  monthlyRent: null,
  securityDeposit: null,
  currencyCode: "EUR",
  availableRooms: 1,
  totalResidents: null,
  facilities: [],
  availableFrom: null,
  currencies: [],
  rates: [],
  serviceFee: null,
};
