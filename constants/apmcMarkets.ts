// constants/apmcMarkets.ts
// Main APMC markets the assistant knows by name.
//   id            our own key
//   agmarknet     the market names Agmarknet / data.gov.in use for it
//   aliases       what users may say, in English, Hindi and Marathi
//   lat, lng      rough location of the market yard, used to find MandiGo
//                 price reports made near it (within NEAR_MARKET_KM)
// Add a market by adding one entry here.

export interface ApmcMarket {
  id: string;
  name: string;
  agmarknet: string[];
  aliases: string[];
  lat: number;
  lng: number;
}

export const NEAR_MARKET_KM = 25;

export const APMC_MARKETS: ApmcMarket[] = [
  {
    id: "vashi",
    name: "Vashi APMC (Navi Mumbai)",
    agmarknet: ["Vashi New Mumbai", "Mumbai", "Navi Mumbai", "Vashi"],
    aliases: ["vashi", "navi mumbai", "new mumbai", "mumbai", "वाशी", "नवी मुंबई", "नई मुंबई", "मुंबई", "मुम्बई"],
    lat: 19.079,
    lng: 73.009,
  },
  {
    id: "pune",
    name: "Pune APMC (Gultekdi Market Yard)",
    agmarknet: ["Pune", "Pune(Moshi)", "Pune(Manjri)"],
    aliases: ["pune", "gultekdi", "market yard", "पुणे", "पूना", "गुलटेकडी", "मार्केट यार्ड"],
    lat: 18.488,
    lng: 73.864,
  },
  {
    id: "lasalgaon",
    name: "Lasalgaon APMC",
    agmarknet: ["Lasalgaon", "Lasalgaon(Niphad)", "Lasalgaon(Vinchur)"],
    aliases: ["lasalgaon", "lasalgao", "लासलगाव", "लासलगांव"],
    lat: 20.149,
    lng: 74.237,
  },
  {
    id: "pimpalgaon",
    name: "Pimpalgaon Baswant APMC",
    agmarknet: ["Pimpalgaon", "Pimpalgaon Baswant(Saykheda)"],
    aliases: ["pimpalgaon", "pimpalgaon baswant", "पिंपळगाव", "पिंपलगांव", "पिंपळगाव बसवंत"],
    lat: 20.166,
    lng: 73.989,
  },
  {
    id: "nashik",
    name: "Nashik APMC",
    agmarknet: ["Nasik", "Nashik"],
    aliases: ["nashik", "nasik", "नाशिक", "नासिक"],
    lat: 20.017,
    lng: 73.787,
  },
  {
    id: "ahmednagar",
    name: "Ahmednagar APMC",
    agmarknet: ["Ahmednagar", "Ahmednagar(Ghodegaon)"],
    aliases: ["ahmednagar", "ahilyanagar", "nagar", "अहमदनगर", "अहिल्यानगर", "नगर"],
    lat: 19.095,
    lng: 74.748,
  },
  {
    id: "solapur",
    name: "Solapur APMC",
    agmarknet: ["Solapur"],
    aliases: ["solapur", "sholapur", "सोलापूर", "सोलापुर"],
    lat: 17.676,
    lng: 75.906,
  },
  {
    id: "kolhapur",
    name: "Kolhapur APMC (Shahu Market Yard)",
    agmarknet: ["Kolhapur"],
    aliases: ["kolhapur", "कोल्हापूर", "कोल्हापुर"],
    lat: 16.705,
    lng: 74.24,
  },
  {
    id: "sangli",
    name: "Sangli APMC",
    agmarknet: ["Sangli", "Sangli(Phale, Bhajipura Market)"],
    aliases: ["sangli", "सांगली"],
    lat: 16.862,
    lng: 74.57,
  },
  {
    id: "satara",
    name: "Satara APMC",
    agmarknet: ["Satara"],
    aliases: ["satara", "सातारा"],
    lat: 17.68,
    lng: 74.0,
  },
  {
    id: "nagpur",
    name: "Nagpur APMC (Kalamna)",
    agmarknet: ["Nagpur", "Kalamna"],
    aliases: ["nagpur", "kalamna", "नागपूर", "नागपुर", "कळमना", "कलमना"],
    lat: 21.168,
    lng: 79.13,
  },
  {
    id: "aurangabad",
    name: "Chhatrapati Sambhajinagar APMC",
    agmarknet: ["Aurangabad", "Chhatrapati Sambhajinagar"],
    aliases: ["aurangabad", "sambhajinagar", "औरंगाबाद", "संभाजीनगर"],
    lat: 19.9,
    lng: 75.32,
  },
  {
    id: "jalgaon",
    name: "Jalgaon APMC",
    agmarknet: ["Jalgaon"],
    aliases: ["jalgaon", "जळगाव", "जलगांव"],
    lat: 21.01,
    lng: 75.56,
  },
  {
    id: "amravati",
    name: "Amravati APMC",
    agmarknet: ["Amarawati", "Amravati"],
    aliases: ["amravati", "amarawati", "अमरावती"],
    lat: 20.93,
    lng: 77.75,
  },
  {
    id: "latur",
    name: "Latur APMC",
    agmarknet: ["Latur"],
    aliases: ["latur", "लातूर", "लातुर"],
    lat: 18.4,
    lng: 76.57,
  },
  {
    id: "kalyan",
    name: "Kalyan APMC",
    agmarknet: ["Kalyan"],
    aliases: ["kalyan", "कल्याण"],
    lat: 19.243,
    lng: 73.13,
  },
];

/** Distance in km between two points. */
export const distanceKm = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/** The known APMC closest to a point. */
export const nearestMarket = (lat: number, lng: number): { market: ApmcMarket; km: number } => {
  let best = { market: APMC_MARKETS[0] as ApmcMarket, km: Infinity };
  APMC_MARKETS.forEach((market) => {
    const km = distanceKm(lat, lng, market.lat, market.lng);
    if (km < best.km) best = { market, km };
  });
  return best;
};
