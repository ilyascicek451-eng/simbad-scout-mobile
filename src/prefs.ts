// Ürün Bul tercihleri: son araştırmanın ülkesi ve bütçesi telefonda saklanır (yalnız iki kod; sunucuya gitmez).
import * as SecureStore from "expo-secure-store";
import { COUNTRY_CODES } from "./discover-text";
import { parsePrefs, type FindPrefs } from "./prefs-parse";

const KEY = "simbad_find_prefs";
export type { FindPrefs };
export async function loadPrefs(): Promise<FindPrefs> {
  try { return parsePrefs(await SecureStore.getItemAsync(KEY), COUNTRY_CODES); } catch { return { country: null, budget: null }; }
}

export async function savePrefs(p: FindPrefs): Promise<void> {
  try { await SecureStore.setItemAsync(KEY, JSON.stringify(parsePrefs(JSON.stringify(p), COUNTRY_CODES))); } catch { /* saklanamazsa yalnız hatırlanmaz */ }
}
