// services/assistant-service.ts
// Price answers for the assistant.
//  1. APMC price: today's mandi rate from Agmarknet, through the MandiGo
//     server (GET /api/assistant/apmc-price/). The server keeps the
//     data.gov.in key, so it never ships inside the app.
//  2. MandiGo price: the average of the prices MandiGo users reported
//     near that market (or near the user) in the last few days.
// Either one may be missing; the assistant shows what it has.
import { api } from "@/services/api-pro";
import { farmersService, consumersService } from "@/services";
import { ApmcMarket, distanceKm, NEAR_MARKET_KM } from "@/constants/apmcMarkets";

export interface ApmcPriceRow {
  market: string;
  variety: string;
  arrivalDate: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface ApmcPrice {
  market: string;
  commodity: string;
  arrivalDate: string;
  /** Rupees per quintal (Agmarknet unit). */
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  rows: ApmcPriceRow[];
}

export interface CommunityPrice {
  /** Average selling price reported by farmers, per unit. */
  sellingAvg: number | null;
  sellingCount: number;
  /** Average buying price reported by buyers, per unit. */
  buyingAvg: number | null;
  buyingCount: number;
  unit: string;
  latestDate: string | null;
  days: number;
  km: number;
}

const COMMUNITY_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Latest APMC price for a commodity at a market, or null when the server
 * has none (or the endpoint is not installed yet).
 */
export const getApmcPrice = async (
  commodity: string,
  market: ApmcMarket
): Promise<ApmcPrice | null> => {
  const query =
    `commodity=${encodeURIComponent(commodity)}` +
    `&markets=${encodeURIComponent(market.agmarknet.join("|"))}`;
  try {
    const response = await api.get<any>(`/assistant/apmc-price/?${query}`, { timeout: 15000 } as any);
    const data = response?.data;
    if (!data || data.status !== "ok") return null;
    return {
      market: String(data.market || market.name),
      commodity: String(data.commodity || commodity),
      arrivalDate: String(data.arrival_date || ""),
      minPrice: num(data.min_price),
      maxPrice: num(data.max_price),
      modalPrice: num(data.modal_price),
      rows: Array.isArray(data.rows)
        ? data.rows.map((r: any) => ({
            market: String(r.market || ""),
            variety: String(r.variety || ""),
            arrivalDate: String(r.arrival_date || ""),
            minPrice: num(r.min_price),
            maxPrice: num(r.max_price),
            modalPrice: num(r.modal_price),
          }))
        : [],
    };
  } catch {
    return null;
  }
};

interface Report {
  commodity?: string;
  name?: string;
  pricePerUnit?: number;
  unit?: string;
  date?: string;
  latitude?: number;
  longitude?: number;
}

const average = (values: number[]) =>
  values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : null;

/**
 * Average MandiGo price reports for a commodity within `km` of a point,
 * from the last COMMUNITY_DAYS days. Uses the unit most reports use.
 */
export const getCommunityPrice = async (
  commodity: string,
  lat: number,
  lng: number,
  km = NEAR_MARKET_KM
): Promise<CommunityPrice | null> => {
  const [farmers, consumers] = await Promise.all([
    farmersService.getAllFarmers().catch(() => []),
    consumersService.getAllConsumers().catch(() => []),
  ]);

  const since = Date.now() - COMMUNITY_DAYS * DAY_MS;
  const wanted = commodity.trim().toLowerCase();
  const pick = (list: Report[]) =>
    (Array.isArray(list) ? list : []).filter((r) => {
      const name = String(r.commodity || r.name || "").trim().toLowerCase();
      if (name !== wanted) return false;
      if (!(num(r.pricePerUnit) > 0)) return false;
      const time = r.date ? new Date(r.date).getTime() : NaN;
      if (!Number.isFinite(time) || time < since) return false;
      const rLat = num(r.latitude);
      const rLng = num(r.longitude);
      if (!rLat && !rLng) return false;
      return distanceKm(lat, lng, rLat, rLng) <= km;
    });

  const sold = pick(farmers as Report[]);
  const bought = pick(consumers as Report[]);
  if (sold.length + bought.length === 0) return null;

  // Use the most common unit so we never average per-kg with per-dozen.
  const unitCount = new Map<string, number>();
  [...sold, ...bought].forEach((r) => {
    const u = r.unit || "Kg";
    unitCount.set(u, (unitCount.get(u) || 0) + 1);
  });
  const unit = [...unitCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "Kg";
  const sameUnit = (r: Report) => (r.unit || "Kg") === unit;

  const sellPrices = sold.filter(sameUnit).map((r) => num(r.pricePerUnit));
  const buyPrices = bought.filter(sameUnit).map((r) => num(r.pricePerUnit));
  const dates = [...sold, ...bought]
    .filter(sameUnit)
    .map((r) => String(r.date || ""))
    .filter(Boolean)
    .sort();

  return {
    sellingAvg: average(sellPrices),
    sellingCount: sellPrices.length,
    buyingAvg: average(buyPrices),
    buyingCount: buyPrices.length,
    unit,
    latestDate: dates[dates.length - 1] ?? null,
    days: COMMUNITY_DAYS,
    km,
  };
};
