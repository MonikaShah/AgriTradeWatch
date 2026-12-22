// utils/assistantParser.ts
// Understands what the user typed or said to the assistant, in English,
// Hindi or Marathi, and turns it into an action:
//   "what is onion price today in vashi apmc"  -> price   { commodity: Onion, market: vashi }
//   "open map" / "नकाशा उघडा"                    -> navigate { screen: map }
//   "add onion price rs 20 for me"             -> addPrice { commodity: Onion, price: 20 }
//   "sell 50 kg tomato at 30 on thela"         -> sell     { commodity: Tomato, quantity: 50, price: 30 }
// Works without internet and without any AI service: it looks for known
// words. Add words to the lists below to teach it more.
import { commodityAliases, matchSpokenOption } from "@/utils/speechMatch";
import { APMC_MARKETS, ApmcMarket } from "@/constants/apmcMarkets";
import { COMMODITIES } from "@/constants/appConstants";
import type { LanguageCode } from "@/locales";

export type AssistantScreen =
  | "home"
  | "map"
  | "stats"
  | "crops"
  | "profile"
  | "damage"
  | "thela"
  | "addProduce"
  | "fodder"
  | "addFodder"
  | "fodderCart";

export type AssistantIntent =
  | { type: "price"; commodity: string | null; market: ApmcMarket | null }
  | { type: "navigate"; screen: AssistantScreen; commodity?: string | null }
  | {
      type: "addPrice";
      commodity: string | null;
      price: string;
      quantity: string;
      unit: string | null;
      role: "buyer" | "seller" | null;
    }
  | {
      type: "sell";
      commodity: string | null;
      price: string;
      quantity: string;
      unit: string | null;
      variety: string;
    }
  | { type: "language"; language: LanguageCode }
  | { type: "greeting" }
  | { type: "help" }
  | { type: "unknown" };

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

