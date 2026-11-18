import type { JourneyTables } from "../journey-text";
import { de } from "./journey-de.ts";
import { es } from "./journey-es.ts";
import { fr } from "./journey-fr.ts";
import { it } from "./journey-it.ts";
import { pt } from "./journey-pt.ts";

// Translations of the journey screens (Today, My list, product actions, My store). Any table left out falls back to English.
export const JOURNEY_EXTRA: Partial<Record<"es" | "de" | "fr" | "pt" | "it", Partial<JourneyTables>>> = { es, de, fr, pt, it };
