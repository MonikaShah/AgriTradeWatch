import axios from "axios";
import { getStoredToken } from "./api-pro";

// Fodder marketplace API.
// Listings come from the website's existing fodder_listings_api view
// (path "fodder-listings/" in the api urls.py, served under /api/).
const FODDER_LISTINGS_URL = "https://mandigo.in/api/fodder-listings/";
// Create listing / order / locations: syncapp/fodder_api.py (backend patch).
const FODDER_BASE_URL = "https://mandigo.in/api/fodder";

export type PriceBasis = "tonne" | "acre";
export type AvailableAt = "farm" | "home";

export interface FodderListing {
  id: number;
  seller_id: number | string;
  seller_name?: string;
  is_own?: boolean; // true when the logged-in user is the seller
  crop_name: string;
  variety: string;
  available_at: AvailableAt;
  state: string;
  district: string;
  tehsil: string;
  village: string;
  latitude: number | string | null;
  longitude: number | string | null;
  sugarcane_area_acres: number | string | null;
  expected_tonnes: number | string | null;
  plantation_month: number | null;
  plantation_year: number | null;
  expected_harvest_date: string | null;
  price_basis: PriceBasis;
  price: number | string;
  harvesting_included: boolean;
  harvesting_cost: number | string | null;
  transportation_needed: boolean;
  transportation_charge_per_km: number | string | null;
  description: string;
  is_active: boolean;
  created_at?: string;
}

export type NewFodderListing = Omit<
  FodderListing,
  "id" | "seller_id" | "seller_name" | "is_own" | "is_active" | "created_at"
>;

export interface FodderOrderPayload {
  listing: number;
  destination_state: string;
  destination_district: string;
  destination_tehsil: string;
  destination_village: string;
  destination_latitude: number | null;
  destination_longitude: number | null;
  requested_tonnes: number | null;
  requested_acres: number | null;
  harvesting_required: boolean;
  transportation_required: boolean;
  buyer_message: string;
  buyer_phone: string;
}

export interface FodderResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const authConfig = async () => {
  const token = await getStoredToken();
  if (!token) throw new Error("Authentication token not found.");
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    timeout: 30000,
  };
};

const errorMessage = (error: any, fallback: string): string => {
  const data = error?.response?.data;
  if (data) {
    if (typeof data === "string") return fallback;
    if (data.detail) return String(data.detail);
    if (data.message) return String(data.message);
    if (data.error) return String(data.error);
    // DRF field errors: { field: ["msg"] }
    const first = Object.entries(data)[0];
    if (first) {
      const [field, msgs] = first;
      return `${field}: ${Array.isArray(msgs) ? msgs.join(" ") : String(msgs)}`;
    }
  }
  return error?.message || fallback;
};

export const toNumber = (v: unknown): number => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return isNaN(n) ? 0 : n;
};

export const fodderService = {
  // Website API response: { status, count, results: [...] }
  async getListings(): Promise<FodderResult<FodderListing[]>> {
    try {
      const token = await getStoredToken();
      const res = await axios.get(FODDER_LISTINGS_URL, {
        headers: token ? { Authorization: `Bearer ${token}`, Accept: "application/json" } : { Accept: "application/json" },
        timeout: 30000,
      });
      if (res.data?.status && res.data.status !== "success") {
        throw new Error(res.data.message || "Failed to load fodder listings");
      }
      const raw: any[] = Array.isArray(res.data) ? res.data : res.data?.results ?? [];
      // Fields the website API may not return get safe defaults.
      const data: FodderListing[] = raw.map((l) => ({
        seller_name: "",
        sugarcane_area_acres: null,
        plantation_month: null,
        plantation_year: null,
        transportation_needed: false,
        transportation_charge_per_km: null,
        is_active: true,
        description: "",
        variety: "",
        ...l,
      }));
      return { success: true, data };
    } catch (error: any) {
      return { success: false, error: errorMessage(error, "Failed to load fodder listings") };
    }
  },

  async createListing(listing: NewFodderListing): Promise<FodderResult<FodderListing>> {
    try {
      const res = await axios.post(`${FODDER_BASE_URL}/listings/add/`, listing, await authConfig());
      return { success: true, data: res.data };
    } catch (error: any) {
      return { success: false, error: errorMessage(error, "Failed to add fodder listing") };
    }
  },

  async placeOrder(order: FodderOrderPayload): Promise<FodderResult<{ id: number; email_sent?: boolean }>> {
    try {
      const res = await axios.post(`${FODDER_BASE_URL}/orders/`, order, await authConfig());
      return { success: true, data: res.data };
    } catch (error: any) {
      return { success: false, error: errorMessage(error, "Failed to place order") };
    }
  },

  // Maharashtra district / tehsil / village lists (MahaVillage table).
  async getLocations(district?: string, tehsil?: string): Promise<string[]> {
    try {
      const params: Record<string, string> = {};
      if (district) params.district = district;
      if (tehsil) params.tehsil = tehsil;
      const res = await axios.get(`${FODDER_BASE_URL}/locations/`, { ...(await authConfig()), params });
      return Array.isArray(res.data) ? res.data.map(String) : [];
    } catch {
      return [];
    }
  },
};

export default fodderService;