export const normaliseText = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)))
    .replace(/(\d),(?=\d{2,3}\b)/g, "$1") // 1,000 and 1,00,000
    .replace(/₹/g, " ₹ ")
    .replace(/(\d)([a-z\u0900-\u097f])/g, "$1 $2") // 20rs -> 20 rs, 50kg -> 50 kg
    .replace(/([a-z\u0900-\u097f])(\d)/g, "$1 $2") // rs20 -> rs 20
    .replace(/[,!?।"'()/\-:;]/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

/**
 * True if any word is in the text. English words must be whole words;
 * Hindi/Marathi words may carry endings (उघडा, उघडून, उघड).
 */
const has = (text: string, words: string[]) =>
  words.some((w) =>
    /^[a-z0-9 ₹]+$/.test(w) ? text.includes(` ${w} `) : text.includes(w)
  );

// ---------- word lists ----------
const PRICE_WORDS = [
  "price", "prices", "rate", "rates", "bhav", "bhaav", "dar", "kimat", "keemat", "cost",
  "how much", "market rate", "mandi rate",
  "भाव", "दाम", "कीमत", "क़ीमत", "रेट", "कितना", "कितने", "दर", "किंमत", "किती", "बाजारभाव",
];

const ADD_WORDS = [
  "add", "report", "submit", "enter", "record", "save", "put", "update", "log",
  "i sold", "i bought", "sold", "bought",
  "जोड़", "जोड", "डाल", "दर्ज", "ऐड", "एड", "बेचा", "बेची", "खरीदा", "खरीदी",
  "टाक", "नोंद", "ॲड", "अ‍ॅड", "अॅड", "विकल", "विकत घेत", "खरेदी केल",
];

const SELL_WORDS = [
  "sell", "selling", "listing", "list my", "put on sale", "thela", "thelaa",
  "बेचना", "बेचनी", "बेचने", "बिक्री", "ठेला", "ठेले", "ठेल्या", "विकायच", "विकायला", "विक्री",
];

const NAV_VERBS = [
  "open", "go", "go to", "show", "take me", "start", "launch", "display", "see",
  "खोल", "दिखा", "दिखाओ", "चलो", "जाओ", "ले चलो", "उघड", "दाखव", "चला",
];

const SCREEN_WORDS: { screen: AssistantScreen; words: string[] }[] = [
  { screen: "fodderCart", words: ["fodder cart", "my cart", "cart", "चारा कार्ट", "कार्ट"] },
  { screen: "addFodder", words: ["add fodder", "sell fodder", "चारा जोड", "चारा बेच", "चारा विक", "चारा टाक"] },
  { screen: "fodder", words: ["fodder", "chara", "चारा", "वैरण"] },
  { screen: "addProduce", words: ["add produce", "new produce", "उत्पाद जोड", "उत्पादन जोड", "माल जोड", "माल टाक"] },
  { screen: "thela", words: ["digital thela", "thela", "thelaa", "डिजिटल ठेला", "ठेला", "ठेले", "ठेल्या", "हातगाडी"] },
  { screen: "damage", words: ["damage", "crop loss", "loss", "नुकसान", "क्षति", "बर्बाद", "नुकसानी"] },
  { screen: "map", words: ["map", "maps", "price map", "nearby markets", "नक्शा", "नक्शे", "मैप", "मॅप", "नकाशा", "नकाश"] },
  { screen: "stats", words: ["stats", "statistics", "chart", "charts", "graph", "trend", "trends", "analytics", "आंकड़े", "आँकड़े", "सांख्यिकी", "ग्राफ", "चार्ट", "आलेख", "आकडेवारी"] },
  { screen: "profile", words: ["profile", "my account", "account", "प्रोफाइल", "प्रोफ़ाइल", "खाता", "प्रोफाईल"] },
  { screen: "crops", words: ["add crop data", "crop data", "crops tab", "add crop", "फसल डेटा", "फसल जोड", "पीक माहिती", "पीक जोड"] },
  { screen: "home", words: ["home", "home page", "main page", "होम", "मुख्य पृष्ठ", "मुख्यपृष्ठ"] },
];

const LANGUAGE_WORDS: { language: LanguageCode; words: string[] }[] = [
  { language: "hi", words: ["hindi", "हिंदी", "हिन्दी"] },
  { language: "mr", words: ["marathi", "मराठी"] },
  { language: "en", words: ["english", "इंग्लिश", "अंग्रेजी", "अंग्रेज़ी", "इंग्रजी"] },
];
const LANGUAGE_CUES = ["language", "bhasha", "भाषा", "change", "switch", "बदल", "में बात", "मध्ये"];

const GREETING_WORDS = ["hi", "hello", "hey", "namaste", "namaskar", "good morning", "नमस्ते", "नमस्कार", "राम राम", "हैलो", "हॅलो"];
const HELP_WORDS = ["help", "what can you do", "how to use", "madad", "मदद", "सहायता", "मदत", "काय करू शकत", "क्या कर सकते"];

const SELLER_WORDS = ["sold", "selling price", "i sell", "बेचा", "बेची", "बिक्री", "विकल", "विक्री"];
const BUYER_WORDS = ["bought", "buying price", "purchased", "i buy", "खरीदा", "खरीदी", "विकत घेत", "खरेदी"];

// ---------- numbers ----------
const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, "twenty five": 25, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  बारह: 12, पंद्रह: 15, बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, साठ: 60,
  सत्तर: 70, अस्सी: 80, नब्बे: 90, सौ: 100, हजार: 1000, हज़ार: 1000,
  दोन: 2, पाच: 5, सहा: 6, नऊ: 9, बारा: 12, पंधरा: 15, वीस: 20, पंचवीस: 25,
  चाळीस: 40, पन्नास: 50, ऐंशी: 80, नव्वद: 90, शंभर: 100,
};

/** Turns number words into digits: "twenty five rupees" -> "25 rupees", "दो सौ" -> "200". */
const wordsToDigits = (text: string): string => {
  const tokens = text.trim().split(" ");
  const out: string[] = [];
  let pending: number | null = null;
  const flush = () => {
    if (pending !== null) out.push(String(pending));
    pending = null;
  };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] || "";
    const pair = `${token} ${tokens[i + 1] || ""}`.trim();
    let value = NUMBER_WORDS[pair];
    let step = 1;
    if (value === undefined) value = NUMBER_WORDS[token];
    else step = 2;
    if (value === undefined && /^\d+(\.\d+)?$/.test(token)) value = parseFloat(token);
    if (value === undefined) {
      flush();
      out.push(token);
      continue;
    }
    if ((value === 100 || value === 1000) && pending !== null) pending *= value;
    else if (pending !== null && pending >= 100 && value < pending) pending += value;
    else {
      flush();
      pending = value;
    }
    i += step - 1;
  }
  flush();
  return ` ${out.join(" ")} `;
};

