import React, { useState } from "react";
import { Linking, Pressable, Text, TextInput, View } from "react-native";
import { AUTH_WEB_URL } from "../google";
import type { Locale } from "../i18n";
import { searchPages, type PageHit } from "../page-catalog";
import { C } from "../ui";

type Nav = (screen: string, params?: Record<string, string>) => void;
export function openPage(page: PageHit, nav: Nav) {
  if (page.screen) nav(page.screen);
  else void Linking.openURL(`${AUTH_WEB_URL}${page.href}`);
}
export function PageCards({ pages, nav }: { pages: PageHit[]; nav: Nav }) {
  return <View style={{ gap: 8 }}>{pages.map(page => <Pressable key={page.href} accessibilityRole="link" onPress={() => openPage(page, nav)}
    style={({ pressed }) => ({ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: pressed ? C.gold : C.line, backgroundColor: C.panel })}>
    <Text style={{ color: C.ink, fontSize: 16, fontWeight: "800" }}>{page.icon} {page.name} <Text style={{ color: C.gold }}>›</Text></Text>
    <Text style={{ color: C.muted, marginTop: 3 }}>{page.desc}</Text>
  </Pressable>)}</View>;
}
export function PageSearch({ locale, nav }: { locale: Locale; nav: Nav }) {
  const [query, setQuery] = useState("");
  const hits = searchPages(query, locale);
  const placeholder = ({ tr: "Uygulamada ara…", en: "Search the app…", es: "Buscar en la app…", de: "App durchsuchen…", fr: "Rechercher…", pt: "Pesquisar no app…", it: "Cerca nell’app…" } as Record<Locale, string>)[locale];
  return <View style={{ gap: 8 }}><TextInput accessibilityRole="search" accessibilityLabel={placeholder} placeholder={placeholder}
    placeholderTextColor={C.muted} value={query} onChangeText={setQuery} autoCapitalize="none"
    style={{ minHeight: 52, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, color: C.ink, backgroundColor: C.panel, fontSize: 16 }} />
    {query.trim() ? <PageCards pages={hits} nav={nav} /> : null}</View>;
}
