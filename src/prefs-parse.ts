// Telefonda saklanan Ürün Bul tercihlerinin doğrulanması (saf işlev; testlerde de kullanılır).
export type FindPrefs = { country: string | null; budget: string | null };
const BUDGETS = ["low", "mid", "high", "any"];

/** Geçerli tercihleri döndürür; bozuk ya da bilinmeyen değerler yok sayılır. */
export function parsePrefs(raw: string | null, countries: readonly string[]): FindPrefs {
  try {
    const v = JSON.parse(raw ?? "{}") as Record<string, unknown>;
    const country = typeof v.country === "string" && countries.includes(v.country) ? v.country : null;
    const budget = typeof v.budget === "string" && BUDGETS.includes(v.budget) ? v.budget : null;
    return { country, budget };
  } catch { return { country: null, budget: null }; }
}