const CURRENCY = ["₹", "rs", "rupees", "rupee", "rupaye", "rupay", "inr", "रुपये", "रुपए", "रुपया", "रुपय", "रु", "रूपये"];
const PRICE_LEAD = ["at", "for", "price", "rate", "@", "भाव", "दर", "रेट", "में", "ला", "दराने"];

// Units the user may say, mapped to the ids used by the Crops screen.
const UNIT_WORDS: { unit: string; words: string[] }[] = [
  { unit: "Quintal", words: ["quintal", "quintals", "qtl", "क्विंटल", "क्विंटल"] },
  { unit: "Ton", words: ["ton", "tons", "tonne", "tonnes", "टन"] },
  { unit: "Kg", words: ["kg", "kgs", "kilo", "kilos", "kilogram", "kilograms", "किलो", "किलोग्राम", "केजी"] },
  { unit: "dozen", words: ["dozen", "दर्जन", "डझन"] },
  { unit: "bundle", words: ["bundle", "bundles", "गड्डी", "गठ्ठा", "जुडी", "जुडगा"] },
  { unit: "piece", words: ["piece", "pieces", "नग", "पीस"] },
];

const unitOf = (token: string | undefined): string | null => {
  if (!token) return null;
  for (const { unit, words } of UNIT_WORDS) {
    if (words.some((w) => (/^[a-z]+$/.test(w) ? token === w : token.startsWith(w)))) return unit;
  }
  return null;
};

const isCurrency = (token: string | undefined) =>
  !!token && CURRENCY.some((c) => (/^[a-z₹]+$/.test(c) ? token === c : token.startsWith(c)));

/**
 * Finds the price, quantity and unit in a sentence.
 *   "add onion price rs 20 for me"   -> price 20
 *   "50 kg tomato at 30 rupees"      -> quantity 50, unit Kg, price 30
 *   "onion 2400 per quintal"         -> price 2400, unit Quintal
 */
export const extractNumbers = (text: string) => {
  const tokens = wordsToDigits(text).trim().split(" ");
  let price = "";
  let quantity = "";
  let unit: string | null = null;
  const loose: string[] = [];

  tokens.forEach((token, i) => {
    if (!/^\d+(\.\d+)?$/.test(token)) return;
    const prev = tokens[i - 1];
    const next = tokens[i + 1];
    const afterNext = tokens[i + 2];
    if (isCurrency(prev) || isCurrency(next)) {
      if (!price) price = token;
      // "20 rupees per kg" / "20 rs kilo"
      const perUnit = unitOf(afterNext) || (next && unitOf(tokens[i + 3]));
      if (perUnit && !unit && (afterNext === "per" || afterNext === "/" || unitOf(afterNext))) unit = perUnit;
      return;
    }
    const u = unitOf(next);
    if (u) {
      // "2400 per quintal" is a price, "50 kg" is a quantity
      if (prev === "per") return;
      if (!quantity) {
        quantity = token;
        unit = unit || u;
      }
      return;
    }
    if (next === "per" && unitOf(afterNext)) {
      if (!price) price = token;
      unit = unit || unitOf(afterNext);
      return;
    }
    if (PRICE_LEAD.includes(prev || "")) {
      if (!price) price = token;
      return;
    }
    loose.push(token);
  });

  // A lone number is the price ("add onion price 20").
  if (!price && loose.length > 0) price = loose.shift() as string;
  if (!quantity && loose.length > 0) quantity = loose.shift() as string;
  return { price, quantity, unit };
};

// ---------- commodity and market ----------
// Hindi/Marathi crop names change their ending in a sentence:
// कांदा -> कांद्याचा, बटाटा -> बटाट्याचे. So also accept the name without
// its last vowel sign ("कांद"), when that still leaves 3+ letters.
const stem = (name: string) => {
  const cut = name.replace(/[\u093E-\u094C]$/, "");
  return cut !== name && cut.length >= 3 ? [cut] : [];
};

