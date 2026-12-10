// utils/speechMatch.ts
// Turns what the user said into a value for a form field:
//   spokenNumber("पचास किलो")        -> "50"
//   matchSpokenOption("टमाटर", [...]) -> "Tomato"
import { translations, LanguageCode } from "@/locales";
import { COMMODITIES } from "@/constants/appConstants";

const LANGS: LanguageCode[] = ["en", "hi", "mr"];

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)))
    .replace(/[.,!?।"'()/\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// ---------- numbers ----------
const NUMBER_WORDS: Record<string, string> = {
  // English
  zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  twenty: "20", fifty: "50", hundred: "100", half: "0.5",
  // Hindi
  एक: "1", दो: "2", तीन: "3", चार: "4", पांच: "5", पाँच: "5",
  छह: "6", छः: "6", सात: "7", आठ: "8", नौ: "9", दस: "10",
  बीस: "20", पचास: "50", सौ: "100", आधा: "0.5",
  // Marathi
  दोन: "2", पाच: "5", सहा: "6", नऊ: "9", वीस: "20",
  पन्नास: "50", शंभर: "100", अर्धा: "0.5",
};

/** Returns the first number in the spoken text, or "" if there is none. */
export const spokenNumber = (spoken: string): string => {
  let text = spoken.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
  text = text.replace(/(\d),(?=\d{2,3}\b)/g, "$1"); // 1,000 and 1,00,000
  const digits = text.match(/\d+(?:\.\d+)?/);
  if (digits) return digits[0];
  for (const word of normalise(text).split(" ")) {
    const value = NUMBER_WORDS[word];
    if (value) return value;
  }
  return "";
};

// ---------- picking from a list ----------
const EXTRA_COMMODITY_NAMES: Record<string, string[]> = {
  wheat: ["गेहूं", "गेहूँ", "गहू"],
  sugarcane: ["गन्ना", "ऊस"],
  maize: ["मक्का", "मका", "corn"],
  ghee: ["घी", "तूप"],
  honey: ["शहद", "मध"],
  tomato: ["टोमॅटो", "टोमेटो", "टमाटे"],
  "ladies finger": ["भेंडी", "okra", "bhindi"],
  brinjal: ["वांगे", "बैंगन", "eggplant"],
  "green chilli": ["मिरची", "मिर्ची", "chilli"],
};

const aliasesFromText = (text: string | undefined): string[] =>
  (text || "")
    .split(/[/()]/)
    .map((part) => normalise(part))
    .filter((part) => part.length >= 2);

/** All the names a commodity can be called, in English, Hindi and Marathi. */
export const commodityAliases = (commodity: string): string[] => {
  const english = commodity.trim();
  const key = `crop${english.replace(/[^A-Za-z]/g, "")}`;
  const names = new Set<string>(aliasesFromText(english));
  LANGS.forEach((lang) => {
    const crops = (translations[lang] as any)?.crops || {};
    aliasesFromText(crops[key]).forEach((a) => names.add(a));
  });
  (EXTRA_COMMODITY_NAMES[english.toLowerCase()] || []).forEach((a) => names.add(normalise(a)));
  return Array.from(names);
};

export const UNIT_ALIASES: Record<string, string[]> = {
  // Add Produce units (CROP_UNITS ids)
  Kg: ["kg", "kilo", "kilogram", "kilograms", "किलो", "किलोग्राम", "केजी"],
  "250 gm": ["250", "gram", "grams", "ग्राम", "पाव"],
  bundle: ["bundle", "गड्डी", "गठ्ठा", "जुडी", "जुडगा"],
  piece: ["piece", "pieces", "नग", "पीस"],
  dozen: ["dozen", "दर्जन", "डझन"],
  // Report Damage units (DAMAGE_UNITS ids)
  ACRES: ["acre", "acres", "एकड़", "एकड", "एकर"],
  TONN: ["ton", "tons", "tonne", "टन"],
};

/**
 * Finds the option the user named. `aliasesFor` gives extra names for an
 * option; the option text itself always counts. The longest name heard wins,
 * so "green chilli" beats "chilli" and "kilogram" beats "gram".
 */
export const matchSpokenOption = (
  spoken: string,
  options: readonly string[],
  aliasesFor: (option: string) => string[] = () => []
): string | null => {
  const heard = ` ${normalise(spoken)} `;
  let best: { option: string; length: number } | null = null;
  options.forEach((option) => {
    const names = [normalise(option), ...aliasesFor(option).map(normalise)];
    names.forEach((name) => {
      if (name.length < 2) return;
      const found = /^[a-z0-9 ]+$/.test(name)
        ? heard.includes(` ${name} `) // whole words for English
        : heard.includes(name); // Devanagari words can carry endings
      if (found && (!best || name.length > best.length)) {
        best = { option, length: name.length };
      }
    });
  });
  return best ? (best as { option: string }).option : null;
};

/** Matches a commodity, accepting English, Hindi and Marathi names. */
export const matchCommodity = (spoken: string, options: readonly string[]): string | null =>
  matchSpokenOption(spoken, options, (option) => {
    const known = COMMODITIES.find((c) => c.toLowerCase() === option.toLowerCase());
    return commodityAliases(known || option);
  });
