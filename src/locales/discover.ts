import type { DiscoverText } from "../discover-text";
import { de } from "./discover-de.ts";
import { es } from "./discover-es.ts";
import { fr } from "./discover-fr.ts";
import { it } from "./discover-it.ts";
import { pt } from "./discover-pt.ts";

// Ürün Bul (Find products) translations. Missing keys fall back to English.
export const DISCOVER_EXTRA: Partial<Record<"es" | "de" | "fr" | "pt" | "it", Partial<DiscoverText>>> = { es, de, fr, pt, it };
