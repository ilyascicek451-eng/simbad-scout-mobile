export type StoreActionBody =
  | { kind: "set_status"; store_product_id: string; status: "ACTIVE" | "DRAFT" }
  | { kind: "create_draft"; title: string; description?: string; price?: string; currency?: string };

/** Pure builders keep the mobile and web approval contracts identical and make accidental direct store writes impossible. */
export const statusSuggestion = (store_product_id: string, active: boolean): StoreActionBody =>
  ({ kind: "set_status", store_product_id, status: active ? "ACTIVE" : "DRAFT" });
export const draftSuggestion = (title: string, price?: string, currency?: string, description?: string): StoreActionBody =>
  ({ kind: "create_draft", title: title.trim(), ...(description?.trim() ? { description: description.trim() } : {}),
    ...(price?.trim() ? { price: price.trim() } : {}), ...(currency?.trim() ? { currency: currency.trim() } : {}) });

export const EBAY_REASON_KEYS = ["supplier_location_read", "ebay_setup_supplier_product_unavailable", "ebay_setup_shipping_unavailable",
  "missing_category", "missing_aspects", "missing_stock", "missing_price", "missing_image"] as const;
export type EbayReason = typeof EBAY_REASON_KEYS[number];
const REASONS: Record<EbayReason, Record<"tr" | "en", string>> = {
  supplier_location_read: { tr: "Tedarikçinin gerçek çıkış konumu okunamadı.", en: "The supplier's real dispatch location could not be read." },
  ebay_setup_supplier_product_unavailable: { tr: "Ürün tedarikçide satışta değil.", en: "The product is no longer available from the supplier." },
  ebay_setup_shipping_unavailable: { tr: "Doğrulanmış teslimat seçeneği yok.", en: "No verified shipping option is available." },
  missing_category: { tr: "eBay kategorisi doğrulanamadı.", en: "The eBay category could not be verified." },
  missing_aspects: { tr: "Zorunlu ürün özellikleri eksik.", en: "Required item specifics are missing." },
  missing_stock: { tr: "Stok doğrulanamadı.", en: "Stock could not be verified." },
  missing_price: { tr: "Satış fiyatı eksik.", en: "The selling price is missing." },
  missing_image: { tr: "Yayımlanabilir ürün görseli yok.", en: "There is no publishable product image." },
};
export const ebayReasonText = (reason: string, locale: string) => reason in REASONS
  ? REASONS[reason as EbayReason][locale === "tr" ? "tr" : "en"] : (locale === "tr" ? `Hazır değil: ${reason}` : `Not ready: ${reason}`);
