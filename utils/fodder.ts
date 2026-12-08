import type { FodderListing } from "@/services/fodder-service";
import { toNumber } from "@/services/fodder-service";

// Used when the commodities API has no items with type "fodder" yet.
export const FALLBACK_FODDER_CROPS = [
  "Sugarcane",
  "Maize",
  "Jowar",
  "Bajra",
  "Napier Grass",
  "Lucerne",
  "Berseem",
];

// Straight-line distance in km (used only for an approximate transport estimate).
export const distanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export interface FodderEstimate {
  base: number;
  harvesting: number;
  transport: number;
  distance: number | null;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// Price, and harvesting cost, are per tonne or per acre (listing.price_basis).
// Transport is charge per km x straight-line distance, so it is only an estimate.
export const estimateFodderOrder = (
  listing: FodderListing,
  quantity: number,
  harvestingRequired: boolean,
  transportationRequired: boolean,
  destination: { latitude: number; longitude: number } | null
): FodderEstimate => {
  const qty = isNaN(quantity) ? 0 : quantity;
  const base = toNumber(listing.price) * qty;
  const harvesting =
    harvestingRequired && listing.harvesting_included
      ? toNumber(listing.harvesting_cost) * qty
      : 0;

  let distance: number | null = null;
  let transport = 0;
  const lat = toNumber(listing.latitude);
  const lng = toNumber(listing.longitude);
  if (destination && lat && lng) {
    distance = round2(distanceKm(lat, lng, destination.latitude, destination.longitude));
  }
  if (transportationRequired && listing.transportation_needed && distance !== null) {
    transport = toNumber(listing.transportation_charge_per_km) * distance;
  }

  return {
    base: round2(base),
    harvesting: round2(harvesting),
    transport: round2(transport),
    distance,
    total: round2(base + harvesting + transport),
  };
};

export const formatRupees = (n: number): string =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

// Max quantity a buyer can request for a listing, or 0 if unknown.
export const maxQuantity = (listing: FodderListing): number =>
  listing.price_basis === "acre"
    ? toNumber(listing.sugarcane_area_acres)
    : toNumber(listing.expected_tonnes);
