export const clamp = (n: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, n));

export const fmtINR = (n: number): string =>
  "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

export const fmtCompact = (n: number): string => {
  const v = Number(n) || 0;
  if (v >= 10_000_000) return "₹" + (v / 10_000_000).toFixed(v % 10_000_000 === 0 ? 0 : 2) + " Cr";
  if (v >= 100_000) return "₹" + (v / 100_000).toFixed(v % 100_000 === 0 ? 0 : 1) + "L";
  return fmtINR(v);
};

export const fmtCover = (l: number): string => (l >= 100 ? "₹1 Cr" : `₹${l}L`);

export const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  city: "City",
  age: "Age",
  adults: "Adults",
  kids: "Kids",
  parents: "Parents",
  parentAge: "Parent Age",
  coverL: "Sum Insured",
  priority: "Priority",
  lang: "Language",
  peds: "Conditions (PED)",
  riders: "Riders"
};
