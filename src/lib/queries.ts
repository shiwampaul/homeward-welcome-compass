import { getVisa } from "./visa.functions";
import { getRates } from "./tools.functions";
import { getLearnOverview } from "./learn.functions";
import { getCountryInfo } from "./country.functions";
import { getMyListing, getMyListings } from "./provider.functions";
import { getAllCountryInfo, getIsAdmin, getListingsForReview, getReports } from "./admin.functions";
import type { VerificationStatus } from "./types";
import { queryOptions } from "@tanstack/react-query";
import type { ServiceType } from "./types";
import {
  getCountries,
  getListing,
  getListings,
  getProfile,
  getSavedListingIds,
  getSavedListings,
} from "./homeward.functions";

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getProfile(),
  staleTime: 30_000,
});

export const countriesQuery = queryOptions({
  queryKey: ["countries"],
  queryFn: () => getCountries(),
  staleTime: 5 * 60_000,
});

export const listingsQuery = (type?: ServiceType) =>
  queryOptions({
    queryKey: ["listings", type ?? "all"],
    queryFn: () => getListings({ data: type ? { type } : {} }),
    staleTime: 30_000,
  });

export const listingQuery = (id: string) =>
  queryOptions({
    queryKey: ["listing", id],
    queryFn: () => getListing({ data: { id } }),
    staleTime: 30_000,
  });

export const savedIdsQuery = queryOptions({
  queryKey: ["saved", "ids"],
  queryFn: () => getSavedListingIds(),
});

export const savedListingsQuery = queryOptions({
  queryKey: ["saved", "listings"],
  queryFn: () => getSavedListings(),
});


export const ratesQuery = (base: string) =>
  queryOptions({
    queryKey: ["rates", base],
    queryFn: () => getRates({ data: { base } }),
    staleTime: 60 * 60_000,
  });

export const learnOverviewQuery = queryOptions({
  queryKey: ["learn", "overview"],
  queryFn: () => getLearnOverview(),
});

export const countryInfoQuery = queryOptions({
  queryKey: ["country-info"],
  queryFn: () => getCountryInfo(),
  staleTime: 60_000,
});

export const myListingsQuery = queryOptions({
  queryKey: ["my-listings"],
  queryFn: () => getMyListings(),
});

export const myListingQuery = (id: string) =>
  queryOptions({
    queryKey: ["my-listings", id],
    queryFn: () => getMyListing({ data: { id } }),
  });

export const isAdminQuery = queryOptions({
  queryKey: ["is-admin"],
  queryFn: () => getIsAdmin(),
  staleTime: 60_000,
});

export const reviewListingsQuery = (status: VerificationStatus) =>
  queryOptions({
    queryKey: ["admin", "listings", status],
    queryFn: () => getListingsForReview({ data: { status } }),
  });

export const reportsQuery = queryOptions({
  queryKey: ["admin", "reports"],
  queryFn: () => getReports(),
});

export const allCountryInfoQuery = queryOptions({
  queryKey: ["admin", "country-info"],
  queryFn: () => getAllCountryInfo(),
});

export const visaQuery = queryOptions({
  queryKey: ["visa"],
  queryFn: () => getVisa(),
});
