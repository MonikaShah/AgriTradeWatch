// Shared helpers for price / quantity / amount fields so decimals work on every
// keyboard: Devanagari digits become 0-9, a comma decimal separator becomes ".",
// other characters are dropped, only one "." is kept and the decimal part is
// limited to `maxDecimals` digits (e.g. "25,50" -> "25.50").
export const sanitizeDecimalInput = (text: string, maxDecimals = 2): string => {
  let s = (text ?? "")
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/,/g, ".")
    .replace(/[^0-9.]/g, "");
  const dot = s.indexOf(".");
  if (dot !== -1) {
    s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, "").slice(0, maxDecimals);
  }
  if (s.startsWith(".")) s = "0" + s;
  return s;
};

// Parse a (possibly unsanitised) decimal string and round to 2 decimal places.
export const parseDecimal = (text: string): number => {
  const n = parseFloat(sanitizeDecimalInput(text));
  return isNaN(n) ? NaN : Math.round(n * 100) / 100;
};
