import { timeBetween, visaSchema } from "@/lib/visa";
import { describe, expect, it } from "vitest";
import { isOpenAt, opensTonight } from "@/lib/geo";
import { validateProfile } from "@/lib/profile-schema";
import { convertAmount } from "@/lib/currency";
import { LESSON_PLAN, nextLessonDay } from "@/lib/curriculum";
import { EMPTY_LISTING, validateListing } from "@/lib/listing-schema";
import { reviewSchema } from "@/lib/admin-schema";

const valid = {
  fullName: "Asha Rao",
  mobileNumber: "+491701234567",
  homeCountryId: "11111111-1111-4111-8111-111111111111",
  destinationCountryId: "22222222-2222-4222-8222-222222222222",
  currentCity: "Berlin",
  userType: "student",
  organization: "TU Berlin",
  languages: ["English"],
  preferredLanguage: "English",
  orgLat: null,
  orgLng: null,
};

describe("profile rules", () => {
  it("accepts a complete profile", () => {
    expect(validateProfile(valid).success).toBe(true);
  });

  it("requires the mobile number in international format", () => {
    const result = validateProfile({ ...valid, mobileNumber: "01701234567" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors.mobileNumber).toContain("international");
  });

  it("requires home and destination country to differ", () => {
    const result = validateProfile({ ...valid, destinationCountryId: valid.homeCountryId });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.fieldErrors.destinationCountryId).toBe(
        "Home and destination country should be different",
      );
  });

  it("requires at least one language", () => {
    const result = validateProfile({ ...valid, languages: [] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors.languages).toBe("Add at least one language");
  });
});

describe("opening hours", () => {
  // 2026-12-19 is a Saturday.
  it("treats a venue that closes after midnight as open in the small hours", () => {
    expect(isOpenAt("22:00", "04:00", new Date(2026, 11, 20, 1, 30), ["Sat"])).toBe(true);
    expect(isOpenAt("22:00", "04:00", new Date(2026, 11, 20, 5, 0), ["Sat"])).toBe(false);
    expect(isOpenAt("22:00", "04:00", new Date(2026, 11, 19, 1, 30), ["Sat"])).toBe(false);
  });

  it("is closed outside same-day hours", () => {
    expect(isOpenAt("11:00", "22:00", new Date(2026, 11, 19, 12, 0))).toBe(true);
    expect(isOpenAt("11:00", "22:00", new Date(2026, 11, 19, 23, 0))).toBe(false);
  });

  it("shows a club as open tonight only on its listed days", () => {
    expect(opensTonight(["Fri", "Sat"], new Date(2026, 11, 19, 10, 0))).toBe(true);
    expect(opensTonight(["Fri"], new Date(2026, 11, 19, 10, 0))).toBe(false);
  });
});


const validRoom = {
  ...EMPTY_LISTING,
  serviceType: "room",
  serviceName: "Campus Quarter",
  address: "Teststr. 1",
  city: "Berlin",
  countryId: "11111111-1111-4111-8111-111111111111",
  latitude: 52.52,
  longitude: 13.4,
  monthlyRent: 420,
};

describe("listing rules", () => {
  it("accepts a complete room listing", () => {
    expect(validateListing(validRoom).success).toBe(true);
  });

  it("requires a monthly rent for rooms", () => {
    const result = validateListing({ ...validRoom, monthlyRent: null });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors.monthlyRent).toBe("Enter the monthly rent");
  });

  it("requires a location", () => {
    expect(validateListing({ ...validRoom, latitude: Number.NaN }).success).toBe(false);
  });

  it("requires at least one currency for an exchange point", () => {
    const result = validateListing({ ...validRoom, serviceType: "currency_exchange" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors.currencies).toBe("Add at least one currency");
  });
});

describe("listing review", () => {
  const listingId = "11111111-1111-4111-8111-111111111111";
  it("lets an administrator approve without a note", () => {
    expect(reviewSchema.safeParse({ listingId, decision: "approved", remarks: "" }).success).toBe(true);
  });
  it("needs a reason to reject or suspend", () => {
    expect(reviewSchema.safeParse({ listingId, decision: "rejected", remarks: "" }).success).toBe(false);
    expect(reviewSchema.safeParse({ listingId, decision: "suspended", remarks: "Closed" }).success).toBe(true);
  });
});

describe("currency conversion", () => {
  it("multiplies by the rate and rounds to two decimals", () => {
    expect(convertAmount(10000, 0.009852)).toBe(98.52);
    expect(convertAmount(1, 101.5)).toBe(101.5);
  });
});

describe("30-day learning plan", () => {
  it("has one lesson for each of 30 days", () => {
    expect(LESSON_PLAN.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });
  it("continues with the first day not yet completed", () => {
    expect(nextLessonDay([])).toBe(1);
    expect(nextLessonDay([1, 2, 3])).toBe(4);
    expect(nextLessonDay([1, 3])).toBe(2);
  });
});

describe("visa tracker", () => {
  it("counts the time left in years, months and days", () => {
    expect(timeBetween("2026-01-15", "2028-03-20")).toEqual({ years: 2, months: 2, days: 5, past: false });
    expect(timeBetween("2026-01-31", "2026-03-01")).toEqual({ years: 0, months: 1, days: 1, past: false });
    expect(timeBetween("2026-12-23", "2026-12-23")).toEqual({ years: 0, months: 0, days: 0, past: false });
  });
  it("marks a date that has already passed", () => {
    expect(timeBetween("2026-03-10", "2026-01-05")).toEqual({ years: 0, months: 2, days: 5, past: true });
  });
  it("accepts student and working visas only, with renewal on or before expiry", () => {
    expect(visaSchema.safeParse({ visaType: "student", expiryDate: "2027-09-30", renewBy: "2027-06-30" }).success).toBe(true);
    expect(visaSchema.safeParse({ visaType: "work", expiryDate: "2027-09-30", renewBy: null }).success).toBe(true);
    expect(visaSchema.safeParse({ visaType: "tourist", expiryDate: "2027-09-30", renewBy: null }).success).toBe(false);
    expect(visaSchema.safeParse({ visaType: "work", expiryDate: "2027-09-30", renewBy: "2027-10-01" }).success).toBe(false);
  });
});