const matchCommodityInSentence = (text: string, options: readonly string[]): string | null =>
  matchSpokenOption(text, options, (option) => {
    const known = COMMODITIES.find((c) => c.toLowerCase() === option.toLowerCase());
    const names = commodityAliases(known || option);
    return [...names, ...names.filter((n) => /[\u0900-\u097F]$/.test(n)).flatMap(stem)];
  });

const findMarket = (text: string): ApmcMarket | null => {
  const id = matchSpokenOption(
    text,
    APMC_MARKETS.map((m) => m.id),
    (id) => {
      const names = APMC_MARKETS.find((m) => m.id === id)?.aliases || [];
      return [...names, ...names.filter((n) => /[\u0900-\u097F]$/.test(n)).flatMap(stem)];
    }
  );
  return APMC_MARKETS.find((m) => m.id === id) || null;
};

/** What the user wants, from one message. `commodities` are the crop names the app knows. */
export const parseAssistantMessage = (
  raw: string,
  commodities: readonly string[]
): AssistantIntent => {
  // "मध्ये" (Marathi "in") would otherwise read as मध (honey).
  const text = normaliseText(raw).replace(/मध्ये/g, " ");
  if (!text.trim()) return { type: "unknown" };

  const commodity = matchCommodityInSentence(text, commodities);
  const market = findMarket(text);
  const wantsPrice = has(text, PRICE_WORDS);
  const wantsAdd = has(text, ADD_WORDS);
  const wantsSell = has(text, SELL_WORDS);
  const navVerb = has(text, NAV_VERBS);
  const screen = SCREEN_WORDS.find((s) => has(text, s.words))?.screen || null;

  // 1. Change language: "switch to hindi", "मराठी में बात करो"
  const language = LANGUAGE_WORDS.find((l) => has(text, l.words))?.language;
  if (language && (has(text, LANGUAGE_CUES) || text.trim().split(" ").length <= 2)) {
    return { type: "language", language };
  }

  // 2. Fodder has its own screens.
  if (screen === "addFodder" || screen === "fodderCart") return { type: "navigate", screen };

  // 3. Sell on Digital Thela: "sell 50 kg tomato at 30", "add tomato to thela"
  if (commodity && (wantsSell || screen === "addProduce" || (wantsAdd && screen === "thela"))) {
    const n = extractNumbers(text);
    return {
      type: "sell",
      commodity,
      price: n.price,
      quantity: n.quantity,
      unit: n.unit,
      variety: "",
    };
  }

  // 4. Add a price report: "add onion price rs 20", "I sold onion at 18 per kg"
  if (wantsAdd && (commodity || /\d/.test(wordsToDigits(text))) && !navVerb) {
    const n = extractNumbers(text);
    if (commodity || n.price) {
      return {
        type: "addPrice",
        commodity,
        price: n.price,
        quantity: n.quantity,
        unit: n.unit,
        role: has(text, SELLER_WORDS) ? "seller" : has(text, BUYER_WORDS) ? "buyer" : null,
      };
    }
  }

  // 5. Open a screen: "open map", "show stats", "नकाशा उघडा"
  if (screen && (navVerb || !commodity || screen === "map" || screen === "stats")) {
    if (!(screen === "crops" && wantsPrice && commodity)) {
      return { type: "navigate", screen, commodity };
    }
  }
  if (wantsAdd && !commodity && !screen) return { type: "navigate", screen: "crops" };
  if (wantsSell && !commodity) return { type: "navigate", screen: "addProduce" };

  // 6. Ask a price: "onion price in vashi", "कांद्याचा भाव", "टमाटर का रेट"
  if (commodity || (wantsPrice && market)) {
    return { type: "price", commodity, market };
  }
  if (wantsPrice) return { type: "price", commodity: null, market };

  if (has(text, HELP_WORDS)) return { type: "help" };
  if (has(text, GREETING_WORDS)) return { type: "greeting" };
  return { type: "unknown" };
};
